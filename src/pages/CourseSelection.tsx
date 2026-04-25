import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useAuth } from '../lib/AuthContext';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { BookOpen, CheckCircle, Info } from 'lucide-react';

export default function CourseSelection() {
  const { user: profile } = useAuth();
  const [selected, setSelected] = useState<string[]>(profile?.selectedCourses || []);
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

  const grade7Options = ["Musik", "Kunst", "WBS (Wirtschaft/Berufs/Studien)", "Gemeinschaftskunde"];
  const grade8Tacks = ["Naturwissenschaftlicher Zug (NWZ)", "Linguistischer Zug (LZ)"];

  const handleToggle = (opt: string) => {
    if (profile?.grade === 8) {
      setSelected([opt]); // Single choice for track
    } else {
      if (selected.includes(opt)) {
        setSelected(selected.filter(s => s !== opt));
      } else {
        setSelected([...selected, opt]);
      }
    }
  };

  const handleSave = async () => {
    if (!profile) return;
    setStatus('saving');
    await updateDoc(doc(db, 'users', profile.uid), {
      selectedCourses: selected
    });
    setStatus('saved');
    setTimeout(() => setStatus('idle'), 2000);
  };

  const isEligible = profile?.grade === 7 || profile?.grade === 8;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-4xl mx-auto space-y-8">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-white underline decoration-indigo-500/50 decoration-4 underline-offset-8">
          Kurswahl & Profilwahl
        </h1>
        <p className="text-slate-400 mt-4">
          {profile?.grade === 7 ? 'Wählen Sie Ihre Wahlpflichtfächer für die Sekundarstufe.' : 
           profile?.grade === 8 ? 'Wählen Sie Ihren Bildungsweg (Zugwahl).' : 
           'Die Kurswahl ist für Ihre Klassenstufe derzeit nicht verfügbar.'}
        </p>
      </header>

      {!isEligible ? (
        <div className="glass-card p-12 text-center text-slate-500 italic">
          Automatisches Zuweisungssystem für Klasse {profile?.grade} aktiv. Keine manuelle Auswahl erforderlich.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="md:col-span-2 space-y-6">
            <div className="grid grid-cols-1 gap-4">
              {(profile?.grade === 7 ? grade7Options : grade8Tacks).map(opt => (
                <button
                  key={opt}
                  onClick={() => handleToggle(opt)}
                  className={`p-6 rounded-2xl border text-left transition-all flex justify-between items-center ${
                    selected.includes(opt)
                      ? 'bg-indigo-500 border-indigo-600 shadow-lg shadow-indigo-500/20 text-white'
                      : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:border-white/20'
                  }`}
                >
                  <span className="font-medium">{opt}</span>
                  {selected.includes(opt) && <CheckCircle className="w-5 h-5" />}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <div className="glass-card p-6 bg-indigo-500/10 border-indigo-500/20">
               <h3 className="text-[10px] font-bold text-indigo-300 uppercase mb-4 flex items-center gap-2 tracking-[0.2em]">
                 <Info className="w-4 h-4" />
                 Wahlregeln
               </h3>
               <ul className="text-xs text-slate-400 space-y-3 list-disc pl-4 leading-relaxed">
                 <li>{profile?.grade === 7 ? 'Wählen Sie mindestens zwei Fächer.' : 'Wählen Sie einen Zug für die Klassen 8 - 10.'}</li>
                 <li>Änderbar zum Ende des ersten Halbjahres (Hj 1).</li>
                 <li>Erfordert finale Bestätigung durch die Schulleitung.</li>
               </ul>
            </div>

            <button 
              onClick={handleSave}
              disabled={status === 'saving' || selected.length === 0}
              className="glass-button w-full justify-center py-4 font-bold"
            >
              {status === 'saving' ? 'Wird gespeichert...' : status === 'saved' ? 'Auswahl gespeichert!' : 'Auswahl bestätigen'}
            </button>
          </div>
        </div>
      )}
    </motion.div>
  );
}
