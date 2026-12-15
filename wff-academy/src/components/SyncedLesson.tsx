import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, ArrowLeftRight, Search } from 'lucide-react';
import { mediaUrl } from '../lib/api';
import type { Lesson } from '../types';

const seconds = (stamp: string) => stamp.split(':').reduce((total, part) => total * 60 + Number(part), 0);
export function SyncedLesson({ lesson, onEnded }: { lesson: Lesson; onEnded: (video: HTMLVideoElement) => void }) {
  const primary = useRef<HTMLVideoElement>(null);
  const secondary = useRef<HTMLVideoElement>(null);
  const active = useRef<HTMLButtonElement>(null);
  const [swapped, setSwapped] = useState(false);
  const [time, setTime] = useState(0);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const cues = useMemo(() => lesson.transcript.replace(/\r/g, '').split(/\n\n+/).flatMap(block => {
    const lines = block.split('\n');
    const index = lines.findIndex(line => line.includes(' --> '));
    if (index < 0) return [];
    const [start, end] = lines[index].split(' --> ');
    return [{ start: seconds(start), end: seconds(end.split(' ')[0]), text: lines.slice(index + 1).join(' ').replace(/^FAOPE:\s*/, '') }];
  }), [lesson.transcript]);
  const current = cues.findIndex(cue => time >= cue.start && time < cue.end);
  // Solo se desplaza la lista: scrollIntoView movería también la página.
  useEffect(() => {
    const cue = active.current, list = cue?.parentElement;
    if (query || !cue || !list) return;
    const item = cue.getBoundingClientRect(), box = list.getBoundingClientRect();
    const offset = item.top < box.top ? item.top - box.top : Math.max(0, item.bottom - box.bottom);
    if (offset) list.scrollBy({ top: offset, behavior: 'smooth' });
  }, [current, query]);
  // La presentación manda; la cámara la sigue. `holding` = pausamos la presentación para esperar a la cámara.
  const holding = useRef(false);
  const align = () => {
    const a = primary.current, b = secondary.current;
    if (!a || !b) return;
    if (Math.abs(a.currentTime - b.currentTime) > .15) b.currentTime = a.currentTime;
    setTime(a.currentTime);
  };
  const follow = () => {
    const a = primary.current, b = secondary.current;
    if (!a || !b) return;
    setTime(a.currentTime);
    // Nunca pedir otro salto mientras hay uno en curso: la imagen se quedaría congelada.
    if (a.seeking || b.seeking) return;
    const drift = a.currentTime - b.currentTime;
    if (Math.abs(drift) > 1) b.currentTime = a.currentTime;
    // Los desfases pequeños se corrigen acelerando o frenando un poco, sin saltos.
    else b.playbackRate = a.playbackRate * (Math.abs(drift) > .15 ? 1 + Math.sign(drift) * .08 : 1);
  };
  const playSecondary = () => {
    const a = primary.current, b = secondary.current;
    if (!a || !b || a.paused || !b.paused) return;
    void b.play().then(() => setError('')).catch(reason => { if (reason.name === 'AbortError') return; a.pause(); setError('No se pudo reproducir el video sincronizado. Comprueba que ambos archivos se puedan reproducir.'); });
  };
  const hold = () => {
    const a = primary.current;
    if (!a || a.paused) return;
    holding.current = true;
    a.pause();
  };
  const release = () => {
    const a = primary.current, b = secondary.current;
    if (!holding.current || !a || !b || a.seeking || b.seeking || b.readyState < HTMLMediaElement.HAVE_FUTURE_DATA) return;
    holding.current = false;
    void a.play().catch(() => undefined);
  };
  return <div className={`synced-lesson ${swapped ? 'is-swapped' : ''}`}>
    <div className="synced-toolbar">
      <button className="btn btn-ghost" type="button" onClick={() => setSwapped(!swapped)} aria-pressed={swapped}><ArrowLeftRight size={16} /> Intercambiar videos</button>
      <span>Controla ambos videos desde la presentación</span>
    </div>
    <div className="synced-presentation">
      <video ref={primary} controls playsInline preload="auto" src={mediaUrl(lesson.video_url)} aria-label="Presentación y control de la sesión"
        onTimeUpdate={follow} onSeeking={align} onSeeked={() => { align(); release(); }} onRateChange={follow} onPlaying={playSecondary}
        onPause={() => secondary.current?.pause()} onWaiting={() => secondary.current?.pause()}
        onEnded={event => { secondary.current?.pause(); onEnded(event.currentTarget); }} onError={() => setError('No se pudo cargar la presentación.')} />
    </div>
    <div className="synced-camera">
      <video ref={secondary} muted playsInline preload="auto" src={mediaUrl(lesson.secondary_video_url!)} aria-label={`Cámara de ${lesson.instructor_name ?? 'la profesora'}`}
        onLoadedMetadata={align} onSeeking={hold} onWaiting={hold} onSeeked={release} onCanPlay={() => { release(); playSecondary(); }} onError={() => { primary.current?.pause(); setError('No se pudo cargar el video de la profesora.'); }} />
      <p>{lesson.instructor_name} · {lesson.instructor_role}</p>
    </div>
    <section className="synced-transcript" aria-label="Transcripción sincronizada">
      <h3>Transcripción</h3>
      <label><Search size={16} /><input type="search" placeholder="Buscar transcripción" aria-label="Buscar transcripción" value={query} onChange={e => setQuery(e.target.value)} /></label>
      <div className="synced-cues">
        {cues.map((cue, index) => (!query || cue.text.toLocaleLowerCase().includes(query.toLocaleLowerCase())) && <button key={index} ref={current === index ? active : undefined} type="button" className={current === index ? 'is-active' : ''} aria-current={current === index ? 'true' : undefined} onClick={() => { if (primary.current) { primary.current.currentTime = cue.start; align(); } }}><small>{new Date(cue.start * 1000).toISOString().slice(11, 19)} <ArrowUpRight size={12} /></small>{cue.text}</button>)}
        {query && !cues.some(cue => cue.text.toLocaleLowerCase().includes(query.toLocaleLowerCase())) && <p>No hay coincidencias.</p>}
      </div>
    </section>
    {error && <p className="feedback is-fail" role="alert">{error}</p>}
  </div>;
}
