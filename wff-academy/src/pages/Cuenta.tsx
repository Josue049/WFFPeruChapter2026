import { useState, type FormEvent } from 'react';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import type { Session } from '../types';

function useSave() {
  const { start } = useAuth();
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const save = async (body: Record<string, string>, success: string) => {
    setSending(true);
    setMessage(null);
    try {
      start(await api.put<Session>('/academy/me', body));
      setMessage({ text: success, ok: true });
      return true;
    } catch (reason) {
      setMessage({ text: reason instanceof ApiError ? reason.message : 'No se pudo guardar.', ok: false });
      return false;
    } finally {
      setSending(false);
    }
  };
  const feedback = message && <p className={`feedback ${message.ok ? 'is-ok' : 'is-fail'}`} role={message.ok ? 'status' : 'alert'}>{message.text}</p>;
  return { sending, feedback, save };
}

export function Cuenta() {
  const { student } = useAuth();
  const [fullName, setFullName] = useState(student?.full_name ?? '');
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const profile = useSave();
  const security = useSave();

  const submitName = (event: FormEvent) => {
    event.preventDefault();
    void profile.save({ full_name: fullName }, 'Nombre actualizado.');
  };
  const submitPassword = async (event: FormEvent) => {
    event.preventDefault();
    if (await security.save({ current_password: current, new_password: next }, 'Contraseña actualizada. Se cerraron tus otras sesiones.')) {
      setCurrent('');
      setNext('');
    }
  };

  return (
    <div className="container account account--narrow">
      <header className="account-head"><div><h1>Mi cuenta</h1><p>{student?.email}</p></div></header>
      <section className="panel">
        <h2>Nombre para tus certificados</h2>
        <form onSubmit={submitName}>
          <label>Nombres y apellidos
            <input value={fullName} onChange={(event) => setFullName(event.target.value)} autoComplete="name" required minLength={5} maxLength={120} />
            <small>El cambio aplica a los próximos certificados. Si uno ya emitido tiene un error, pide su corrección al equipo del WFF Perú.</small>
          </label>
          {profile.feedback}
          <button type="submit" className="btn btn-gradient" disabled={profile.sending || fullName.trim() === student?.full_name}>Guardar nombre</button>
        </form>
      </section>
      <section className="panel">
        <h2>Cambiar contraseña</h2>
        <form onSubmit={(event) => void submitPassword(event)}>
          <label>Contraseña actual<input type="password" value={current} onChange={(event) => setCurrent(event.target.value)} autoComplete="current-password" required /></label>
          <label>Contraseña nueva<input type="password" value={next} onChange={(event) => setNext(event.target.value)} autoComplete="new-password" required minLength={8} maxLength={72} /></label>
          {security.feedback}
          <button type="submit" className="btn btn-gradient" disabled={security.sending}>Actualizar contraseña</button>
        </form>
      </section>
    </div>
  );
}
