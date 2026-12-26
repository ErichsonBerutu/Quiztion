import { Injectable, signal } from '@angular/core';
import { QUIZ_QUESTIONS } from '../data/quiz-questions.data';
import { PlayerStats, QuizCategory, QuizQuestion, RecentGame } from '../models/quiz.model';

const HISTORY_KEY_PREFIX = 'quiztion_history_v2_';
const CATEGORIES_KEY = 'quiztion_categories_v1';
const QUESTIONS_KEY = 'quiztion_questions_v2';

const DEFAULT_CATEGORIES: QuizCategory[] = [
  {
    id: 'science',
    name: 'Sains & Space',
    tagline: 'Planet, eksperimen seru, dan misteri alam semesta',
    icon: '🚀',
    accent: 'cyan',
    questionCount: 10,
    difficulty: 'Menengah',
    xpReward: 1000,
  },
  {
    id: 'tech',
    name: 'Teknologi & Coding',
    tagline: 'Gadget, AI, internet, dan logika dunia digital',
    icon: '💻',
    accent: 'violet',
    questionCount: 10,
    difficulty: 'Sulit',
    xpReward: 1000,
  },
  {
    id: 'gaming',
    name: 'Gaming & Esports',
    tagline: 'Tebak karakter, lore game populer, dan turnamen',
    icon: '🎮',
    accent: 'pink',
    questionCount: 10,
    difficulty: 'Mudah',
    xpReward: 1000,
  },
  {
    id: 'pop',
    name: 'Pop Culture & Musik',
    tagline: 'Film hits, anime, tren viral, dan lagu favorit',
    icon: '🎧',
    accent: 'amber',
    questionCount: 10,
    difficulty: 'Mudah',
    xpReward: 1000,
  },
  {
    id: 'history',
    name: 'Sejarah & Dunia',
    tagline: 'Peristiwa ikonik, tokoh hebat, dan budaya global',
    icon: '🌍',
    accent: 'lime',
    questionCount: 10,
    difficulty: 'Menengah',
    xpReward: 1000,
  },
  {
    id: 'logic',
    name: 'Logika & Teka-Teki',
    tagline: 'Uji kecepatan berpikir dengan soal jebakan seru',
    icon: '🧠',
    accent: 'cyan',
    questionCount: 10,
    difficulty: 'Sulit',
    xpReward: 1000,
  },
];

const DEMO_RECENT_GAMES: RecentGame[] = [
  {
    id: 'g-101',
    categoryId: 'gaming',
    categoryName: 'Gaming & Esports',
    categoryIcon: '🎮',
    accent: 'pink',
    score: 900,
    correctAnswers: 9,
    totalQuestions: 10,
    accuracy: 90,
    playedAt: 'Hari ini, 11:40',
  },
  {
    id: 'g-102',
    categoryId: 'science',
    categoryName: 'Sains & Space',
    categoryIcon: '🚀',
    accent: 'cyan',
    score: 800,
    correctAnswers: 8,
    totalQuestions: 10,
    accuracy: 80,
    playedAt: 'Hari ini, 09:15',
  },
  {
    id: 'g-103',
    categoryId: 'tech',
    categoryName: 'Teknologi & Coding',
    categoryIcon: '💻',
    accent: 'violet',
    score: 700,
    correctAnswers: 7,
    totalQuestions: 10,
    accuracy: 70,
    playedAt: 'Kemarin, 20:05',
  },
  {
    id: 'g-104',
    categoryId: 'pop',
    categoryName: 'Pop Culture & Musik',
    categoryIcon: '🎧',
    accent: 'amber',
    score: 1000,
    correctAnswers: 10,
    totalQuestions: 10,
    accuracy: 100,
    playedAt: '2 hari lalu',
  },
  {
    id: 'g-105',
    categoryId: 'logic',
    categoryName: 'Logika & Teka-Teki',
    categoryIcon: '🧠',
    accent: 'cyan',
    score: 500,
    correctAnswers: 5,
    totalQuestions: 10,
    accuracy: 50,
    playedAt: '3 hari lalu',
  },
];

@Injectable({ providedIn: 'root' })
export class PlayerDataService {
  private readonly categoriesSignal = signal<QuizCategory[]>(this.loadCategories());
  private readonly questionsSignal = signal<QuizQuestion[]>(this.loadQuestions());

  readonly categories = this.categoriesSignal.asReadonly();
  readonly questions = this.questionsSignal.asReadonly();

  // ===== Read Helpers =====
  getCategories(): QuizCategory[] {
    const questions = this.questionsSignal();
    return this.categoriesSignal().map((cat) => ({
      ...cat,
      questionCount: questions.filter((q) => q.categoryId === cat.id).length,
    }));
  }

  getCategoryById(categoryId: string): QuizCategory | undefined {
    return this.getCategories().find((cat) => cat.id === categoryId);
  }

  getAllQuestions(): QuizQuestion[] {
    return this.questionsSignal();
  }

  getQuestionsByCategory(categoryId: string): QuizQuestion[] {
    return this.questionsSignal().filter((question) => question.categoryId === categoryId);
  }

  getTotalGamesCount(): number {
    let total = 0;
    let foundDemoHistory = false;

    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key || !key.startsWith(HISTORY_KEY_PREFIX)) continue;
        if (key === `${HISTORY_KEY_PREFIX}demo-player-1`) {
          foundDemoHistory = true;
        }
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          total += parsed.length;
        }
      }
    } catch {
      return DEMO_RECENT_GAMES.length;
    }

    if (!foundDemoHistory) {
      total += DEMO_RECENT_GAMES.length;
    }

    return total;
  }

  // ===== Category CRUD =====
  addCategory(input: Omit<QuizCategory, 'id' | 'questionCount'>): QuizCategory {
    const baseId = input.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'category';
    const existingIds = new Set(this.categoriesSignal().map((c) => c.id));
    let uniqueId = baseId;
    let counter = 2;
    while (existingIds.has(uniqueId)) {
      uniqueId = `${baseId}-${counter++}`;
    }

    const created: QuizCategory = {
      ...input,
      id: uniqueId,
      questionCount: 0,
    };

    const next = [...this.categoriesSignal(), created];
    this.categoriesSignal.set(next);
    this.saveToStorage(CATEGORIES_KEY, next);
    return created;
  }

  updateCategory(id: string, patch: Omit<QuizCategory, 'id' | 'questionCount'>): boolean {
    const current = this.categoriesSignal();
    const index = current.findIndex((cat) => cat.id === id);
    if (index === -1) return false;

    const updated: QuizCategory = {
      ...current[index],
      ...patch,
    };
    const next = [...current];
    next[index] = updated;
    this.categoriesSignal.set(next);
    this.saveToStorage(CATEGORIES_KEY, next);
    return true;
  }

  deleteCategory(id: string): boolean {
    const current = this.categoriesSignal();
    if (!current.some((cat) => cat.id === id)) return false;

    const nextCategories = current.filter((cat) => cat.id !== id);
    const nextQuestions = this.questionsSignal().filter((q) => q.categoryId !== id);

    this.categoriesSignal.set(nextCategories);
    this.questionsSignal.set(nextQuestions);
    this.saveToStorage(CATEGORIES_KEY, nextCategories);
    this.saveToStorage(QUESTIONS_KEY, nextQuestions);
    return true;
  }

  // ===== Question CRUD =====
  addQuestion(input: Omit<QuizQuestion, 'id'>): QuizQuestion {
    const created: QuizQuestion = {
      ...input,
      id: `q-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    };
    const next = [created, ...this.questionsSignal()];
    this.questionsSignal.set(next);
    this.saveToStorage(QUESTIONS_KEY, next);
    return created;
  }

  updateQuestion(id: string, patch: Omit<QuizQuestion, 'id'>): boolean {
    const current = this.questionsSignal();
    const index = current.findIndex((q) => q.id === id);
    if (index === -1) return false;

    const next = [...current];
    next[index] = { id, ...patch };
    this.questionsSignal.set(next);
    this.saveToStorage(QUESTIONS_KEY, next);
    return true;
  }

  deleteQuestion(id: string): boolean {
    const current = this.questionsSignal();
    if (!current.some((q) => q.id === id)) return false;

    const next = current.filter((q) => q.id !== id);
    this.questionsSignal.set(next);
    this.saveToStorage(QUESTIONS_KEY, next);
    return true;
  }

  // ===== Player Match History =====
  recordGameResult(userId: string, game: RecentGame): void {
    const existing = this.getRecentGames(userId);
    const updated = [game, ...existing].slice(0, 10);
    this.saveRecentGames(userId, updated);
  }

  clearPlayerHistory(userId: string): void {
    try {
      localStorage.removeItem(`${HISTORY_KEY_PREFIX}${userId}`);
    } catch {
      // ignore storage errors
    }
  }

  getRecentGames(userId: string): RecentGame[] {
    const key = `${HISTORY_KEY_PREFIX}${userId}`;
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed as RecentGame[];
        }
      }
    } catch {
      // ignore storage errors
    }

    if (userId === 'demo-player-1') {
      this.saveRecentGames(userId, DEMO_RECENT_GAMES);
      return [...DEMO_RECENT_GAMES];
    }

    return [];
  }

  computeStats(games: RecentGame[]): PlayerStats {
    if (games.length === 0) {
      return {
        totalScore: 0,
        totalGames: 0,
        accuracy: 0,
        bestScore: 0,
        level: 1,
        rankTitle: 'Rookie',
      };
    }

    const totalScore = games.reduce((sum, game) => sum + game.score, 0);
    const totalGames = games.length;
    const totalCorrect = games.reduce((sum, game) => sum + game.correctAnswers, 0);
    const totalQuestions = games.reduce((sum, game) => sum + game.totalQuestions, 0);
    const accuracy = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
    const bestScore = games.reduce((max, game) => Math.max(max, game.score), 0);
    const level = Math.max(1, Math.floor(totalScore / 500) + 1);

    let rankTitle = 'Rookie';
    if (level >= 15) rankTitle = 'Legend';
    else if (level >= 10) rankTitle = 'Cyber Pro';
    else if (level >= 6) rankTitle = 'Neon Ace';
    else if (level >= 3) rankTitle = 'Challenger';

    return {
      totalScore,
      totalGames,
      accuracy,
      bestScore,
      level,
      rankTitle,
    };
  }

  private loadCategories(): QuizCategory[] {
    try {
      const raw = localStorage.getItem(CATEGORIES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed as QuizCategory[];
        }
      }
    } catch {
      // ignore storage errors
    }
    this.saveToStorage(CATEGORIES_KEY, DEFAULT_CATEGORIES);
    return DEFAULT_CATEGORIES.map((c) => ({ ...c }));
  }

  private loadQuestions(): QuizQuestion[] {
    try {
      const raw = localStorage.getItem(QUESTIONS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed as QuizQuestion[];
        }
      }
    } catch {
      // ignore storage errors
    }
    const seeded = QUIZ_QUESTIONS.map((q) => ({
      ...q,
      options: [...q.options] as [string, string, string, string],
    }));
    this.saveToStorage(QUESTIONS_KEY, seeded);
    return seeded;
  }

  private saveRecentGames(userId: string, games: RecentGame[]): void {
    this.saveToStorage(`${HISTORY_KEY_PREFIX}${userId}`, games);
  }

  private saveToStorage(key: string, value: unknown): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore storage errors
    }
  }
}
