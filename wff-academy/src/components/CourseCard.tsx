import { Award, ClipboardCheck, GraduationCap, Layers3, PlayCircle } from 'lucide-react';
import { mediaUrl } from '../lib/api';
import { plural } from '../lib/format';
import { routes } from '../lib/router';
import type { CourseCardData } from '../types';

export function Thumbnail({ src, title }: { src: string; title: string }) {
  return src
    ? <img className="thumb" src={mediaUrl(src)} alt={`Miniatura del curso ${title}`} loading="lazy" />
    : <span className="thumb thumb--empty" aria-hidden="true"><GraduationCap size={42} /></span>;
}

export function CourseCard({ course }: { course: CourseCardData }) {
  return (
    <a className="course-card" href={routes.curso(course.slug)}>
      <div className="course-cover">
        <Thumbnail src={course.thumbnail} title={course.title} />
        <span className="badge badge--free">Gratis</span>
        {course.certificate_enabled && <span className="badge badge--cert"><Award size={13} /> Certificado</span>}
      </div>
      <div className="course-body">
        {course.categories[0] && <span className="course-category">{course.categories[0]}</span>}
        <h3>{course.title}</h3>
        <p>{course.instructor_name}</p>
        <div className="course-meta">
          <span><Layers3 />{plural(course.modules_count, 'módulo', 'módulos')}</span>
          <span><PlayCircle />{plural(course.lessons_count, 'clase', 'clases')}</span>
          {course.has_quiz && <span><ClipboardCheck />Evaluación</span>}
        </div>
      </div>
    </a>
  );
}
