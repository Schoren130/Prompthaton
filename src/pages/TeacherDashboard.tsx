import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, query, where, getDocs, doc, updateDoc, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../lib/AuthContext';
import { GraduationCap, CheckCircle2, XCircle, Eye, ArrowLeft, Brain, ThumbsUp, AlertCircle } from 'lucide-react';

export default function TeacherDashboard() {
  const [pendingTests, setPendingTests] = useState<any[]>([]);
  const [selectedTest, setSelectedTest] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [verificationDecisions, setVerificationDecisions] = useState<Record<string, 'correct' | 'incorrect'>>({});
  const { user: profile } = useAuth();

  useEffect(() => {
    fetchPendingTests();
  }, []);

  async function fetchPendingTests() {
    setLoading(true);
    const q = query(
      collection(db, 'tests'),
      where('teacherVerificationStatus', '==', 'pending'),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    setPendingTests(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    setLoading(false);
  }

  async function handleSubmitCorrection() {
    if (!selectedTest) return;

    let correctCount = 0;
    const totalQuestions = selectedTest.questions?.length || 1;

    selectedTest.questions.forEach((q: any) => {
      const teacherDecision = verificationDecisions[q.id];
      const aiDecision = selectedTest.questionEvaluations?.[q.id]?.isCorrect;
      
      if (teacherDecision === 'correct') {
        correctCount++;
      } else if (teacherDecision === 'incorrect') {
        // count as incorrect
      } else if (aiDecision) {
        correctCount++;
      }
    });

    const actualPercentage = (correctCount / totalQuestions) * 100;
    const status = actualPercentage >= 80 ? 'pass' : 'fail';
    
    await updateDoc(doc(db, 'tests', selectedTest.id), {
      teacherVerificationStatus: 'verified',
      finalResult: status,
      verifiedBy: profile?.username || 'Dozent',
      teacherManualEvaluations: verificationDecisions,
      calculatedFinalScore: actualPercentage
    });

    if (status === 'fail') {
      await updateDoc(doc(db, 'users', selectedTest.studentId), {
        academicStatus: 'allgemeinskurs'
      });
    } else {
      await updateDoc(doc(db, 'users', selectedTest.studentId), {
        academicStatus: 'regular'
      });
    }

    setSelectedTest(null);
    setVerificationDecisions({});
    fetchPendingTests();
  }

  const toggleDecision = (questionId: string, decision: 'correct' | 'incorrect') => {
    setVerificationDecisions(prev => ({
      ...prev,
      [questionId]: prev[questionId] === decision ? undefined : decision
    }) as any);
  };

  if (loading) return null;

  const subjectMap: Record<string, string> = {
    'Biology': 'Biologie',
    'Geography': 'Geografie',
    'History': 'Geschichte'
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Assessment Pool</h1>
          <p className="text-slate-400 font-medium italic">Anonymes Verifizierungssystem für Dozenten</p>
        </div>
        <div className="text-right">
          <p className="text-sm font-bold text-slate-500 uppercase tracking-widest">Offene Prüfungen</p>
          <p className="text-2xl font-bold text-indigo-400">{pendingTests.length}</p>
        </div>
      </header>

      <AnimatePresence mode="wait">
        {!selectedTest ? (
          <motion.div 
            key="list"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {pendingTests.length === 0 ? (
               <div className="col-span-full glass-card p-20 text-center text-slate-500 italic">
                Derzeit befinden sich keine Assessments im Pool.
               </div>
            ) : (
              pendingTests.map(t => (
                <div key={t.id} className="glass-card p-6 flex flex-col group hover:border-indigo-500/50 transition-all">
                  <div className="flex justify-between items-start mb-4">
                    <span className="px-2 py-1 bg-white/10 rounded flex items-center gap-1 text-[10px] font-bold text-slate-400">
                      ID: {t.id.slice(0, 8)}...
                    </span>
                    <span className="text-xs text-indigo-300 font-bold uppercase tracking-widest">Sommer 2026</span>
                  </div>
                  <h3 className="text-lg font-bold mb-2 text-white">Allgemeinwissenstest</h3>
                  <p className="text-xs text-slate-400 mb-6 flex-1">
                    KI-Score: <span className="text-indigo-400 font-bold">{t.geminiScore}%</span><br/>
                    {t.questions.length} Fragen bewertet von Gemini KI.
                  </p>
                  <button 
                    onClick={() => setSelectedTest(t)}
                    className="glass-button w-full justify-center group-hover:bg-indigo-500 group-hover:text-white"
                  >
                    Antworten prüfen
                    <Eye className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </motion.div>
        ) : (
          <motion.div 
            key="detail"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="space-y-8 pb-20"
          >
            <button 
              onClick={() => setSelectedTest(null)}
              className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors uppercase text-[10px] font-bold tracking-widest"
            >
              <ArrowLeft className="w-4 h-4" /> Zurück zum Pool
            </button>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 text-white">
              <div className="lg:col-span-2 space-y-6">
                <div className="glass-card p-8">
                  <h2 className="text-xl font-bold mb-6">Prüfungsdetails</h2>
                  <div className="space-y-8">
                    {selectedTest.questions.map((q: any) => {
                      const aiEval = selectedTest.questionEvaluations?.[q.id];
                      const decision = verificationDecisions[q.id];

                      return (
                        <div key={q.id} className="border-b border-white/5 pb-8 last:border-0">
                          <div className="flex justify-between items-start mb-2">
                             <div className="text-[10px] font-bold text-indigo-400 uppercase tracking-[0.1em]">{subjectMap[q.subject] || q.subject}</div>
                             {aiEval ? (
                               <div className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-tighter ${aiEval.isCorrect ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-100'}`}>
                                 KI-Urteil: {aiEval.isCorrect ? 'KORREKT' : 'FALSCH'} ({aiEval.score}%)
                               </div>
                             ) : (
                               <div className="px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-tighter bg-white/5 text-slate-500">
                                 KI-Bewertung ausstehend
                               </div>
                             )}
                          </div>
                          
                          <p className="font-medium text-slate-200 mb-3">{q.text}</p>
                          
                          <div className="p-4 bg-white/5 rounded-xl border border-white/5 italic text-slate-300 mb-4 text-sm leading-relaxed">
                            {selectedTest.answers[q.id] || "Keine Antwort gegeben."}
                          </div>

                          {aiEval ? (
                            <div className="flex items-start gap-3 p-3 bg-indigo-500/5 rounded-xl border border-indigo-500/10 mb-4">
                              <Brain className="w-4 h-4 text-indigo-400 mt-1 flex-shrink-0" />
                              <div className="text-[11px] text-indigo-300 italic leading-relaxed">
                                <span className="font-bold uppercase tracking-widest text-[8px] block mb-1">KI-Feedback ({q.id})</span>
                                {aiEval.feedback}
                              </div>
                            </div>
                          ) : (
                            <div className="p-3 bg-white/5 rounded-xl border border-white/5 mb-4 italic text-[10px] text-slate-500 text-center">
                              KI-Analyse für ID "{q.id}" fehlt. Verfügbare IDs: {Object.keys(selectedTest.questionEvaluations || {}).join(', ')}
                            </div>
                          )}

                          <div className="flex gap-2">
                            <button 
                              onClick={() => toggleDecision(q.id, 'correct')}
                              className={`flex-1 py-2 rounded-lg border text-[10px] font-bold flex items-center justify-center gap-2 transition-all ${
                                decision === 'correct' 
                                  ? 'bg-emerald-500 border-emerald-600 text-white shadow-lg shadow-emerald-500/20' 
                                  : 'bg-white/5 border-white/10 text-slate-400 hover:bg-emerald-500/10 hover:border-emerald-500/20'
                              }`}
                            >
                              <ThumbsUp className="w-3 h-3" />
                              WERTUNG BESTÄTIGEN
                            </button>
                            <button 
                              onClick={() => toggleDecision(q.id, 'incorrect')}
                              className={`flex-1 py-2 rounded-lg border text-[10px] font-bold flex items-center justify-center gap-2 transition-all ${
                                decision === 'incorrect' 
                                  ? 'bg-red-500 border-red-600 text-white shadow-lg shadow-red-500/20' 
                                  : 'bg-white/5 border-white/10 text-slate-400 hover:bg-red-500/10 hover:border-red-500/20'
                              }`}
                            >
                              <AlertCircle className="w-3 h-3" />
                              ALS FALSCH MELDEN
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                <div className="glass-card p-6">
                   <h3 className="text-sm font-bold text-slate-400 uppercase mb-6 tracking-widest text-[10px]">KI-Bewertung</h3>
                   
                   <div className="grid grid-cols-3 gap-2 mb-6">
                      {selectedTest.subjectScores && Object.entries(selectedTest.subjectScores).map(([sub, score]: [any, any]) => (
                        <div key={sub} className="bg-white/5 p-2 rounded-lg border border-white/5 text-center">
                           <p className="text-[8px] text-slate-500 uppercase font-bold mb-1">{sub === 'Biology' ? 'Bio' : sub === 'Geography' ? 'Geo' : 'Hist'}</p>
                           <p className="text-sm font-bold text-white">{score}%</p>
                        </div>
                      ))}
                   </div>

                   <div className="p-4 bg-indigo-500/10 rounded-2xl border border-indigo-500/20 mb-4 text-center">
                     <p className="text-[10px] text-indigo-300 font-bold uppercase tracking-widest mb-1">Gesamtscore</p>
                     <p className="text-5xl font-bold text-white">{selectedTest.geminiScore}%</p>
                   </div>
                   <div className="space-y-2">
                     <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">Feedback</p>
                     <p className="text-xs text-slate-400 leading-relaxed italic border-l-2 border-indigo-500 pl-3">
                       "{selectedTest.geminiFeedback}"
                     </p>
                   </div>
                </div>

                <div className="glass-card p-6 space-y-4">
                   <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest text-[10px]">Korrektur abschließen</h3>
                   <button 
                     onClick={handleSubmitCorrection}
                     className="w-full px-4 py-6 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 rounded-2xl flex flex-col items-center gap-2 transition-all group"
                   >
                     <CheckCircle2 className="w-8 h-8 text-indigo-400 group-hover:scale-110 transition-transform" />
                     <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">KORREKTUR EINREICHEN</span>
                   </button>
                   <p className="text-[10px] text-slate-500 text-center font-medium leading-tight">
                    System wertet die Korrektur aus. Unter 80% richtig führt zur Zuweisung zum 'Allgemeinskurs'.
                   </p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
