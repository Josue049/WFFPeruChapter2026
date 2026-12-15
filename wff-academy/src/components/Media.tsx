import { ExternalLink, Video } from 'lucide-react';
import type { ReactNode } from 'react';
import { mediaUrl } from '../lib/api';

/** Dirección para incrustar un video de YouTube o Vimeo; null si es otro tipo de enlace. */
export function embedUrl(value: string): string | null {
  let url: URL;
  try { url = new URL(value); } catch { return null; }
  const host = url.hostname.replace(/^(www|m)\./, '');
  if (host === 'youtu.be' || host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const id = host === 'youtu.be'
      ? url.pathname.slice(1)
      : url.searchParams.get('v') ?? /^\/(?:embed|shorts|live)\/([^/]+)/.exec(url.pathname)?.[1];
    return id && /^[\w-]{6,20}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}?rel=0` : null;
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const match = /\/(?:video\/)?(\d+)(?:\/([\da-f]+))?/.exec(url.pathname);
    if (!match) return null;
    const hash = match[2] ?? url.searchParams.get('h');
    return `https://player.vimeo.com/video/${match[1]}${hash ? `?h=${encodeURIComponent(hash)}` : ''}`;
  }
  return null;
}

export function VideoPlayer({ url, poster, title, onEnded }: { url: string; poster?: string; title: string; onEnded?: (video: HTMLVideoElement) => void }) {
  const embed = embedUrl(url);
  if (embed) {
    return (
      <div className="video-frame">
        <iframe src={embed} title={title} allow="accelerometer; encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
      </div>
    );
  }
  const isFile = url.startsWith('/uploads/') || /\.(mp4|webm)(\?|$)/i.test(url);
  if (isFile) {
    return (
      <div className="video-frame">
        <video controls playsInline preload="metadata" src={mediaUrl(url)} poster={poster ? mediaUrl(poster) : undefined} onEnded={event => onEnded?.(event.currentTarget)}>
          Tu navegador no puede reproducir este video.
        </video>
      </div>
    );
  }
  return (
    <div className="video-frame video-frame--empty">
      <Video size={34} />
      {url ? <a className="btn btn-gradient" href={url} target="_blank" rel="noopener noreferrer">Ver el video <ExternalLink size={15} /></a> : <p>Esta clase aún no tiene video.</p>}
    </div>
  );
}

/** Texto del panel: párrafos separados por línea en blanco, «## » subtítulo y «- » lista. */
export function RichText({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  let paragraph: string[] = [];
  let list: string[] = [];
  const flush = () => {
    if (paragraph.length) blocks.push(<p key={blocks.length}>{paragraph.join('\n')}</p>);
    if (list.length) blocks.push(<ul key={blocks.length}>{list.map((item, index) => <li key={index}>{item}</li>)}</ul>);
    paragraph = [];
    list = [];
  };
  for (const line of text.replace(/\r/g, '').split('\n')) {
    if (!line.trim()) flush();
    else if (line.startsWith('## ')) { flush(); blocks.push(<h3 key={blocks.length}>{line.slice(3)}</h3>); }
    else if (line.startsWith('- ')) { if (paragraph.length) flush(); list.push(line.slice(2)); }
    else { if (list.length) flush(); paragraph.push(line); }
  }
  flush();
  return <div className="rich-text">{blocks}</div>;
}
