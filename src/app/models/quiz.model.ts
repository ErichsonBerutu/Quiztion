export type NeonAccent = 'cyan' | 'pink' | 'violet' | 'lime' | 'amber';
export type DifficultyLevel = 'Mudah' | 'Menengah' | 'Sulit';

export interface QuizCategory {
  id: string;
  name: string;
  tagline: string;
  icon: string;
  accent: NeonAccent;
  questionCount: number;
  difficulty: DifficultyLevel;
  xpReward: number;
}

export interface RecentGame {
  id: string;
  categoryId: string;
  categoryName: string;
  categoryIcon: string;
  accent: NeonAccent;
  score: number;
  correctAnswers: number;
  totalQuestions: number;
  accuracy: number;
  playedAt: string;
}

export interface PlayerStats {
  totalScore: number;
  totalGames: number;
  accuracy: number;
  bestScore: number;
  level: number;
  rankTitle: string;
}

export interface QuizQuestion {
  id: string;
  categoryId: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

