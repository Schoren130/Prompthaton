import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../lib/AuthContext';
import { generateTest, evaluateTest, Question } from '../services/geminiService';
import { db } from '../lib/firebase';
import { collection, addDoc, serverTimestamp, query, where, getDocs, limit, orderBy } from 'firebase/firestore';
import { BrainCircuit, Send, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function TestArea() {
  const { user: profile } = useAuth();
  const navigate = useNavigate();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<'idle' | 'generating' | 'answering' | 'submitting' | 'completed'>('idle');
  const [testDocId, setTestDocId] = useState<string | null>(null);

  useEffect(() => {
    checkExistingTest();
  }, []);

  async function checkExistingTest() {
    if (!profile) return;
    const q = query(
      collection(db, 'tests'),
      where('studentId', '==', profile.uid),
      where('term', '==', 'Sommer 2026'),
      orderBy('createdAt', 'desc'),
      limit(1)
    );
    const snapshot = await getDocs(q);
    if (!snapshot.empty) {
      const data = snapshot.docs[0].data();
      if (data.submittedAt) {
        setStatus('completed');
      } else {
        setQuestions(data.questions);
        setTestDocId(snapshot.docs[0].id);
        setStatus('answering');
      }
    }
  }

  async function startTest() {
    setStatus('generating');
    try {
      const generatedQuestions = await generateTest(profile?.grade || 7);
      const testData = {
        studentId: profile?.uid,
        term: 'Sommer 2026',
        questions: generatedQuestions,
        createdAt: serverTimestamp(),
      };
      const docRef = await addDoc(collection(db, 'tests'), testData);
      setTestDocId(docRef.id);
      setQuestions(generatedQuestions);
      setStatus('answering');
    } catch (err) {
      alert("Fehler beim Erstellen des Tests: " + err);
      setStatus('idle');
    }
  }

  async function handleSubmit() {
    if (!testDocId) return;
    setStatus('submitting');
    try {
      const evaluation = await evaluateTest(questions, answers);
      
      const { doc, updateDoc } = await import('firebase/firestore');
      await updateDoc(doc(db, 'tests', testDocId), {
        answers,
        submittedAt: serverTimestamp(),
        geminiScore: evaluation.score,
        subjectScores: evaluation.subjectScores,
        questionEvaluations: evaluation.questionEvaluations,
        geminiFeedback: evaluation.feedback,
        teacherVerificationStatus: 'pending'
      });

      setStatus('completed');
    } catch (err) {
      alert("Abgabe fehlgeschlagen: " + err);
      setStatus('answering');
    }
  }

  if (status === 'idle') {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="glass-card p-10 max-w-lg text-center">
          <BrainCircuit className="w-16 h-16 text-indigo-400 mx-auto mb-6" />
          <h1 className="text-3xl font-bold mb-4">Assessment starten</h1>
          <p className="text-slate-400 mb-8">
            Dieser Test wird von der Gemini KI individuell für dich generiert.<br/>
            Bereiche: Biologie, Geografie, Geschichte (Grundwissen).
          </p>
          <button onClick={startTest} className="glass-button w-full justify-center py-4">
            Meinen Test generieren
          </button>
        </div>
      </div>
    );
  }

  if (status === 'generating') {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center space-y-6">
          <motion.div 
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
            className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full mx-auto"
          />
          <p className="text-xl font-bold animate-pulse text-indigo-300">Gemini stellt deine Fragen zusammen...</p>
        </div>
      </div>
    );
  }

  if (status === 'completed') {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="glass-card p-10 max-w-lg text-center">
          <div className="w-20 h-20 bg-emerald-500/20 text-emerald-400 rounded-3xl flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-12 h-12" />
          </div>
          <h1 className="text-3xl font-bold mb-2">Test abgegeben!</h1>
          <p className="text-slate-400 mb-8">
            Deine Ergebnisse wurden zur Verifizierung an den Dozenten-Pool gesendet.<br/>
            Du kannst deinen vorläufigen Score auf dem Dashboard sehen.
          </p>
          <button onClick={() => navigate('/')} className="glass-button w-full justify-center">
            Zurück zum Dashboard
          </button>
        </div>
      </div>
    );
  }

  const subjectMap: Record<string, string> = {
    'Biology': 'Biologie',
    'Geography': 'Geografie',
    'History': 'Geschichte'
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20">
      <header className="flex justify-between items-end sticky top-0 bg-[#0f111a]/80 backdrop-blur-xl z-50 py-4 border-b border-white/5">
        <div>
          <h1 className="text-2xl font-bold text-white">Allgemeinwissenstest</h1>
          <p className="text-slate-500 text-sm">Termin: Sommer 2026 • Bio, Geo, Geschichte</p>
        </div>
        <div className="text-right">
          <span className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">Fortschritt</span>
          <p className="text-xl font-bold text-indigo-400">{Math.round((Object.keys(answers).length / questions.length) * 100)}%</p>
        </div>
      </header>

      <div className="space-y-6">
        {['Biology', 'Geography', 'History'].map(subject => {
          const subjectQuestions = questions.filter(q => q.subject === subject);
          if (subjectQuestions.length === 0) return null;
          
          return (
            <div key={subject} className="space-y-4">
              <h2 className="text-lg font-bold text-slate-400 uppercase tracking-[0.2em] ml-2 flex items-center gap-3">
                <span className="w-8 h-[1px] bg-slate-700"></span>
                {subjectMap[subject]}
              </h2>
              <div className="space-y-6">
                {subjectQuestions.map((q, idx) => (
                  <motion.div 
                    key={q.id}
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="glass-card p-6 md:p-8"
                  >
                    <div className="flex items-center gap-2 mb-4">
                       <span className="text-slate-500 text-xs font-mono">Frage {questions.indexOf(q) + 1}</span>
                    </div>
                    <h3 className="text-xl font-medium mb-6 text-slate-100">{q.text}</h3>

                    {q.type === 'multiple-choice' ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {q.options?.map((opt) => (
                          <button
                            key={opt}
                            onClick={() => setAnswers({...answers, [q.id]: opt})}
                            className={`p-4 rounded-2xl border text-left transition-all ${
                              answers[q.id] === opt 
                                ? 'bg-indigo-500 border-indigo-600 text-white shadow-lg shadow-indigo-500/30' 
                                : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    ) : (
                     <textarea 
                       value={answers[q.id] || ''}
                       onChange={(e) => setAnswers({...answers, [q.id]: e.target.value})}
                       className="glass-input w-full h-32 resize-none"
                       placeholder="Deine Antwort hier schreiben..."
                     />
                    )}
                  </motion.div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="glass-card p-6 flex items-center justify-between sticky bottom-8 shadow-2xl border-indigo-500/20">
        <div className="flex items-center gap-3 text-amber-400">
          <AlertCircle className="w-5 h-5" />
          <span className="text-xs font-medium">Prüfe deine Antworten vor der Abgabe.</span>
        </div>
        <button 
          onClick={handleSubmit}
          disabled={status === 'submitting' || Object.keys(answers).length < questions.length}
          className="glass-button px-10 py-4 disabled:opacity-50 disabled:cursor-not-allowed group"
        >
          {status === 'submitting' ? 'Wird gesendet...' : 'Assessment abschließen'}
          <Send className="w-5 h-5 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
        </button>
      </div>
    </div>
  );
}
