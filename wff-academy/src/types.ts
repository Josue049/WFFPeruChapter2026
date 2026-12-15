export type LessonType = 'video' | 'reading' | 'quiz';

export interface Student {
  id: number;
  email: string;
  full_name: string;
}

export interface Session {
  access_token: string;
  student: Student;
}

export interface CourseCardData {
  id: number;
  slug: string;
  title: string;
  summary: string;
  thumbnail: string;
  categories: string[];
  level: string;
  instructor_name: string;
  featured: boolean;
  modules_count: number;
  lessons_count: number;
  minutes: number;
  has_quiz: boolean;
  certificate_enabled: boolean;
  in_progress?: boolean;
  release_note?: string;
}

export interface OutlineLesson {
  id: number;
  title: string;
  type: LessonType;
  minutes: number;
}

export interface CourseDetail extends CourseCardData {
  description: string;
  intro_video_url: string;
  outcomes: string[];
  skills: string[];
  instructor_role: string;
  instructor_bio: string;
  instructor_photo: string;
  co_instructors?: { name: string; role: string; bio: string; photo: string }[];
  pass_score: number;
  materials_count: number;
  modules: { id: number; title: string; lessons: OutlineLesson[] }[];
}

export interface Material {
  id: number;
  title: string;
  url: string;
}

export interface Lesson extends OutlineLesson {
  body: string;
  video_url: string;
  secondary_video_url?: string;
  instructor_name?: string;
  instructor_role?: string;
  poster_image: string;
  transcript: string;
  requires_video_completion?: boolean;
  quiz: { question: string; options: string[]; seconds?: number; image?: string }[];
  materials: Material[];
}

export interface Classroom extends CourseCardData {
  pass_score: number;
  materials: Material[];
  modules: { id: number; title: string; lessons: Lesson[] }[];
}

export interface Certificate {
  code: string;
  status: 'valid' | 'revoked';
  recipient_name: string;
  activity_name: string;
  certificate_date: string;
  validation_url: string;
}

export interface Progress {
  completed_lesson_ids: number[];
  scores: Record<string, number>;
  percent: number;
  completed_at: string | null;
  certificate: Certificate | null;
  certificate_error: string | null;
}

export interface QuizResult {
  score: number;
  passed: boolean;
  required: number;
  correct_count: number;
  total: number;
  progress: Progress;
}

export interface MyCourse {
  enrollment_id: number;
  course: CourseCardData & { published: boolean };
  progress: Progress;
}
