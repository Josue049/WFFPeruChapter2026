import type {
  AcademyCourse,
  AcademyCourseInput,
  AcademyLessonInput,
  AcademyMaterial,
  AcademyModuleInput,
  LessonType,
} from "../../../types/academy";

/** `key` identifica cada fila en pantalla; no se envía al servidor. */
export type LessonDraft = AcademyLessonInput & { key: string };
export type ModuleDraft = Omit<AcademyModuleInput, "lessons"> & { key: string; lessons: LessonDraft[] };
export type CourseDraft = Omit<AcademyCourseInput, "modules" | "outcomes" | "skills"> & {
  modules: ModuleDraft[];
  /** Una línea por elemento. */
  outcomes: string;
  skills: string;
};

let sequence = 0;
export const newKey = () => `k${Date.now().toString(36)}-${(sequence += 1)}`;

export const newLesson = (type: LessonType = "video"): LessonDraft => ({
  key: newKey(),
  title: "",
  type,
  minutes: 5,
  body: "",
  video_url: "",
  poster_image: "",
  transcript: "",
  requires_video_completion: false,
  quiz: type === "quiz" ? [{ question: "", options: ["", ""], correct: 0, seconds: 30 }] : [],
  materials: [],
});

export const newModule = (index: number): ModuleDraft => ({
  key: newKey(),
  title: `Módulo ${index + 1}`,
  lessons: [newLesson()],
});

export const emptyCourse = (): CourseDraft => ({
  title: "",
  summary: "",
  description: "",
  thumbnail: "",
  intro_video_url: "",
  categories: [],
  level: "Principiante",
  outcomes: "",
  skills: "",
  instructor_name: "WFF Perú Chapter",
  instructor_role: "",
  instructor_bio: "",
  instructor_photo: "",
  co_instructors: [],
  in_progress: false,
  release_note: "",
  published: false,
  featured: false,
  position: 0,
  pass_score: 70,
  certificate_enabled: true,
  certificate_type: "completion",
  certificate_type_label: "",
  certificate_activity_name: "",
  certificate_recognition_text: "por haber culminado satisfactoriamente el curso de",
  certificate_duration_label: "Duración",
  certificate_duration_value: "",
  certificate_public_document: true,
  modules: [newModule(0)],
  materials: [],
});

export function toDraft(course: AcademyCourse): CourseDraft {
  const base = emptyCourse();
  // Solo los campos editables: la API rechaza los datos de solo lectura.
  const values = Object.fromEntries(
    Object.keys(base).map((key) => [key, course[key as keyof CourseDraft]]),
  ) as unknown as AcademyCourse;
  return {
    ...(values as unknown as CourseDraft),
    outcomes: course.outcomes.join("\n"),
    skills: course.skills.join("\n"),
    modules: course.modules.map((module) => ({
      ...module,
      key: newKey(),
      lessons: module.lessons.map((lesson) => ({ ...lesson, key: newKey() })),
    })),
  };
}

const lines = (value: string) => value.split("\n").map((line) => line.trim()).filter(Boolean);
/** Las filas de material totalmente vacías se descartan. */
const materials = (items: AcademyMaterial[]) => items.filter((item) => item.title.trim() || item.url.trim());

function lessonInput(lesson: LessonDraft): AcademyLessonInput {
  const input: AcademyLessonInput & { key?: string } = {
    ...lesson,
    quiz: lesson.type === "quiz" ? lesson.quiz : [],
    // Una evaluación no tiene docente propio.
    ...(lesson.type === "quiz" && { instructor_name: "", instructor_role: "" }),
    materials: materials(lesson.materials),
  };
  delete input.key; // la API rechaza campos desconocidos
  return input;
}

export function toInput(draft: CourseDraft): AcademyCourseInput {
  return {
    ...draft,
    outcomes: lines(draft.outcomes),
    skills: lines(draft.skills),
    materials: materials(draft.materials),
    modules: draft.modules.map((module) => ({
      id: module.id,
      title: module.title,
      lessons: module.lessons.map(lessonInput),
    })),
  };
}

/** Primer problema que impediría guardar, explicado en lenguaje claro. */
export function findProblem(draft: CourseDraft): string | null {
  if (draft.title.trim().length < 3) return "Escribe el título del curso (mínimo 3 caracteres).";
  if (draft.instructor_name.trim().length < 2) return "Escribe el nombre de quien dicta el curso.";
  if (draft.co_instructors.some((item) => item.name.trim().length < 2)) return "Cada docente necesita un nombre (o quítalo).";
  const missingMaterial = (items: AcademyMaterial[]) =>
    materials(items).some((item) => !item.title.trim() || !item.url.trim());
  if (missingMaterial(draft.materials)) return "Cada material del curso necesita nombre y archivo (o enlace).";
  for (const [moduleIndex, module] of draft.modules.entries()) {
    if (!module.title.trim()) return `El módulo ${moduleIndex + 1} no tiene título.`;
    for (const [index, lesson] of module.lessons.entries()) {
      const where = `Módulo ${moduleIndex + 1}, clase ${index + 1}`;
      if (!lesson.title.trim()) return `${where}: falta el título.`;
      if (missingMaterial(lesson.materials)) return `${where}: cada material necesita nombre y archivo (o enlace).`;
      if (lesson.type !== "quiz") continue;
      for (const [questionIndex, question] of lesson.quiz.entries()) {
        const label = `${where}, pregunta ${questionIndex + 1}`;
        if (question.question.trim().length < 3) return `${label}: escribe la pregunta.`;
        if (question.options.some((option) => !option.trim())) return `${label}: hay alternativas vacías.`;
      }
    }
  }
  return null;
}

export function move<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (target < 0 || target >= items.length) return items;
  const copy = [...items];
  [copy[index], copy[target]] = [copy[target], copy[index]];
  return copy;
}
