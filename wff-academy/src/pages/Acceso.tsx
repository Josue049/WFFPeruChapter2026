import { useEffect, useState, type FormEvent } from 'react';
import { Award, BookOpen, Eye, EyeOff, GraduationCap, TrendingUp } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { navigate, routes } from '../lib/router';
import type { Session } from '../types';

export function Acceso({ mode, back }: { mode: 'ingresar' | 'registro'; back: string }) {
  const { student, start } = useAuth();
  const register = mode === 'registro';
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [visible, setVisible] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (student) navigate(back, true);
  }, [student, back]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (register && password !== repeat) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    setSending(true);
    setError('');
    try {
      start(register
        ? await api.post<Session>('/academy/auth/register', { full_name: fullName, email, password })
        : await api.post<Session>('/academy/auth/login', { email, password }));
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'No se pudo completar el acceso.');
      setSending(false);
    }
  };

  return (
    <div className="container auth">
      <section className="auth-aside">
        <span className="pill"><GraduationCap size={18} /> WFF Academy</span>
        <h2>Tu aprendizaje, guardado en un solo lugar</h2>
        <ul>
          <li><BookOpen /> Accede gratis a todos los cursos</li>
          <li><TrendingUp /> Guarda tu avance y continúa cuando quieras</li>
          <li><Award /> Recibe y conserva tus certificados</li>
        </ul>
        <img src="/images/academy-community.png" alt="" />
      </section>

      <section className="panel auth-form">
        <h1>{register ? 'Crea tu cuenta' : 'Ingresa a tu cuenta'}</h1>
        <p>{register ? 'Solo toma un minuto.' : 'Continúa donde te quedaste.'}</p>
        <form onSubmit={(event) => void submit(event)}>
          {register && (
            <label>Nombres y apellidos
              <input value={fullName} onChange={(event) => setFullName(event.target.value)} autoComplete="name" required minLength={5} maxLength={120} />
              <small>Escríbelos tal como quieres que aparezcan en tus certificados.</small>
            </label>
          )}
          <label>Correo electrónico
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required maxLength={320} />
          </label>
          <label>Contraseña
            <span className="password">
              <input type={visible ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={register ? 'new-password' : 'current-password'} required minLength={register ? 8 : 1} maxLength={72} aria-describedby={register ? 'password-hint' : undefined} />
              <button type="button" aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button>
            </span>
            {register && <small id="password-hint">Mínimo 8 caracteres.</small>}
          </label>
          {register && (
            <label>Repite la contraseña
              <input type={visible ? 'text' : 'password'} value={repeat} onChange={(event) => setRepeat(event.target.value)} autoComplete="new-password" required />
            </label>
          )}
          {register && <p className="hint">Usamos tu nombre y correo solo para tu cuenta, tu avance y tus certificados. Quien tenga el código de un certificado podrá ver los datos impresos en él.</p>}
          {error && <p className="feedback is-fail" role="alert">{error}</p>}
          <button type="submit" className="btn btn-gradient btn-lg" disabled={sending}>{sending ? 'Un momento…' : register ? 'Crear cuenta' : 'Ingresar'}</button>
        </form>
        <p className="auth-switch">
          {register ? <>¿Ya tienes cuenta? <a href={routes.ingresar(back)}>Ingresa</a></> : <>¿Aún no tienes cuenta? <a href={routes.registro(back)}>Créala gratis</a></>}
        </p>
        {!register && <p className="hint">¿Olvidaste tu contraseña? Escribe al equipo del WFF Perú para recibir una temporal.</p>}
      </section>
    </div>
  );
}
