import { Award, ClipboardCheck, Clock, PlayCircle } from 'lucide-react';
import { mediaUrl } from '../lib/api';
import { duration, plural } from '../lib/format';
import { routes } from '../lib/router';
import type { CourseCardData } from '../types';

export function Thumbnail({ src, title }: { src: string; title: string }) {
  return src
    ? <img className="thumb" src={mediaUrl(src)} alt={`Miniatura del curso ${title}`} loading="lazy" />
    : <img className="thumb thumb--empty" src="/images/academy-catalog.png" alt="" loading="lazy" />;
}

const topicCovers: Record<string, string> = {
  'Liderazgo juvenil': '/images/academy-leadership.webp',
  'Sistemas alimentarios': '/images/academy-andean-food.webp',
};

export function CourseCard({ course }: { course: CourseCardData }) {
  const topicCover = course.categories.map((category) => topicCovers[category]).find(Boolean);
  const usesSitePlaceholder = /\/img\/FondoFAO4\.webp(?:[?#]|$)/i.test(course.thumbnail);
  const cover = usesSitePlaceholder || !course.thumbnail ? topicCover ?? course.thumbnail : course.thumbnail;

  return (
    <a className="course-card" href={routes.curso(course.slug)}>
      <div className="course-cover">
        <Thumbnail src={cover} title={course.title} />
        {course.certificate_enabled && <span className="badge badge--cert"><Award size={13} /> Certificado</span>}
      </div>
      <div className="course-body">
        {course.categories[0] && <span className="course-category">{course.categories[0]}</span>}
        <h3>{course.title}</h3>
        <p>{course.summary}</p>
        <div className="course-meta">
          <span><Clock />{duration(course.minutes)}</span>
          <span><PlayCircle />{plural(course.lessons_count, 'clase', 'clases')}</span>
          {course.has_quiz && <span><ClipboardCheck />Evaluación</span>}
          <span>{course.level}</span>
          {course.in_progress && <span><Clock />{course.release_note || 'En publicación'}</span>}
        </div>
      </div>
    </a>
  );
}
