import type { CertificateType } from "./certificates";

export const ACADEMY_CATEGORIES = [
  "Liderazgo juvenil",
  "Gestión de proyectos",
  "Comunicación",
  "Sistemas alimentarios",
  "Agricultura sostenible",
  "Nutrición",
] as const;

export type LessonType = "video" | "reading" | "quiz";
export type CourseLevel = "Principiante" | "Intermedio" | "Avanzado";

export interface AcademyInstructor {
  name: string;
  role: string;
  bio: string;
  photo: string;
}

export interface AcademyMaterial {
  title: string;
  url: string;
}

export interface AcademyQuestion {
  question: string;
  options: string[];
  correct: number;
  seconds?: number;
  image?: string;
}

export interface AcademyLessonInput {
  id?: number;
  title: string;
  type: LessonType;
  minutes: number;
  body: string;
  video_url: string;
  secondary_video_url?: string;
  instructor_name?: string;
  instructor_role?: string;
  poster_image: string;
  transcript: string;
  requires_video_completion?: boolean;
  quiz: AcademyQuestion[];
  materials: AcademyMaterial[];
}

export interface AcademyModuleInput {
  id?: number;
  title: string;
  lessons: AcademyLessonInput[];
}

export interface AcademyCourseInput {
  title: string;
  summary: string;
  description: string;
  thumbnail: string;
  intro_video_url: string;
  categories: string[];
  level: CourseLevel;
  outcomes: string[];
  skills: string[];
  instructor_name: string;
  instructor_role: string;
  instructor_bio: string;
  instructor_photo: string;
  co_instructors: AcademyInstructor[];
  in_progress: boolean;
  release_note: string;
  published: boolean;
  featured: boolean;
  position: number;
  pass_score: number;
  certificate_enabled: boolean;
  certificate_type: CertificateType;
  certificate_type_label: string;
  certificate_activity_name: string;
  certificate_recognition_text: string;
  certificate_duration_label: string;
  certificate_duration_value: string;
  certificate_public_document: boolean;
  modules: AcademyModuleInput[];
  materials: AcademyMaterial[];
}

export interface AcademyCourse extends AcademyCourseInput {
  id: number;
  slug: string;
  updated_at: string;
  students_count: number;
  completed_count: number;
  certificates_count: number;
}

export interface AcademyCourseSummary {
  id: number;
  slug: string;
  title: string;
  thumbnail: string;
  published: boolean;
  featured: boolean;
  certificate_enabled: boolean;
  lessons_count: number;
  students_count: number;
  certificates_count: number;
  updated_at: string;
}

export interface AcademyStudent {
  id: number;
  full_name: string;
  email: string;
  is_active: boolean;
  created_at: string;
  last_login_at: string | null;
  courses_count: number;
  completed_count: number;
  certificates_count: number;
}

export interface AcademyStudentPage {
  items: AcademyStudent[];
  total: number;
  page: number;
  page_size: number;
}

export interface AcademyLimits {
  video_mb: number;
  file_mb: number;
}
