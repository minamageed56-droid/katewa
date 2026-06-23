// src/contexts/AuthContext.jsx
//
// Smart Auth: يجرب الـ Backend الحقيقي أولاً.
// لو Backend مش شغال (network error) → يستخدم Demo Mode بالأكواد المحلية.
// لما تربط MongoDB Atlas وتشغّل الـ Backend → هيشتغل تلقائياً بدون أي تعديل.

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI } from '@/api/services';
import { setAccessToken, clearAccessToken } from '@/api/axios';

const AuthContext = createContext(null);

// ── Demo users (local fallback — no backend needed) ───────────────────────────
const DEMO_USERS = {
  'TEACHER2026': {
    _id:   'demo-teacher-001',
    name:  'المعلم الرئيسي',
    role:  'teacher',
    codePlain: 'TEACHER2026',
    isActive: true,
  },
  'ST2026001': { _id: 'demo-st-001', name: 'محمد أحمد علي',  role: 'student', academicYear: 'first-prep',  codePlain: 'ST2026001', isActive: true },
  'ST2026002': { _id: 'demo-st-002', name: 'خالد عمر فتحي',  role: 'student', academicYear: 'first-prep',  codePlain: 'ST2026002', isActive: true },
  'ST2026003': { _id: 'demo-st-003', name: 'سارة محمود',      role: 'student', academicYear: 'first-prep',  codePlain: 'ST2026003', isActive: true },
  'ST2026004': { _id: 'demo-st-004', name: 'يوسف كمال',       role: 'student', academicYear: 'second-prep', codePlain: 'ST2026004', isActive: true },
  'ST2026005': { _id: 'demo-st-005', name: 'دينا حسن',        role: 'student', academicYear: 'second-prep', codePlain: 'ST2026005', isActive: true },
  'ST2026006': { _id: 'demo-st-006', name: 'توني جورج',       role: 'student', academicYear: 'third-prep',  codePlain: 'ST2026006', isActive: true },
  'ST2026007': { _id: 'demo-st-007', name: 'مريم سعيد',       role: 'student', academicYear: 'third-prep',  codePlain: 'ST2026007', isActive: true },
  'ST2026008': { _id: 'demo-st-008', name: 'كريم وليد',       role: 'student', academicYear: 'first-sec',   codePlain: 'ST2026008', isActive: true },
  'ST2026009': { _id: 'demo-st-009', name: 'ندى أشرف',        role: 'student', academicYear: 'second-sec',  codePlain: 'ST2026009', isActive: true },
  'ST2026010': { _id: 'demo-st-010', name: 'زياد منصور',      role: 'student', academicYear: 'second-sec',  codePlain: 'ST2026010', isActive: true },
};

// Session key for demo mode
const SESSION_KEY = 'khatwa_demo_user';

// ── Helper: is this a network/connection error? ────────────────────────────────
const isNetworkError = (err) => {
  return (
    !err.response ||                          // no response = server down
    err.code === 'ERR_NETWORK' ||
    err.code === 'ECONNREFUSED' ||
    err.message === 'Network Error'
  );
};

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [mode,    setMode]    = useState('auto'); // 'auto' | 'backend' | 'demo'

  // ── Restore session on mount ──────────────────────────────────────────────
  useEffect(() => {
    const restore = async () => {
      // 1. Try backend refresh
      try {
        const data   = await authAPI.refresh();
        setAccessToken(data.accessToken);
        const meData = await authAPI.me();
        setUser(meData.user);
        setMode('backend');
        setLoading(false);
        return;
      } catch (err) {
        if (!isNetworkError(err)) {
          // Backend is reachable but no valid session — normal state
          clearAccessToken();
          setMode('backend');
          setLoading(false);
          return;
        }
      }

      // 2. Backend unreachable → demo mode: check sessionStorage
      const saved = sessionStorage.getItem(SESSION_KEY);
      if (saved) {
        try {
          setUser(JSON.parse(saved));
        } catch {
          sessionStorage.removeItem(SESSION_KEY);
        }
      }
      setMode('demo');
      setLoading(false);
    };

    restore();
  }, []);

  // ── Listen for auth:expired (backend mode) ────────────────────────────────
  useEffect(() => {
    const handle = () => { clearAccessToken(); setUser(null); };
    window.addEventListener('auth:expired', handle);
    return () => window.removeEventListener('auth:expired', handle);
  }, []);

  // ── Login ─────────────────────────────────────────────────────────────────
  const login = useCallback(async (code) => {
    const trimmed = code.trim().toUpperCase();

    // Try backend first (if we haven't confirmed it's down)
    if (mode !== 'demo') {
      try {
        const data = await authAPI.login(trimmed);
        setAccessToken(data.accessToken);
        setUser(data.user);
        setMode('backend');
        return data.user;
      } catch (err) {
        if (!isNetworkError(err)) {
          // Backend running but wrong code
          throw err;
        }
        // Backend down → fall through to demo mode
        setMode('demo');
      }
    }

    // Demo mode login
    const demoUser = DEMO_USERS[trimmed];
    if (!demoUser) {
      const err = new Error('الكود غير صحيح');
      err.response = { data: { message: 'الكود غير صحيح' } };
      throw err;
    }
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(demoUser));
    setUser(demoUser);
    return demoUser;
  }, [mode]);

  // ── Logout ────────────────────────────────────────────────────────────────
  const logout = useCallback(async () => {
    if (mode === 'backend') {
      try { await authAPI.logout(); } catch { /* ignore */ }
      clearAccessToken();
    }
    sessionStorage.removeItem(SESSION_KEY);
    setUser(null);
  }, [mode]);

  return (
    <AuthContext.Provider value={{ user, login, logout, loading, isAuthenticated: !!user, mode }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
