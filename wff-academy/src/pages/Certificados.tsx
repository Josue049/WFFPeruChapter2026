import { useEffect, useState } from 'react';
import { Award, Check, Copy, Download, ExternalLink, RefreshCw } from 'lucide-react';
import { Failure, Loading } from '../components/Status';
import { api, downloadCertificate } from '../lib/api';
import { longDate } from '../lib/format';
import { routes } from '../lib/router';
import { useLoad } from '../lib/useLoad';
import type { Certificate, MyCourse, Progress } from '../types';

function Preview({ code }: { code: string }) {
  const [image, setImage] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let url = '';
    let active = true;
    api.blob(`/academy/me/certificates/${encodeURIComponent(code)}/preview`)
      .then((blob) => { if (!active) return; url = URL.createObjectURL(blob); setImage(url); })
      .catch(() => active && setFailed(true));
    return () => { active = false; if (url) URL.revokeObjectURL(url); };
  }, [code]);
  if (image) return <img src={image} alt={`Certificado ${code}`} />;
  return <span>{failed ? <Award size={40} /> : 'Cargando vista previa…'}</span>;
}

function CertificateCard({ certificate }: { certificate: Certificate }) {
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const valid = certificate.status === 'valid';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(certificate.validation_url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setMessage(`Copia este enlace: ${certificate.validation_url}`);
    }
  };

  return (
    <article className="certificate">
      <div className="certificate-preview">{valid ? <Preview code={certificate.code} /> : <span><Award size={40} /> Revocado</span>}</div>
      <div className="certificate-body">
        <span className={`badge ${valid ? 'badge--ok' : 'badge--revoked'}`}>{valid ? 'Vigente' : 'Revocado'}</span>
        <h3>{certificate.activity_name}</h3>
        <p>{certificate.recipient_name}<br />{longDate(certificate.certificate_date)}</p>
        <code>{certificate.code}</code>
        <div className="certificate-actions">
          {valid && <button type="button" className="btn btn-gradient" onClick={() => { setMessage(''); downloadCertificate(certificate.code).catch((e: Error) => setMessage(e.message)); }}><Download size={16} /> Descargar PDF</button>}
          <a className="btn btn-ghost" href={certificate.validation_url} target="_blank" rel="noopener noreferrer">Validar <ExternalLink size={15} /></a>
          <button type="button" className="btn btn-ghost" onClick={() => void copy()}>{copied ? <Check size={15} /> : <Copy size={15} />} {copied ? 'Copiado' : 'Copiar enlace'}</button>
        </div>
        {!valid && <p className="hint">Este certificado ya no es válido. Escríbenos si crees que es un error.</p>}
        {message && <p className="feedback is-fail" role="alert">{message}</p>}
      </div>
    </article>
  );
}

/** Curso terminado cuyo certificado no pudo emitirse. */
function Pending({ item, onIssued }: { item: MyCourse; onIssued: (progress: Progress) => void }) {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const claim = async () => {
    setSending(true);
    setError('');
    try {
      onIssued(await api.post<Progress>(`/academy/me/enrollments/${item.enrollment_id}/certificate`));
    } catch (reason) {
      setError((reason as Error).message);
      setSending(false);
    }
  };
  return (
    <div className="pending">
      <div><strong>{item.course.title}</strong><span>Completaste el curso, falta generar tu certificado. Revisa tu nombre en <a href={routes.cuenta}>Mi cuenta</a>.</span>{error && <em role="alert">{error}</em>}</div>
      <button type="button" className="btn btn-gradient" disabled={sending} onClick={() => void claim()}><RefreshCw size={16} /> {sending ? 'Generando…' : 'Generar certificado'}</button>
    </div>
  );
}

export function Certificados() {
  const { data, error, retry, setData } = useLoad('my-certificates', () => api.get<MyCourse[]>('/academy/me/courses'));
  const issued = data?.filter((item) => item.progress.certificate) ?? [];
  const pending = data?.filter((item) => item.progress.completed_at && item.course.certificate_enabled && !item.progress.certificate) ?? [];

  return (
    <div className="container account">
      <header className="account-head">
        <div><h1>Mis certificados</h1><p>Se generan al completar un curso y quedan guardados en tu cuenta.</p></div>
        <a className="btn btn-ghost" href={routes.misCursos}>Mis cursos</a>
      </header>
      {error ? <Failure message={error.message} onRetry={retry} /> : !data ? <Loading /> : (
        <>
          {pending.map((item) => (
            <Pending key={item.enrollment_id} item={item} onIssued={(progress) => setData((current) => current.map((row) => (row.enrollment_id === item.enrollment_id ? { ...row, progress } : row)))} />
          ))}
          {!issued.length && !pending.length && (
            <div className="empty">
              <Award size={38} />
              <h3>Todavía no tienes certificados</h3>
              <p>Completa un curso con certificado y aparecerá aquí.</p>
              <a className="btn btn-gradient" href={data.length ? routes.misCursos : routes.cursos()}>{data.length ? 'Continuar aprendiendo' : 'Ver cursos'}</a>
            </div>
          )}
          <div className="certificate-grid">{issued.map((item) => <CertificateCard key={item.enrollment_id} certificate={item.progress.certificate!} />)}</div>
        </>
      )}
    </div>
  );
}
