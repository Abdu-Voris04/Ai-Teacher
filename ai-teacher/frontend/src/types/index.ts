export interface Document {
  id: number;
  title: string;
  file: string;
  file_name: string;
  file_size: number;
  file_type: "pdf" | "docx" | "pptx" | "txt";
  word_count: number;
  page_count: number;
  status: "uploading" | "processing" | "ready" | "error";
  error_message: string;
  created_at: string;
}

export interface Analysis {
  id: number;
  document: number;
  short_summary: string;
  detailed_summary: string;
  key_concepts: { concept: string; explanation: string }[];
  key_definitions: { term: string; definition: string }[];
  chapter_breakdown: { title: string; summary: string }[];
  subject: string;
  difficulty_level: string;
  estimated_study_time: number;
  is_technical: boolean;
  generated_at: string;
}

export interface Question {
  id: number;
  question_type: "multiple_choice" | "true_false" | "fill_blank";
  text: string;
  options: string[];
  correct_answer: string;
  explanation: string;
  order: number;
}

export interface Quiz {
  id: number;
  title: string;
  quiz_type: string;
  difficulty: "easy" | "medium" | "hard";
  question_count: number;
  questions: Question[];
  created_at: string;
}

export interface QuizResult {
  id: number;
  quiz: number;
  score: number;
  total_questions: number;
  correct_answers: number;
  answers: Record<string, string>;
  time_taken: number;
  completed_at: string;
}

export interface Flashcard {
  id: number;
  front: string;
  back: string;
  hint: string;
  review_status: "new" | "learning" | "review" | "mastered";
  ease_factor: number;
  interval: number;
  next_review: string | null;
  order: number;
}

export interface FlashcardDeck {
  id: number;
  title: string;
  card_count: number;
  cards: Flashcard[];
  created_at: string;
}

export interface ChatMessage {
  id: number;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

export interface Chat {
  id: number;
  title: string;
  document: number | null;
  messages: ChatMessage[];
  created_at: string;
  updated_at: string;
}

export interface StudyPlan {
  id: number;
  title: string;
  plan_type: "daily" | "weekly" | "exam_prep";
  overview: string;
  exam_date: string | null;
  sessions: StudySession[];
  is_active: boolean;
  created_at: string;
}

export interface StudySession {
  day: string;
  topic: string;
  duration_min: number;
  tasks: string[];
}

export interface DashboardStats {
  documents: {
    total: number;
    this_month: number;
    by_type: { file_type: string; count: number }[];
  };
  quizzes: {
    total_taken: number;
    average_score: number;
    recent_results: { score: number; completed_at: string; "quiz__title": string }[];
  };
  flashcards: { total_reviewed: number; mastered: number };
  chats: { total_sessions: number; total_questions: number };
  study_streak: number;
  plan: string;
}
