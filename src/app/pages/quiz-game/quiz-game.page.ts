import { Component, HostListener, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { QuizCategory, QuizQuestion } from '../../models/quiz.model';
import { AuthService } from '../../services/auth.service';
import { PlayerDataService } from '../../services/player-data.service';

const QUESTION_DURATION_SECONDS = 15;
const QUESTIONS_PER_ROUND = 10;
const POINTS_PER_CORRECT = 100;
const RING_CIRCUMFERENCE = 2 * Math.PI * 28; // r = 28 -> ~175.93
const OPTION_KEYS = ['A', 'B', 'C', 'D'] as const;

function shuffleQuestions(list: QuizQuestion[]): QuizQuestion[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

@Component({
  selector: 'app-quiz-game-page',
  templateUrl: './quiz-game.page.html',
})
export class QuizGamePageComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly playerData = inject(PlayerDataService);

  private timerId: ReturnType<typeof setInterval> | null = null;
  private scorePopTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private hasRecordedResult = false;

  readonly optionKeys = OPTION_KEYS;
  readonly maxTime = QUESTION_DURATION_SECONDS;

  readonly category = signal<QuizCategory | null>(null);
  readonly questions = signal<QuizQuestion[]>([]);
  readonly currentIndex = signal(0);
  readonly currentScore = signal(0);
  readonly correctCount = signal(0);
  readonly streak = signal(0);
  readonly bestStreak = signal(0);

  readonly timeLeft = signal(QUESTION_DURATION_SECONDS);
  readonly selectedOptionIndex = signal<number | null>(null);
  readonly timedOut = signal(false);
  readonly gameFinished = signal(false);
  readonly lastEarnedXp = signal<number | null>(null);

  readonly currentQuestion = computed(() => this.questions()[this.currentIndex()] ?? null);
  readonly totalQuestions = computed(() => this.questions().length);
  readonly hasAnswered = computed(() => this.selectedOptionIndex() !== null || this.timedOut());
  readonly isLastQuestion = computed(() => this.currentIndex() >= this.totalQuestions() - 1);

  readonly isCorrectSelection = computed(() => {
    const q = this.currentQuestion();
    const chosen = this.selectedOptionIndex();
    if (!q || chosen === null) return false;
    return chosen === q.correctIndex;
  });

  readonly progressPercent = computed(() => {
    const total = this.totalQuestions();
    if (total === 0) return 0;
    const completed = this.hasAnswered() ? this.currentIndex() + 1 : this.currentIndex();
    return Math.round((completed / total) * 100);
  });

  readonly timerState = computed<'safe' | 'warn' | 'danger'>(() => {
    const t = this.timeLeft();
    if (t <= 4) return 'danger';
    if (t <= 8) return 'warn';
    return 'safe';
  });

  readonly timerDashOffset = computed(() => {
    const ratio = Math.max(0, Math.min(1, this.timeLeft() / this.maxTime));
    return RING_CIRCUMFERENCE * (1 - ratio);
  });

  readonly timerCircumference = RING_CIRCUMFERENCE;

  readonly accuracyPercent = computed(() => {
    const total = this.totalQuestions();
    if (total === 0) return 0;
    return Math.round((this.correctCount() / total) * 100);
  });

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const catId = params.get('categoryId') ?? 'science';
      void this.startRound(catId);
    });
  }

  ngOnDestroy(): void {
    this.clearTimer();
    if (this.scorePopTimeoutId) {
      clearTimeout(this.scorePopTimeoutId);
      this.scorePopTimeoutId = null;
    }
  }

  @HostListener('window:keydown', ['$event'])
  handleKeydown(event: KeyboardEvent): void {
    if (this.gameFinished()) return;

    const key = event.key.toLowerCase();
    if (!this.hasAnswered()) {
      const map: Record<string, number> = {
        '1': 0,
        '2': 1,
        '3': 2,
        '4': 3,
        a: 0,
        b: 1,
        c: 2,
        d: 3,
      };
      if (key in map) {
        this.selectAnswer(map[key]);
      }
      return;
    }

    if (key === 'enter' || key === ' ') {
      event.preventDefault();
      this.nextQuestion();
    }
  }

  async startRound(categoryId?: string): Promise<void> {
    this.clearTimer();

    if (this.playerData.getCategories().length === 0) {
      await this.playerData.refreshCatalog();
    }

    const categories = this.playerData.getCategories();
    if (categories.length === 0) {
      return;
    }

    const targetId = categoryId ?? this.category()?.id ?? categories[0].id;
    const foundCategory = this.playerData.getCategoryById(targetId) ?? categories[0];
    const bank = this.playerData.getQuestionsByCategory(foundCategory.id);
    const randomized = shuffleQuestions(bank).slice(0, QUESTIONS_PER_ROUND);

    this.category.set(foundCategory);
    this.questions.set(randomized);
    this.currentIndex.set(0);
    this.currentScore.set(0);
    this.correctCount.set(0);
    this.streak.set(0);
    this.bestStreak.set(0);
    this.selectedOptionIndex.set(null);
    this.timedOut.set(false);
    this.gameFinished.set(false);
    this.lastEarnedXp.set(null);
    this.hasRecordedResult = false;

    this.startTimer();
  }

  selectAnswer(optionIndex: number): void {
    if (this.hasAnswered() || this.gameFinished()) return;
    const question = this.currentQuestion();
    if (!question) return;

    this.clearTimer();
    this.selectedOptionIndex.set(optionIndex);

    if (optionIndex === question.correctIndex) {
      const newStreak = this.streak() + 1;
      const earned = POINTS_PER_CORRECT;

      this.streak.set(newStreak);
      this.bestStreak.set(Math.max(this.bestStreak(), newStreak));
      this.correctCount.update((count) => count + 1);
      this.currentScore.update((score) => score + earned);
      this.showScorePop(earned);
    } else {
      this.streak.set(0);
    }
  }

  nextQuestion(): void {
    if (!this.hasAnswered() || this.gameFinished()) return;

    if (this.isLastQuestion()) {
      this.finishRound();
      return;
    }

    this.currentIndex.update((index) => index + 1);
    this.selectedOptionIndex.set(null);
    this.timedOut.set(false);
    this.startTimer();
  }

  getOptionState(index: number): 'idle' | 'correct' | 'wrong' | 'dimmed' {
    if (!this.hasAnswered()) return 'idle';
    const question = this.currentQuestion();
    if (!question) return 'idle';

    if (index === question.correctIndex) return 'correct';
    if (this.selectedOptionIndex() === index) return 'wrong';
    return 'dimmed';
  }

  backToDashboard(): void {
    this.clearTimer();
    this.router.navigate(['/player']);
  }

  formatNumber(value: number): string {
    return value.toLocaleString('id-ID');
  }

  private async finishRound(): Promise<void> {
    this.clearTimer();
    this.gameFinished.set(true);

    if (this.hasRecordedResult) return;
    this.hasRecordedResult = true;

    const user = this.auth.currentUser();
    const cat = this.category();
    if (!user || !cat) return;

    await this.playerData.recordGameResult(user.id, {
      categoryId: cat.id,
      categoryName: cat.name,
      categoryIcon: cat.icon,
      accent: cat.accent,
      score: this.currentScore(),
      correctAnswers: this.correctCount(),
      totalQuestions: this.totalQuestions(),
      accuracy: this.accuracyPercent(),
    });
  }

  private startTimer(): void {
    this.clearTimer();
    this.timeLeft.set(QUESTION_DURATION_SECONDS);

    this.timerId = setInterval(() => {
      const next = this.timeLeft() - 1;
      if (next <= 0) {
        this.timeLeft.set(0);
        this.timedOut.set(true);
        this.streak.set(0);
        this.clearTimer();
        return;
      }
      this.timeLeft.set(next);
    }, 1000);
  }

  private clearTimer(): void {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private showScorePop(xp: number): void {
    if (this.scorePopTimeoutId) {
      clearTimeout(this.scorePopTimeoutId);
    }
    this.lastEarnedXp.set(xp);
    this.scorePopTimeoutId = setTimeout(() => {
      this.lastEarnedXp.set(null);
    }, 950);
  }
}
