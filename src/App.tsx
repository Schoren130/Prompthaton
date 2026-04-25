import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth, AuthProvider } from './lib/AuthContext';
import { 
  LayoutDashboard, 
  BookOpen, 
  Users, 
  LogOut, 
  Sun, 
  Moon, 
  BrainCircuit,
  GraduationCap
} from 'lucide-react';

import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import TestArea from './pages/TestArea';
import AdminDashboard from './pages/AdminDashboard';
import TeacherDashboard from './pages/TeacherDashboard';
import CourseSelection from './pages/CourseSelection';

function ProtectedRoute({ children, role }: { children: React.ReactNode, role?: string }) {
  const { user, loading } = useAuth();

  if (loading) return <div className="h-screen flex items-center justify-center">Loading...</div>;
  if (!user) return <Navigate to="/login" />;
  if (role && user.role !== role && user.role !== 'admin') return <Navigate to="/" />;

  return <>{children}</>;
}

function Sidebar() {
  const { user: profile, logout, isDark, toggleTheme } = useAuth();

  return (
    <aside className="w-64 h-full bg-white/5 backdrop-blur-xl border-r border-white/10 flex flex-col z-10 shrink-0">
      <div className="p-8">
        <div className="flex items-center gap-3 mb-10">
          <div className="w-10 h-10 bg-indigo-500 rounded-xl flex items-center justify-center font-bold text-xl shadow-lg shadow-indigo-500/20">Σ</div>
          <span className="font-bold text-xl tracking-tight">EduNexus</span>
        </div>
        
        <nav className="space-y-2">
          <Link to="/" className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 rounded-xl text-white transition-all group">
            <LayoutDashboard className="w-5 h-5 text-slate-400 group-hover:text-white" />
            Dashboard
          </Link>
          
          {profile?.role === 'student' && (
            <>
              <Link to="/test" className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 rounded-xl text-white transition-all group">
                <BrainCircuit className="w-5 h-5 text-slate-400 group-hover:text-white" />
                KI-Assessment
              </Link>
              <Link to="/courses" className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 rounded-xl text-white transition-all group">
                <BookOpen className="w-5 h-5 text-slate-400 group-hover:text-white" />
                Kurse
              </Link>
            </>
          )}

          {profile?.role === 'teacher' && (
            <Link to="/verify" className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 rounded-xl text-white transition-all group">
              <GraduationCap className="w-5 h-5 text-slate-400 group-hover:text-white" />
              Verifizierungen
            </Link>
          )}

          {profile?.role === 'admin' && (
            <Link to="/admin" className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 rounded-xl text-white transition-all group">
              <Users className="w-5 h-5 text-slate-400 group-hover:text-white" />
              Schulverwaltung
            </Link>
          )}
        </nav>
      </div>

      <div className="mt-auto p-6 space-y-4">
        <button 
          onClick={toggleTheme}
          className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/10 rounded-xl text-white transition-all"
        >
          {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          {isDark ? 'Heller Modus' : 'Dunkler Modus'}
        </button>

        <button 
          onClick={logout}
          className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/10 rounded-xl text-red-400 transition-all font-bold"
        >
          <LogOut className="w-5 h-5" />
          Abmelden
        </button>

        <div className="p-4 bg-indigo-500/10 rounded-2xl border border-indigo-500/20">
          <p className="text-xs text-indigo-300 font-medium mb-1">Neues Schulsystem</p>
          <p className="text-[10px] text-slate-400 leading-tight">Gemini KI Management aktiv</p>
        </div>
      </div>
    </aside>
  );
}

function MainLayout() {
  const { loading, user } = useAuth();

  if (loading) return null;

  return (
    <div className="flex h-screen w-full relative overflow-hidden">
      {/* Background Mesh */}
      <div className="mesh-gradient">
        <div className="mesh-ball-1"></div>
        <div className="mesh-ball-2"></div>
      </div>

      {user && <Sidebar />}

      <main className="flex-1 h-full overflow-y-auto relative z-10 p-6 md:p-10">
        <AnimatePresence mode="wait">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/test" element={<ProtectedRoute role="student"><TestArea /></ProtectedRoute>} />
            <Route path="/courses" element={<ProtectedRoute role="student"><CourseSelection /></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />
            <Route path="/verify" element={<ProtectedRoute role="teacher"><TeacherDashboard /></ProtectedRoute>} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </AnimatePresence>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <MainLayout />
      </Router>
    </AuthProvider>
  );
}
