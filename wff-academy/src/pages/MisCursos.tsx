import { ArrowRight, Award, BookOpen } from 'lucide-react';
import { Thumbnail } from '../components/CourseCard';
import { Failure, Loading } from '../components/Status';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { plural } from '../lib/format';
import { routes } from '../lib/router';
import { useLoad } from '../lib/useLoad';
import type { MyCourse } from '../types';

export function MisCursos() {
  const { student } = useAuth();
  const { data, error, retry } = useLoad('my-courses', () => api.get<MyCourse[]>('/academy/me/courses'));
  const completed = data?.filter((item) => item.progress.completed_at).length ?? 0;

  return (
    <div className="container account">
      <header className="account-head">
        <div>
          <h1>Hola, {student?.full_name.split(' ')[0]}</h1>
          <p>{data?.length ? `${plural(data.length, 'curso inscrito', 'cursos inscritos')} · ${plural(completed, 'terminado', 'terminados')}` : 'Aquí aparecerán los cursos que comiences.'}</p>
        </div>
        <a className="btn btn-ghost" href={routes.cursos()}>Explorar cursos</a>
      </header>
      {error ? <Failure message={error.message} onRetry={retry} /> : !data ? <Loading /> : !data.length ? (
        <div className="empty">
          <BookOpen size={36} />
          <h3>Aún no empiezas ningún curso</h3>
          <p>Elige uno del catálogo y tu avance se guardará aquí.</p>
          <a className="btn btn-gradient" href={routes.cursos()}>Ver cursos <ArrowRight size={17} /></a>
        </div>
      ) : (
        <div className="course-grid">
          {data.map(({ enrollment_id, course, progress }) => (
            <article className="course-card my-course" key={enrollment_id}>
              <div className="course-cover"><Thumbnail src={course.thumbnail} title={course.title} /></div>
              <div className="course-body">
                <h3>{course.title}</h3>
                <div className="bar" role="progressbar" aria-label="Avance" aria-valuenow={progress.percent} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${progress.percent}%` }} /></div>
                <p>{progress.completed_at ? 'Completado' : `${progress.percent}% completado`}{!course.published && ' · Curso no disponible por ahora'}</p>
                <div className="my-course-actions">
                  {course.published && <a className="btn btn-gradient" href={routes.aula(course.slug)}>{progress.completed_at ? 'Repasar' : 'Continuar'} <ArrowRight size={16} /></a>}
                  {progress.completed_at && course.certificate_enabled && <a className="btn btn-ghost" href={routes.certificados}><Award size={16} /> Certificado</a>}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
