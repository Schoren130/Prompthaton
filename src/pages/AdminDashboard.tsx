import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { collection, query, getDocs, setDoc, doc, deleteDoc, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { UserPlus, Trash2, Shield, GraduationCap, User, ClipboardCheck, Clock, CheckCircle2, XCircle } from 'lucide-react';

export default function AdminDashboard() {
  const [users, setUsers] = useState<any[]>([]);
  const [tests, setTests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [newUser, setNewUser] = useState({ name: '', email: '', role: 'student', grade: '7' });

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    const userQ = query(collection(db, 'users'));
    const userSnapshot = await getDocs(userQ);
    const usersData = userSnapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    setUsers(usersData);

    const testQ = query(collection(db, 'tests'), orderBy('createdAt', 'desc'));
    const testSnapshot = await getDocs(testQ);
    setTests(testSnapshot.docs.map(d => ({ id: d.id, ...d.data() })));

    setLoading(false);
  }

  async function handleAddUser(e: React.FormEvent) {
    e.preventDefault();
    
    // Auto-generate username from name
    const generatedUsername = newUser.name.toLowerCase().replace(/\s+/g, '.');
    
    // Auto-generate a simple initial password
    const generatedPassword = Math.random().toString(36).slice(-8);

    try {
      const userRef = doc(collection(db, 'users')); 
      await setDoc(userRef, {
        ...newUser,
        username: generatedUsername,
        password: generatedPassword,
        requiresPasswordChange: true,
        grade: parseInt(newUser.grade),
        academicStatus: 'regular',
        uid: userRef.id
      });
      setNewUser({ name: '', email: '', role: 'student', grade: '7' });
      fetchData();
    } catch (err) {
      alert("Fehler beim Erstellen des Benutzers");
    }
  }

  async function handleDelete(id: string) {
    if (id === 'admin') return; 
    await deleteDoc(doc(db, 'users', id));
    fetchData();
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-white mb-2 underline decoration-indigo-500/50 decoration-4 underline-offset-8">
          Admin-Bereich
        </h1>
        <p className="text-slate-400 mt-4">Verwaltung von Lehrkräften, Schülern und Systemzugängen.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Registration Form */}
        <div className="lg:col-span-4 translate-y-0">
          <form onSubmit={handleAddUser} className="glass-card p-6 space-y-6 sticky top-8 border-indigo-500/20">
            <h2 className="text-xl font-bold flex items-center gap-2 text-white">
              <UserPlus className="w-5 h-5 text-indigo-400" />
              Neuen Benutzer anlegen
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase mb-2 block tracking-widest">Vollständiger Name</label>
                <input 
                  type="text" 
                  value={newUser.name}
                  onChange={e => setNewUser({...newUser, name: e.target.value})}
                  className="glass-input w-full" 
                  placeholder="z.B. Max Mustermann"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase mb-2 block tracking-widest">Rolle</label>
                  <select 
                    value={newUser.role}
                    onChange={e => setNewUser({...newUser, role: e.target.value as any})}
                    className="glass-input w-full bg-[#1e293b]"
                  >
                    <option value="student">Schüler</option>
                    <option value="teacher">Lehrer</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase mb-2 block tracking-widest">Klasse</label>
                  <input 
                    type="number" 
                    value={newUser.grade}
                    disabled={newUser.role !== 'student'}
                    onChange={e => setNewUser({...newUser, grade: e.target.value})}
                    className="glass-input w-full" 
                  />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase mb-2 block tracking-widest">E-Mail Adresse</label>
                <input 
                  type="email" 
                  value={newUser.email}
                  onChange={e => setNewUser({...newUser, email: e.target.value})}
                  className="glass-input w-full" 
                  placeholder="name@schule.de"
                  required
                />
              </div>
            </div>

            <button type="submit" className="glass-button w-full justify-center py-4 text-sm font-bold">
              Zugangsdaten generieren
            </button>
            <p className="text-[10px] text-slate-500 text-center uppercase tracking-tighter">Benutzername & Passwort werden automatisch erstellt</p>
          </form>
        </div>

        {/* User List & Assessment Status */}
        <div className="lg:col-span-8 space-y-8">
          <div className="glass-card p-6">
            <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
              <ClipboardCheck className="w-5 h-5 text-indigo-400" />
              Assessment Monitor
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {users.filter(u => u.role === 'student').map(student => {
                const studentTest = tests.find(t => t.studentId === student.uid);
                return (
                  <div key={student.id} className="p-4 bg-white/5 rounded-2xl border border-white/5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-indigo-500/20 flex items-center justify-center font-bold text-indigo-400">
                        {student.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white">{student.name}</p>
                        <p className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">Kl. {student.grade}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      {!studentTest ? (
                        <span className="text-[10px] font-bold text-slate-600 uppercase tracking-widest flex items-center gap-1">
                          <Clock className="w-3 h-3" /> Ausstehend
                        </span>
                      ) : studentTest.teacherVerificationStatus === 'pending' ? (
                        <span className="text-[10px] font-bold text-amber-400 uppercase tracking-widest flex items-center gap-1">
                          <Clock className="w-3 h-3" /> In Prüfung
                        </span>
                      ) : (
                        <div className="flex flex-col items-end">
                           <span className={`text-[10px] font-bold uppercase tracking-widest flex items-center gap-1 ${studentTest.finalResult === 'pass' ? 'text-emerald-400' : 'text-red-400'}`}>
                            {studentTest.finalResult === 'pass' ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                            {studentTest.finalResult === 'pass' ? 'Bestanden' : 'Nicht best.'}
                           </span>
                           {studentTest.verifiedBy && (
                             <p className="text-[8px] text-slate-500 mt-1">Geprüft von: {studentTest.verifiedBy}</p>
                           )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="glass-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-white/5 border-b border-white/10">
                  <tr>
                    <th className="p-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Identität</th>
                    <th className="p-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Zugangsdaten</th>
                    <th className="p-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Rolle</th>
                    <th className="p-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Aktion</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {users.map(u => (
                    <tr key={u.id} className="hover:bg-white/5 transition-colors group">
                      <td className="p-4">
                        <div className="flex items-center gap-3 text-white">
                          <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center text-indigo-400 font-bold">
                            {u.name.charAt(0)}
                          </div>
                          <div>
                            <p className="text-sm font-bold">{u.name}</p>
                            <p className="text-[10px] text-slate-500">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="space-y-1">
                          <p className="text-xs font-mono text-indigo-300">@{u.username}</p>
                          <p className={`text-[10px] font-mono text-slate-500 ${u.id === 'admin' ? 'blur-sm select-none' : ''}`}>
                            Passwort: {u.password}
                          </p>
                        </div>
                      </td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-widest border ${
                          u.role === 'admin' ? 'bg-fuchsia-500/10 border-fuchsia-500/30 text-fuchsia-400' :
                          u.role === 'teacher' ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400' :
                          'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                        }`}>
                          {u.role === 'admin' ? 'Administrator' : u.role === 'teacher' ? 'Dozent' : 'Schüler'} {u.role === 'student' && `• Klasse ${u.grade}`}
                        </span>
                      </td>
                      <td className="p-4">
                        {u.id !== 'admin' && (
                          <button onClick={() => handleDelete(u.id)} className="text-slate-600 hover:text-red-400 transition-colors p-2 rounded-lg hover:bg-red-500/10">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
