import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../lib/AuthContext';
import { collection, query, where, getDocs, orderBy, limit, doc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { BrainCircuit, Clock, CheckCircle, AlertTriangle, ArrowRight, Lock, ShieldCheck, GraduationCap } from 'lucide-react';
import { Link } from 'react-router-dom';

function PasswordChangeModal() {
  const { changePassword } = useAuth();
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [error, setError] = useState('');

  const handleUpdate = async () => {
    if (newPass.length < 4) return setError("Password too short");
    if (newPass !== confirmPass) return setError("Passwords do not match");
    await changePassword(newPass);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="glass-card max-w-md w-full p-8 space-y-6"
      >
        <div className="w-16 h-16 bg-amber-500/20 text-amber-400 rounded-2xl flex items-center justify-center mx-auto mb-2">
          <Lock className="w-8 h-8" />
        </div>
        <div className="text-center">
          <h2 className="text-2xl font-bold text-white">First-time Security</h2>
          <p className="text-slate-400 text-sm mt-1">Please set a personal password to continue.</p>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
             <label className="text-[10px] uppercase font-bold text-slate-500 tracking-widest ml-1">New Password</label>
             <input 
              type="password" 
              value={newPass}
              onChange={e => setNewPass(e.target.value)}
              className="glass-input w-full"
              placeholder="••••••••"
             />
          </div>
          <div className="space-y-1">
             <label className="text-[10px] uppercase font-bold text-slate-500 tracking-widest ml-1">Confirm Password</label>
             <input 
              type="password" 
              value={confirmPass}
              onChange={e => setConfirmPass(e.target.value)}
              className="glass-input w-full"
              placeholder="••••••••"
             />
          </div>
          {error && <p className="text-red-400 text-[10px] text-center font-bold uppercase">{error}</p>}
        </div>

        <button 
          onClick={handleUpdate}
          className="glass-button w-full justify-center py-4"
        >
          <ShieldCheck className="w-5 h-5" />
          Update Password
        </button>
      </motion.div>
    </div>
  );
}

export default function Dashboard() {
  const { user: profile } = useAuth();
  const [latestTest, setLatestTest] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchLatestTest() {
      if (profile?.role === 'student' && profile?.uid) {
        const q = query(
          collection(db, 'tests'),
          where('studentId', '==', profile.uid),
          orderBy('createdAt', 'desc'),
          limit(1)
        );
        const snapshot = await getDocs(q);
        if (!snapshot.empty) {
          setLatestTest({ id: snapshot.docs[0].id, ...snapshot.docs[0].data() });
        }
      }
      setLoading(false);
    }
    fetchLatestTest();
  }, [profile]);

  if (loading) return null;

  return (
    <>
      {profile?.requiresPasswordChange && <PasswordChangeModal />}
      
      <motion.div 
        initial={{ opacity: 0 }} 
        animate={{ opacity: 1 }}
        className="space-y-10"
      >
        <header>
          <h1 className="text-3xl font-bold tracking-tight text-white underline decoration-indigo-500/50 decoration-4 underline-offset-8">
            {profile?.role === 'student' ? 'Schüler Portal' : profile?.role === 'teacher' ? 'Dozenten-Bereich' : 'Administration'}
          </h1>
          <p className="text-slate-400 mt-2">
            Angemeldet als <span className="text-indigo-400 font-bold">@{profile?.username}</span> • {profile?.role === 'student' ? `${profile?.grade}. Klasse` : profile?.role}
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-8 flex flex-col gap-6">
            {profile?.role === 'student' ? (
              <div className="glass-card p-8 relative overflow-hidden flex-1 group">
                <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl -mr-20 -mt-20 group-hover:bg-indigo-500/20 transition-all duration-500"></div>
                
                <div className="relative z-10 flex flex-col h-full">
                  <div className="flex justify-between items-start mb-6">
                    <span className="px-3 py-1 bg-fuchsia-500/20 text-fuchsia-300 text-[10px] font-bold uppercase tracking-widest rounded-full border border-fuchsia-500/30">
                      Termin: Sommer 2026
                    </span>
                    {latestTest?.submittedAt && (
                       <span className="text-slate-400 text-xs flex items-center gap-1 font-medium">
                        <Clock className="w-3 h-3" /> Abgegeben
                       </span>
                    )}
                  </div>

                  {!latestTest || !latestTest.submittedAt ? (
                    <>
                      <h2 className="text-4xl font-bold mb-4 leading-tight text-white">
                        Automatisches Assessment<br/>
                        <span className="text-indigo-400">Bereit zur Durchführung.</span>
                      </h2>
                      <p className="text-slate-300 mb-8 max-w-md leading-relaxed">
                        Dein personalisierter Allgemeinwissenstest wartet auf dich. 
                        Schließe ihn ab, um deinen Lehrplan für das nächste Semester zu sichern.
                      </p>
                      <Link 
                        to="/test"
                        className="mt-auto self-start glass-button px-10 py-5 text-base"
                      >
                        KI-Umgebung öffnen
                        <BrainCircuit className="w-6 h-6" />
                      </Link>
                    </>
                  ) : (
                    <>
                      <h2 className="text-4xl font-bold mb-4 leading-tight text-white">
                        Ergebnis der Verifizierung<br/>
                        <span className={latestTest.finalResult === 'pass' ? 'text-emerald-400' : 'text-amber-400'}>
                          {latestTest.teacherVerificationStatus === 'pending' ? 'Prüfung läuft' : latestTest.finalResult === 'pass' ? 'Bestanden' : 'Handlungsbedarf'}
                        </span>
                      </h2>
                      <p className="text-slate-300 mb-8 max-w-md leading-relaxed">
                        {latestTest.teacherVerificationStatus === 'pending' 
                          ? "Die Gemini-Analyse ist abgeschlossen. Ein Dozent überprüft derzeit deine Angaben." 
                          : latestTest.finalResult === 'pass'
                            ? "Herzlichen Glückwunsch. Dein akademischer Status wurde für den kommenden Termin bestätigt."
                            : "Assessment fehlgeschlagen. Die Zuweisung zum 'Allgemeinskurs' wurde eingeleitet."}
                      </p>
                      <div className="flex flex-wrap gap-4">
                        <div className="px-6 py-4 bg-white/5 rounded-2xl border border-white/10">
                          <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest mb-1">KI-Präzision</p>
                          <p className="text-3xl font-bold text-indigo-400">{latestTest.geminiScore}%</p>
                        </div>
                        {latestTest.subjectScores && (
                           Object.entries(latestTest.subjectScores).map(([subject, score]: [any, any]) => (
                            <div key={subject} className="px-4 py-3 bg-white/5 rounded-xl border border-white/10">
                              <p className="text-[8px] text-slate-500 uppercase font-bold tracking-widest mb-1">{subject === 'Biology' ? 'Biologie' : subject === 'Geography' ? 'Geografie' : 'Geschichte'}</p>
                              <p className="text-lg font-bold text-white">{score}%</p>
                            </div>
                           ))
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div className="glass-card p-12 flex flex-col items-center justify-center text-center space-y-6 flex-1 bg-white/[0.02]">
                <div className="w-20 h-20 bg-indigo-500/20 text-indigo-400 rounded-3xl flex items-center justify-center">
                  {profile?.role === 'admin' ? <ShieldCheck className="w-10 h-10" /> : <GraduationCap className="w-10 h-10" />}
                </div>
                <div className="space-y-2">
                  <h2 className="text-3xl font-bold text-white">Plattform-Kontrolle</h2>
                  <p className="text-slate-400 max-w-sm">
                    {profile?.role === 'admin' 
                      ? 'Nutzung der Administrations-Tools zur Steuerung der Schulprozesse.'
                      : 'Verifizierung der studentischen Leistungen im Assessment-Pool.'}
                  </p>
                </div>
                <Link 
                  to={profile?.role === 'admin' ? '/admin' : '/verify'} 
                  className="glass-button px-8 py-4"
                >
                  Konsole öffnen
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Link>
              </div>
            )}

            {profile?.role === 'admin' && (
              <div className="glass-card p-8 flex flex-col items-center justify-center text-center space-y-4 flex-1">
                <ShieldCheck className="w-16 h-16 text-indigo-400" />
                <h2 className="text-2xl font-bold text-white">Admin-Zentrale</h2>
                <p className="text-slate-400 max-w-sm">
                  Willkommen in der Schulverwaltung. Kontrollieren Sie Profile, verwalten Sie Zugänge und überwachen Sie den Assessment-Status.
                </p>
                <Link to="/admin" className="glass-button">
                  Verwaltung öffnen
                </Link>
              </div>
            )}

            {profile?.role === 'teacher' && (
              <div className="glass-card p-8 flex flex-col items-center justify-center text-center space-y-4 flex-1">
                <GraduationCap className="w-16 h-16 text-indigo-400" />
                <h2 className="text-2xl font-bold text-white">Dozenten-Dashboard</h2>
                <p className="text-slate-400 max-w-sm">
                  Prüfen Sie die eingegangenen Tests und verifizieren Sie die KI-gestützten Ergebnisse der Schüler.
                </p>
                <Link to="/verify" className="glass-button">
                  Verifizierungen öffnen
                </Link>
              </div>
            )}

            {/* Notification Banner */}
            <div className={`p-6 rounded-3xl border flex items-center gap-6 transition-all ${
              profile?.academicStatus === 'regular' 
                ? 'bg-emerald-500/10 border-emerald-500/20' 
                : 'bg-amber-500/10 border-amber-500/20'
            }`}>
              <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                profile?.academicStatus === 'regular' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
              }`}>
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-bold text-white uppercase tracking-tighter">Schulstatus-Hinweis</p>
                <p className="text-xs text-slate-400 leading-tight">
                  {profile?.academicStatus === 'allgemeinskurs' 
                    ? "Zuweisung zur Sekundärschiene. Die Teilnahme an zusätzlichen Tutorials ist verpflichtend."
                    : "Die Zuweisung zur Sekundärschiene erfolgt bei Nichtbestehen der Standardtests."}
                </p>
              </div>
            </div>
          </div>

          <div className="md:col-span-4 space-y-6">
            <div className="glass-card p-6">
              <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-6">Profil Status</h3>
              <div className="flex items-center gap-4">
                <div className={`p-3 rounded-2xl ${profile?.academicStatus === 'regular' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
                  <CheckCircle className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-lg font-bold capitalize text-white">{profile?.academicStatus}</p>
                  <p className="text-[10px] text-slate-500 font-mono uppercase">Validiert: 04.26</p>
                </div>
              </div>
            </div>

            <div className="glass-card p-6">
              <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-6">Kursverlauf</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-300">Phase 1</span>
                  <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-widest">Fertig</span>
                </div>
                <div className="flex items-center justify-between opacity-40">
                  <span className="text-sm font-medium text-slate-300">Phase 2</span>
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Gesperrt</span>
                </div>
                <div className="w-full bg-white/5 rounded-full h-1.5 overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: "65%" }}
                    className="bg-indigo-500 h-full shadow-[0_0_10px_rgba(79,70,229,0.5)]"
                  />
                </div>
              </div>
            </div>

            {profile?.role === 'admin' && (
              <Link to="/admin" className="glass-card p-6 flex items-center justify-between group hover:bg-white/10 transition-all border-indigo-500/30">
                <div className="flex items-center gap-4 text-white font-bold">
                   <div className="w-10 h-10 bg-indigo-500/20 rounded-xl flex items-center justify-center text-indigo-400">
                      <ShieldCheck className="w-5 h-5" />
                   </div>
                   <span>Credentials</span>
                </div>
                <ArrowRight className="w-5 h-5 text-slate-500 group-hover:translate-x-1 transition-all" />
              </Link>
            )}
          </div>
        </div>
      </motion.div>
    </>
  );
}
