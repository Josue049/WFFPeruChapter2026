import type { AcademyApi } from "../../../services/academy";
import type { AcademyLimits, AcademyQuestion, LessonType } from "../../../types/academy";
import forms from "../AdminForms.module.css";
import { ImageField } from "../ImageField";
import styles from "./Academy.module.css";
import { newLesson } from "./courseDraft";
import type { LessonDraft } from "./courseDraft";
import { MaterialsEditor } from "./MaterialsEditor";
import { UploadField } from "./UploadField";

export const LESSON_TYPES: Record<LessonType, string> = { video: "Video", reading: "Lectura", quiz: "Evaluación" };

interface LessonEditorProps {
  api: AcademyApi;
  token: string;
  limits: AcademyLimits | null;
  lesson: LessonDraft;
  onChange: (update: (current: LessonDraft) => LessonDraft) => void;
  onBusy: (busy: boolean) => void;
}

function QuizEditor({ questions, onChange }: { questions: AcademyQuestion[]; onChange: (next: AcademyQuestion[]) => void }) {
  const patch = (index: number, changes: Partial<AcademyQuestion>) =>
    onChange(questions.map((item, position) => (position === index ? { ...item, ...changes } : item)));

  return (
    <div className={styles.stack}>
      {questions.map((question, index) => (
        <fieldset className={styles.question} key={index}>
          <legend>Pregunta {index + 1}</legend>
          <div className={forms.field}>
            <input aria-label={`Pregunta ${index + 1}`} value={question.question} maxLength={500} placeholder="Escribe la pregunta" onChange={(event) => patch(index, { question: event.target.value })} />
          </div>
          <p className={styles.hint}>Marca la alternativa correcta.</p>
          {question.options.map((option, optionIndex) => (
            <div className={styles.option} key={optionIndex}>
              <input
                type="radio"
                name={`correct-${index}-${question.options.length}`}
                aria-label={`Alternativa ${optionIndex + 1} es la correcta`}
                checked={question.correct === optionIndex}
                onChange={() => patch(index, { correct: optionIndex })}
              />
              <input
                className={styles.optionText}
                aria-label={`Texto de la alternativa ${optionIndex + 1}`}
                value={option}
                maxLength={300}
                placeholder={`Alternativa ${optionIndex + 1}`}
                onChange={(event) => patch(index, { options: question.options.map((item, position) => (position === optionIndex ? event.target.value : item)) })}
              />
              <button
                type="button"
                className={styles.iconButton}
                aria-label="Quitar alternativa"
                disabled={question.options.length <= 2}
                onClick={() => patch(index, {
                  options: question.options.filter((_, position) => position !== optionIndex),
                  correct: question.correct === optionIndex ? 0 : question.correct - (question.correct > optionIndex ? 1 : 0),
                })}
              >×</button>
            </div>
          ))}
          <div className={styles.inline}>
            <button type="button" className={forms.secondaryButton} disabled={question.options.length >= 8} onClick={() => patch(index, { options: [...question.options, ""] })}>+ Alternativa</button>
            <button type="button" className={forms.dangerButton} onClick={() => onChange(questions.filter((_, position) => position !== index))}>Quitar pregunta</button>
          </div>
        </fieldset>
      ))}
      <button type="button" className={`${forms.secondaryButton} ${styles.addButton}`} disabled={questions.length >= 50} onClick={() => onChange([...questions, { question: "", options: ["", ""], correct: 0 }])}>
        + Agregar pregunta
      </button>
    </div>
  );
}

export function LessonEditor({ api, token, limits, lesson, onChange, onBusy }: LessonEditorProps) {
  const patch = (changes: Partial<LessonDraft>) => onChange((current) => ({ ...current, ...changes }));

  return (
    <div className={styles.lessonBody}>
      <div className={styles.lessonGrid}>
        <div className={forms.field}>
          <label>Título de la clase *
            <input value={lesson.title} maxLength={200} onChange={(event) => patch({ title: event.target.value })} />
          </label>
        </div>
        <div className={forms.field}>
          <label>Tipo
            <select
              value={lesson.type}
              onChange={(event) => {
                const type = event.target.value as LessonType;
                onChange((current) => ({ ...current, type, quiz: type === "quiz" && !current.quiz.length ? newLesson("quiz").quiz : current.quiz }));
              }}
            >
              {Object.entries(LESSON_TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        </div>
        <div className={forms.field}>
          <label>Minutos
            <input type="number" min={1} max={600} value={lesson.minutes} onChange={(event) => patch({ minutes: Math.min(600, Math.max(1, Math.round(Number(event.target.value)) || 1)) })} />
          </label>
        </div>
      </div>

      {lesson.type === "video" && (
        <>
          <UploadField
            label="Video de la clase"
            value={lesson.video_url}
            accept="video/mp4,video/webm,.mp4,.webm"
            maxMb={limits?.video_mb}
            placeholder="Enlace de YouTube o Vimeo, o sube un MP4"
            help={`YouTube/Vimeo (recomendado para videos largos) o un archivo MP4/WebM${limits ? ` de hasta ${limits.video_mb} MB` : ""}.`}
            upload={api.uploadVideo}
            onBusy={onBusy}
            onChange={(video_url) => patch({ video_url })}
          />
          <ImageField label="Imagen de portada del video (opcional)" value={lesson.poster_image} token={token} onChange={(poster_image) => patch({ poster_image })} />
        </>
      )}

      <div className={forms.field}>
        <label>{lesson.type === "reading" ? "Contenido de la lectura" : lesson.type === "quiz" ? "Indicaciones (opcional)" : "Descripción (opcional)"}
          <textarea rows={lesson.type === "reading" ? 12 : 3} value={lesson.body} maxLength={60000} onChange={(event) => patch({ body: event.target.value })} />
        </label>
        <small>Deja una línea en blanco para separar párrafos. Empieza una línea con «## » para un subtítulo y con «- » para una lista.</small>
      </div>

      {lesson.type === "video" && (
        <div className={forms.field}>
          <label>Transcripción (opcional)
            <textarea rows={4} value={lesson.transcript} maxLength={60000} onChange={(event) => patch({ transcript: event.target.value })} />
          </label>
        </div>
      )}

      {lesson.type === "quiz" && <QuizEditor questions={lesson.quiz} onChange={(quiz) => patch({ quiz })} />}

      <div>
        <h4 className={styles.subheading}>Materiales de esta clase</h4>
        <MaterialsEditor
          api={api}
          limits={limits}
          value={lesson.materials}
          onBusy={onBusy}
          onChange={(update) => onChange((current) => ({ ...current, materials: update(current.materials) }))}
        />
      </div>
    </div>
  );
}
