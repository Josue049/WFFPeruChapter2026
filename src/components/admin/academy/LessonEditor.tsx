import type { AcademyQuestion, LessonType } from "../../../types/academy";
import { mediaUrl } from "../../../utils/mediaUrl";
import forms from "../AdminForms.module.css";
import { ImageField } from "../ImageField";
import styles from "./Academy.module.css";
import quiz from "./QuizEditor.module.css";

export const LESSON_TYPES: Record<LessonType, string> = { video: "Video", reading: "Lectura", quiz: "Evaluación" };

const IMAGE_ASPECTS = [{ label: "Horizontal 16:9", value: 16 / 9 }];

export function QuizEditor({ questions, image, token, onChange }: { questions: AcademyQuestion[]; image: string; token: string; onChange: (next: AcademyQuestion[]) => void }) {
  const patch = (index: number, changes: Partial<AcademyQuestion>) =>
    onChange(questions.map((item, position) => (position === index ? { ...item, ...changes } : item)));

  const total = questions.length;

  return (
    <div className={styles.stack}>
      <p className={styles.hint}>{total} {total === 1 ? "pregunta" : "preguntas"} en total. Marca con ✓ la alternativa correcta de cada una.</p>
      {questions.map((question, index) => (
        <div className={quiz.board} role="group" aria-label={`Pregunta ${index + 1}`} key={index}>
          <div className={quiz.progress}>
            <span>Pregunta {index + 1} de {total}</span>
            <progress max={total} value={index + 1} />
            <button type="button" className={quiz.drop} onClick={() => onChange(questions.filter((_, position) => position !== index))}>Quitar pregunta</button>
          </div>
          <input className={quiz.question} aria-label={`Texto de la pregunta ${index + 1}`} value={question.question} maxLength={500} placeholder="Escribe la pregunta" onChange={(event) => patch(index, { question: event.target.value })} />
          <div className={quiz.stage}>
            <label className={quiz.timer}>
              <select value={question.seconds ?? 30} onChange={(event) => patch(index, { seconds: Number(event.target.value) })}>
                {[...new Set([10, 20, 30, 45, 60, 90, 120, 180, question.seconds ?? 30])].sort((a, b) => a - b).map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
              segundos
            </label>
            <div className={quiz.media}>
              {/* Con imagen propia, la vista previa la pone el propio campo. */}
              {!question.image && image && <img src={mediaUrl(image)} alt="" />}
              <ImageField
                label="Cambiar imagen"
                help="Si no subes una, se muestra la miniatura del curso."
                value={question.image ?? ""}
                token={token}
                aspects={IMAGE_ASPECTS}
                maxOutputWidth={1280}
                onChange={(next) => patch(index, { image: next })}
              />
            </div>
            <p className={quiz.total}><strong>{index + 1}/{total}</strong><small>preguntas</small></p>
          </div>
          <div className={quiz.options}>
            {question.options.map((option, optionIndex) => (
              <div className={question.correct === optionIndex ? quiz.correct : undefined} key={optionIndex}>
                <span className={quiz.shape} aria-hidden="true" />
                <input
                  className={quiz.text}
                  aria-label={`Texto de la alternativa ${optionIndex + 1}`}
                  value={option}
                  maxLength={300}
                  placeholder={`Alternativa ${optionIndex + 1}`}
                  onChange={(event) => patch(index, { options: question.options.map((item, position) => (position === optionIndex ? event.target.value : item)) })}
                />
                <button type="button" className={quiz.mark} aria-label={`Alternativa ${optionIndex + 1} es la correcta`} aria-pressed={question.correct === optionIndex} onClick={() => patch(index, { correct: optionIndex })}>✓</button>
                <button
                  type="button"
                  className={quiz.remove}
                  aria-label="Quitar alternativa"
                  disabled={question.options.length <= 2}
                  onClick={() => patch(index, {
                    options: question.options.filter((_, position) => position !== optionIndex),
                    correct: question.correct === optionIndex ? 0 : question.correct - (question.correct > optionIndex ? 1 : 0),
                  })}
                >×</button>
              </div>
            ))}
          </div>
          <button type="button" className={quiz.add} disabled={question.options.length >= 8} onClick={() => patch(index, { options: [...question.options, ""] })}>+ Alternativa</button>
        </div>
      ))}
      <button type="button" className={`${forms.secondaryButton} ${styles.addButton}`} disabled={total >= 50} onClick={() => onChange([...questions, { question: "", options: ["", ""], correct: 0, seconds: 30 }])}>
        + Agregar pregunta
      </button>
    </div>
  );
}
