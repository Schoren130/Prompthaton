import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInAnonymously, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, query, collection, where, getDocs, updateDoc } from 'firebase/firestore';
import { auth, db } from './firebase';

interface UserProfile {
  uid: string;
  username: string;
  password?: string;
  name: string;
  email: string;
  role: 'student' | 'teacher' | 'admin';
  grade?: number;
  class?: string;
  academicStatus?: 'regular' | 'allgemeinskurs';
  selectedCourses?: string[];
  requiresPasswordChange?: boolean;
}

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  isDark: boolean;
  toggleTheme: () => void;
  changePassword: (newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    const setup = async () => {
      // 1. Load custom user from storage
      const savedUser = localStorage.getItem('edunexus_user');
      if (savedUser) {
        setUser(JSON.parse(savedUser));
      }
      
      // 2. Seed admin if not exists
      try {
        const adminRef = doc(db, 'users', 'admin');
        const adminSnap = await getDoc(adminRef);
        if (!adminSnap.exists()) {
          await setDoc(adminRef, {
            uid: 'admin',
            username: 'admin',
            password: 'admin',
            name: 'System Admin',
            role: 'admin',
            email: 'admin@edunexus.edu',
            academicStatus: 'regular'
          });
        }
      } catch (e) {
        console.error("Admin seed error", e);
      }
      
      setLoading(false);
    };

    setup();
  }, []);

  const login = async (username: string, password: string) => {
    const q = query(collection(db, 'users'), where('username', '==', username));
    const querySnapshot = await getDocs(q);
    
    if (querySnapshot.empty) {
      throw new Error("User not found");
    }

    const userData = querySnapshot.docs[0].data() as UserProfile;
    if (userData.password !== password) {
      throw new Error("Invalid password");
    }

    // Don't keep password in state
    const { password: _, ...safeUser } = userData;
    const finalUser = { ...safeUser, uid: querySnapshot.docs[0].id };
    setUser(finalUser);
    localStorage.setItem('edunexus_user', JSON.stringify(finalUser));
  };

  const logout = async () => {
    setUser(null);
    localStorage.removeItem('edunexus_user');
  };

  const toggleTheme = () => {
    setIsDark(!isDark);
    document.documentElement.classList.toggle('light-theme');
  };

  const changePassword = async (newPassword: string) => {
    if (!user) return;
    const userRef = doc(db, 'users', user.uid);
    await updateDoc(userRef, { 
      password: newPassword,
      requiresPasswordChange: false 
    });
    setUser({ ...user, requiresPasswordChange: false });
    localStorage.setItem('edunexus_user', JSON.stringify({ ...user, requiresPasswordChange: false }));
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, isDark, toggleTheme, changePassword }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
