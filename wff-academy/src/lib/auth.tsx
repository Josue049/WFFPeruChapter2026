import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session, Student } from '../types';
import { api, ApiError, getToken, SESSION_EXPIRED, setToken } from './api';

interface AuthValue {
  student: Student | null;
  /** Verdadero mientras se comprueba una sesión guardada. */
  checking: boolean;
  start: (session: Session) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [student, setStudent] = useState<Student | null>(null);
  const [checking, setChecking] = useState(() => !!getToken());

  const logout = useCallback(() => {
    setToken(null);
    setStudent(null);
    setChecking(false);
  }, []);

  const start = useCallback((session: Session) => {
    setToken(session.access_token);
    setStudent(session.student);
    setChecking(false);
  }, []);

  useEffect(() => {
    const verify = () => {
      if (!getToken()) { logout(); return; }
      api.get<Student>('/academy/me')
        .then((value) => { setStudent(value); setChecking(false); })
        .catch((error: unknown) => {
          // Un fallo de red no cierra la sesión: solo un rechazo del servidor.
          if (error instanceof ApiError && error.status === 401) logout();
          else setChecking(false);
        });
    };
    verify();
    // Otra pestaña inició o cerró sesión.
    const onStorage = (event: StorageEvent) => { if (event.key === 'wff-academy-token') verify(); };
    window.addEventListener('storage', onStorage);
    window.addEventListener(SESSION_EXPIRED, logout);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(SESSION_EXPIRED, logout);
    };
  }, [logout]);

  const value = useMemo(() => ({ student, checking, start, logout }), [student, checking, start, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth necesita AuthProvider');
  return value;
}
