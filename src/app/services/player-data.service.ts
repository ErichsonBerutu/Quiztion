import { Injectable, inject, signal } from '@angular/core';
import {
  DifficultyLevel,
  NeonAccent,
  PlayerStats,
  QuizCategory,
  QuizQuestion,
  RecentGame,
} from '../models/quiz.model';
import { SupabaseService } from './supabase.service';

interface CategoryRow {
  id: string;
  name: string;
  tagline: string;
  icon: string;
  accent: NeonAccent;
  difficulty: DifficultyLevel;
  xp_reward: number;
  created_at: string;
}

interface QuestionRow {
  id: string;
  category_id: string;
  prompt: string;
  options: [string, string, string, string];
  correct_index: number;
  explanation: string;
  created_at: string;
}

interface GameHistoryRow {
  id: string;
  user_id: string;
  category_id: string | null;
  category_name: string;
  category_icon: string;
  accent: NeonAccent;
  score: number;
  correct_answers: number;
  total_questions: number;
  accuracy: number;
  played_at: string;
}

export interface CrudResult {
  ok: boolean;
  message?: string;
}

export interface AdminGameSummary {
  userId: string;
  score: number;
  correctAnswers: number;
  totalQuestions: number;
}

@Injectable({ providedIn: 'root' })
export class PlayerDataService {
  private readonly supabase = inject(SupabaseService).client;

  private readonly categoriesSignal = signal<QuizCategory[]>([]);
  private readonly questionsSignal = signal<QuizQuestion[]>([]);
  private readonly loadingSignal = signal(false);

  readonly categories = this.categoriesSignal.asReadonly();
  readonly questions = this.questionsSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();

  // ===== Load & Sync from Supabase =====
  async refreshCatalog(): Promise<void> {
    this.loadingSignal.set(true);
    try {
      const [catRes, qRes] = await Promise.all([
        this.supabase
          .from('categories')
          .select('id, name, tagline, icon, accent, difficulty, xp_reward, created_at')
          .order('created_at', { ascending: true }),
        this.supabase
          .from('questions')
          .select('id, category_id, prompt, options, correct_index, explanation, created_at')
          .order('created_at', { ascending: false }),
      ]);

      const mappedQuestions: QuizQuestion[] = qRes.data
        ? (qRes.data as QuestionRow[]).map((row) => ({
            id: row.id,
            categoryId: row.category_id,
            prompt: row.prompt,
            options: row.options,
            correctIndex: row.correct_index,
            explanation: row.explanation,
          }))
        : [];

      const mappedCategories: QuizCategory[] = catRes.data
        ? (catRes.data as CategoryRow[]).map((row) => ({
            id: row.id,
            name: row.name,
            tagline: row.tagline,
            icon: row.icon,
            accent: row.accent,
            difficulty: row.difficulty,
            xpReward: row.xp_reward,
            questionCount: mappedQuestions.filter((q) => q.categoryId === row.id).length,
          }))
        : [];

      if (!qRes.error) {
        this.questionsSignal.set(mappedQuestions);
      }
      if (!catRes.error) {
        this.categoriesSignal.set(mappedCategories);
      }
    } finally {
      this.loadingSignal.set(false);
    }
  }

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

  getQuestionsByCategory(categoryId: string): QuizQuestion[] {
    return this.questionsSignal().filter((question) => question.categoryId === categoryId);
  }

  // ===== Category CRUD =====
  async addCategory(input: Omit<QuizCategory, 'id' | 'questionCount'>): Promise<CrudResult> {
    const baseId =
      input.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'category';
    const existingIds = new Set(this.categoriesSignal().map((c) => c.id));
    let uniqueId = baseId;
    let counter = 2;
    while (existingIds.has(uniqueId)) {
      uniqueId = `${baseId}-${counter++}`;
    }

    const { error } = await this.supabase.from('categories').insert({
      id: uniqueId,
      name: input.name,
      tagline: input.tagline,
      icon: input.icon,
      accent: input.accent,
      difficulty: input.difficulty,
      xp_reward: input.xpReward,
    });

    if (error) {
      return { ok: false, message: error.message };
    }

    await this.refreshCatalog();
    return { ok: true };
  }

  async updateCategory(
    id: string,
    patch: Omit<QuizCategory, 'id' | 'questionCount'>,
  ): Promise<CrudResult> {
    const { error } = await this.supabase
      .from('categories')
      .update({
        name: patch.name,
        tagline: patch.tagline,
        icon: patch.icon,
        accent: patch.accent,
        difficulty: patch.difficulty,
        xp_reward: patch.xpReward,
      })
      .eq('id', id);

    if (error) {
      return { ok: false, message: error.message };
    }

    await this.refreshCatalog();
    return { ok: true };
  }

  async deleteCategory(id: string): Promise<CrudResult> {
    const { error } = await this.supabase.from('categories').delete().eq('id', id);
    if (error) {
      return { ok: false, message: error.message };
    }

    await this.refreshCatalog();
    return { ok: true };
  }

  // ===== Question CRUD =====
  async addQuestion(input: Omit<QuizQuestion, 'id'>): Promise<CrudResult> {
    const { error } = await this.supabase.from('questions').insert({
      id: `q-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      category_id: input.categoryId,
      prompt: input.prompt,
      options: input.options,
      correct_index: input.correctIndex,
      explanation: input.explanation,
    });

    if (error) {
      return { ok: false, message: error.message };
    }

    await this.refreshCatalog();
    return { ok: true };
  }

  async updateQuestion(id: string, patch: Omit<QuizQuestion, 'id'>): Promise<CrudResult> {
    const { error } = await this.supabase
      .from('questions')
      .update({
        category_id: patch.categoryId,
        prompt: patch.prompt,
        options: patch.options,
        correct_index: patch.correctIndex,
        explanation: patch.explanation,
      })
      .eq('id', id);

    if (error) {
      return { ok: false, message: error.message };
    }

    await this.refreshCatalog();
    return { ok: true };
  }

  async deleteQuestion(id: string): Promise<CrudResult> {
    const { error } = await this.supabase.from('questions').delete().eq('id', id);
    if (error) {
      return { ok: false, message: error.message };
    }

    await this.refreshCatalog();
    return { ok: true };
  }

  // ===== Player Match History =====
  async fetchRecentGames(userId: string): Promise<RecentGame[]> {
    const { data, error } = await this.supabase
      .from('game_history')
      .select(
        'id, user_id, category_id, category_name, category_icon, accent, score, correct_answers, total_questions, accuracy, played_at',
      )
      .eq('user_id', userId)
      .order('played_at', { ascending: false })
      .limit(20);

    if (error || !data) {
      return [];
    }

    return (data as GameHistoryRow[]).map((row) => ({
      id: row.id,
      categoryId: row.category_id ?? '',
      categoryName: row.category_name,
      categoryIcon: row.category_icon,
      accent: row.accent,
      score: row.score,
      correctAnswers: row.correct_answers,
      totalQuestions: row.total_questions,
      accuracy: row.accuracy,
      playedAt: this.formatPlayedAt(row.played_at),
    }));
  }

  async fetchAllGameSummaries(): Promise<AdminGameSummary[]> {
    const { data, error } = await this.supabase
      .from('game_history')
      .select('user_id, score, correct_answers, total_questions');

    if (error || !data) {
      return [];
    }

    return (
      data as {
        user_id: string;
        score: number;
        correct_answers: number;
        total_questions: number;
      }[]
    ).map((row) => ({
      userId: row.user_id,
      score: row.score,
      correctAnswers: row.correct_answers,
      totalQuestions: row.total_questions,
    }));
  }

  async recordGameResult(
    userId: string,
    game: Omit<RecentGame, 'id' | 'playedAt'>,
  ): Promise<CrudResult> {
    const { error } = await this.supabase.from('game_history').insert({
      user_id: userId,
      category_id: game.categoryId || null,
      category_name: game.categoryName,
      category_icon: game.categoryIcon,
      accent: game.accent,
      score: game.score,
      correct_answers: game.correctAnswers,
      total_questions: game.totalQuestions,
      accuracy: game.accuracy,
    });

    if (error) {
      return { ok: false, message: error.message };
    }
    return { ok: true };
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

  private formatPlayedAt(isoString: string): string {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return '-';

    const now = new Date();
    const isToday =
      date.getFullYear() === now.getFullYear() &&
      date.getMonth() === now.getMonth() &&
      date.getDate() === now.getDate();

    const time = date.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });

    if (isToday) {
      return `Hari ini, ${time}`;
    }

    const dateLabel = date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    return `${dateLabel}, ${time}`;
  }
}
