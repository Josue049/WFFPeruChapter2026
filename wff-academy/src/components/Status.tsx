import { AlertCircle, LoaderCircle } from 'lucide-react';
import type { ReactNode } from 'react';

export function Loading({ label = 'Cargando…' }: { label?: string }) {
  return <div className="status" role="status"><LoaderCircle className="spin" size={34} /><p>{label}</p></div>;
}

export function Failure({ title = 'Algo salió mal', message, onRetry, children }: { title?: string; message: string; onRetry?: () => void; children?: ReactNode }) {
  return (
    <div className="status" role="alert">
      <AlertCircle size={38} />
      <h2>{title}</h2>
      <p>{message}</p>
      {onRetry && <button type="button" className="btn btn-gradient" onClick={onRetry}>Reintentar</button>}
      {children}
    </div>
  );
}
