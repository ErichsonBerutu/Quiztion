import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { QUIZ_QUESTIONS } from './data/quiz-questions.data';
import { QuizCategory, QuizQuestion, RecentGame } from './models/quiz.model';
import { QuiztionUser } from './models/user.model';
import { AdminDashboardPageComponent } from './pages/admin-dashboard/admin-dashboard.page';
import { AuthPageComponent } from './pages/auth/auth.page';
import { PlayerDashboardPageComponent } from './pages/player-dashboard/player-dashboard.page';
import { QuizGamePageComponent } from './pages/quiz-game/quiz-game.page';
import { AuthService } from './services/auth.service';
import { AdminGameSummary, CrudResult, PlayerDataService } from './services/player-data.service';

const MOCK_CATEGORIES: QuizCategory[] = [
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
];

const MOCK_GAMES: RecentGame[] = [
  {
    id: 'g-1',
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
    id: 'g-2',
    categoryId: 'science',
    categoryName: 'Sains & Space',
    categoryIcon: '🚀',
    accent: 'cyan',
    score: 1000,
    correctAnswers: 10,
    totalQuestions: 10,
    accuracy: 100,
    playedAt: 'Hari ini, 09:15',
  },
];

function createMockAuthService() {
  const userSignal = signal<QuiztionUser | null>(null);
  const accounts = signal<QuiztionUser[]>([
    {
      id: 'admin-1',
      username: 'CyberAdmin',
      email: 'admin@quiztion.id',
      role: 'admin',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'player-1',
      username: 'NovaPlayer',
      email: 'player@quiztion.id',
      role: 'player',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'player-2',
      username: 'BintangQuiz',
      email: 'bintang@quiztion.id',
      role: 'player',
      createdAt: new Date().toISOString(),
    },
  ]);

  return {
    currentUser: userSignal.asReadonly(),
    isLoggedIn: () => userSignal() !== null,
    ensureInitialized: async () => undefined,
    login: async (email: string) => {
      const found = accounts().find((a) => a.email === email.trim().toLowerCase());
      if (!found) return { ok: false, message: 'Email atau password tidak cocok.' };
      userSignal.set(found);
      return { ok: true, message: 'OK', user: found };
    },
    register: async (username: string, email: string) => {
      const created: QuiztionUser = {
        id: 'player-new',
        username,
        email,
        role: 'player',
        createdAt: new Date().toISOString(),
      };
      accounts.update((list) => [...list, created]);
      userSignal.set(created);
      return { ok: true, message: 'OK', user: created };
    },
    logout: async () => {
      userSignal.set(null);
    },
    fetchAllAccounts: async () => accounts(),
    deletePlayer: async (userId: string) => {
      accounts.update((list) => list.filter((a) => !(a.id === userId && a.role === 'player')));
      return { ok: true };
    },
    _setUser: (user: QuiztionUser | null) => userSignal.set(user),
  };
}

function createMockPlayerDataService() {
  const categories = signal<QuizCategory[]>(MOCK_CATEGORIES.map((c) => ({ ...c })));
  const questions = signal<QuizQuestion[]>(
    QUIZ_QUESTIONS.map((q) => ({
      ...q,
      options: [...q.options] as [string, string, string, string],
    })),
  );
  const games = signal<RecentGame[]>(MOCK_GAMES.map((g) => ({ ...g })));

  return {
    categories: categories.asReadonly(),
    questions: questions.asReadonly(),
    loading: signal(false).asReadonly(),
    refreshCatalog: async () => undefined,
    getCategories: () =>
      categories().map((cat) => ({
        ...cat,
        questionCount: questions().filter((q) => q.categoryId === cat.id).length,
      })),
    getCategoryById: (id: string) => categories().find((cat) => cat.id === id),
    getQuestionsByCategory: (id: string) => questions().filter((q) => q.categoryId === id),
    addCategory: async (input: Omit<QuizCategory, 'id' | 'questionCount'>): Promise<CrudResult> => {
      categories.update((list) => [
        ...list,
        { ...input, id: `cat-${Date.now()}`, questionCount: 0 },
      ]);
      return { ok: true };
    },
    updateCategory: async (): Promise<CrudResult> => ({ ok: true }),
    deleteCategory: async (id: string): Promise<CrudResult> => {
      categories.update((list) => list.filter((c) => c.id !== id));
      questions.update((list) => list.filter((q) => q.categoryId !== id));
      return { ok: true };
    },
    addQuestion: async (input: Omit<QuizQuestion, 'id'>): Promise<CrudResult> => {
      questions.update((list) => [{ ...input, id: `q-${Date.now()}` }, ...list]);
      return { ok: true };
    },
    updateQuestion: async (): Promise<CrudResult> => ({ ok: true }),
    deleteQuestion: async (id: string): Promise<CrudResult> => {
      questions.update((list) => list.filter((q) => q.id !== id));
      return { ok: true };
    },
    fetchRecentGames: async () => games(),
    fetchAllGameSummaries: async (): Promise<AdminGameSummary[]> =>
      games().map((g) => ({
        userId: 'player-1',
        score: g.score,
        correctAnswers: g.correctAnswers,
        totalQuestions: g.totalQuestions,
      })),
    recordGameResult: async (
      _userId: string,
      game: Omit<RecentGame, 'id' | 'playedAt'>,
    ): Promise<CrudResult> => {
      games.update((list) => [
        { ...game, id: `g-${Date.now()}`, playedAt: 'Hari ini, 12:00' },
        ...list,
      ]);
      return { ok: true };
    },
    computeStats: (list: RecentGame[]) => {
      if (list.length === 0) {
        return {
          totalScore: 0,
          totalGames: 0,
          accuracy: 0,
          bestScore: 0,
          level: 1,
          rankTitle: 'Rookie',
        };
      }
      const totalScore = list.reduce((s, g) => s + g.score, 0);
      const totalCorrect = list.reduce((s, g) => s + g.correctAnswers, 0);
      const totalQ = list.reduce((s, g) => s + g.totalQuestions, 0);
      return {
        totalScore,
        totalGames: list.length,
        accuracy: Math.round((totalCorrect / totalQ) * 100),
        bestScore: Math.max(...list.map((g) => g.score)),
        level: Math.max(1, Math.floor(totalScore / 500) + 1),
        rankTitle: 'Challenger',
      };
    },
  };
}

describe('Quiztion App (Supabase-backed)', () => {
  let mockAuth: ReturnType<typeof createMockAuthService>;
  let mockPlayerData: ReturnType<typeof createMockPlayerDataService>;

  beforeEach(async () => {
    mockAuth = createMockAuthService();
    mockPlayerData = createMockPlayerDataService();

    await TestBed.configureTestingModule({
      imports: [
        App,
        AuthPageComponent,
        PlayerDashboardPageComponent,
        QuizGamePageComponent,
        AdminDashboardPageComponent,
      ],
      providers: [
        provideRouter(routes),
        { provide: AuthService, useValue: mockAuth },
        { provide: PlayerDataService, useValue: mockPlayerData },
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render Quiztion brand and login inputs by default', async () => {
    const fixture = TestBed.createComponent(AuthPageComponent);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.textContent).toContain('QUIZTION');
    expect(compiled.querySelector('#login-email')).toBeTruthy();
    expect(compiled.querySelector('#login-password')).toBeTruthy();
  });

  it('should show register form with username, email, password, and confirm password', async () => {
    const fixture = TestBed.createComponent(AuthPageComponent);
    await fixture.whenStable();
    fixture.componentInstance.switchMode('register');
    fixture.detectChanges();
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('#reg-username')).toBeTruthy();
    expect(compiled.querySelector('#reg-email')).toBeTruthy();
    expect(compiled.querySelector('#reg-password')).toBeTruthy();
    expect(compiled.querySelector('#reg-confirm-password')).toBeTruthy();
  });

  it('should flag mismatched confirm password in register form', () => {
    const fixture = TestBed.createComponent(AuthPageComponent);
    fixture.componentInstance.registerForm.setValue({
      username: 'NeonKid',
      email: 'neon@quiztion.id',
      password: 'password123',
      confirmPassword: 'different123',
    });

    expect(fixture.componentInstance.registerForm.hasError('passwordMismatch')).toBe(true);
  });

  it('should render player dashboard with stats, categories, and recent games', async () => {
    await mockAuth.login('player@quiztion.id');

    const fixture = TestBed.createComponent(PlayerDashboardPageComponent);
    fixture.detectChanges();
    await fixture.componentInstance.loadDashboardData();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.textContent).toContain('Selamat Datang, NovaPlayer');
    expect(compiled.querySelector('[data-stat="total-score"]')?.textContent).toContain('1.900');
    expect(compiled.querySelector('[data-stat="total-games"]')?.textContent).toContain('2');
    expect(compiled.querySelector('[data-stat="accuracy"]')?.textContent).toContain('95%');
    expect(compiled.querySelector('[data-stat="best-score"]')?.textContent).toContain('1.000');
    expect(compiled.querySelectorAll('.category-card').length).toBe(3);
    expect(compiled.querySelectorAll('.recent-item').length).toBe(2);
    expect(compiled.querySelector('.dash-nav')).toBeTruthy();
  });

  it('should filter quiz categories by difficulty on player dashboard', async () => {
    const fixture = TestBed.createComponent(PlayerDashboardPageComponent);
    fixture.detectChanges();
    await fixture.componentInstance.loadDashboardData();
    fixture.componentInstance.setFilter('Mudah');
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelectorAll('.category-card').length).toBe(2);
  });

  it('should render all 6 in-game quiz components with 10 randomized questions', async () => {
    const fixture = TestBed.createComponent(QuizGamePageComponent);
    await fixture.componentInstance.startRound('science');
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('[data-hud="question-number"]')?.textContent).toContain('SOAL 1 / 10');
    expect(compiled.querySelector('[data-hud="countdown-timer"]')?.textContent).toContain('15');
    expect(compiled.querySelector('[data-hud="progress-bar"]')).toBeTruthy();
    expect(compiled.querySelector('[data-hud="question-text"]')?.textContent?.trim().length).toBeGreaterThan(0);
    expect(compiled.querySelectorAll('.answer-btn').length).toBe(4);
    expect(compiled.querySelector('[data-hud="current-score"]')?.textContent).toContain('0 Poin');
  });

  it('should enforce +100 per correct answer, 0 for wrong, lock answer, and max 1.000 score', async () => {
    await mockAuth.login('player@quiztion.id');

    const fixture = TestBed.createComponent(QuizGamePageComponent);
    const component = fixture.componentInstance;
    await component.startRound('science');
    fixture.detectChanges();

    const total = component.totalQuestions();
    expect(total).toBe(10);

    for (let i = 0; i < total; i++) {
      const q = component.currentQuestion()!;
      const wrongIndex = (q.correctIndex + 1) % 4;
      component.selectAnswer(q.correctIndex);
      component.selectAnswer(wrongIndex);
      expect(component.selectedOptionIndex()).toBe(q.correctIndex);
      fixture.detectChanges();
      expect(component.currentScore()).toBe((i + 1) * 100);
      component.nextQuestion();
      fixture.detectChanges();
    }

    expect(component.gameFinished()).toBe(true);
    expect(component.currentScore()).toBe(1000);
    expect(component.accuracyPercent()).toBe(100);

    await component.startRound('science');
    const q1 = component.currentQuestion()!;
    component.selectAnswer((q1.correctIndex + 1) % 4);
    expect(component.currentScore()).toBe(0);
  });

  it('should open logout confirmation dialog and only log out when confirmed', async () => {
    await mockAuth.login('player@quiztion.id');

    const fixture = TestBed.createComponent(PlayerDashboardPageComponent);
    fixture.detectChanges();
    await fixture.componentInstance.loadDashboardData();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;

    (compiled.querySelector('.nav-logout-btn') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(compiled.querySelector('[role="dialog"]')).toBeTruthy();
    expect(mockAuth.isLoggedIn()).toBe(true);

    (compiled.querySelector('[data-dialog="cancel-logout"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(compiled.querySelector('[role="dialog"]')).toBeNull();
    expect(mockAuth.isLoggedIn()).toBe(true);

    (compiled.querySelector('.nav-logout-btn') as HTMLButtonElement).click();
    fixture.detectChanges();
    (compiled.querySelector('[data-dialog="confirm-logout"]') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(mockAuth.isLoggedIn()).toBe(false);
  });

  it('should render admin dashboard with stats, question CRUD, and category CRUD', async () => {
    await mockAuth.login('admin@quiztion.id');

    const fixture = TestBed.createComponent(AdminDashboardPageComponent);
    const component = fixture.componentInstance;
    await component.loadAdminData();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('[data-stat="total-users"]')?.textContent).toContain('3');
    expect(compiled.querySelector('[data-stat="total-questions"]')?.textContent).toContain('60');
    expect(compiled.querySelector('[data-stat="total-categories"]')?.textContent).toContain('3');
    expect(compiled.querySelector('[data-stat="total-games"]')?.textContent).toContain('2');

    component.openAddQuestion();
    component.questionForm.setValue({
      categoryId: 'science',
      prompt: 'Apa simbol kimia untuk air?',
      optionA: 'H2O',
      optionB: 'CO2',
      optionC: 'O2',
      optionD: 'NaCl',
      correctIndex: 0,
      explanation: 'Molekul air terdiri dari dua atom hidrogen dan satu atom oksigen.',
    });
    await component.saveQuestion();
    fixture.detectChanges();
    expect(component.totalQuestions()).toBe(61);

    component.setTab('categories');
    component.openAddCategory();
    component.categoryForm.setValue({
      name: 'Anime & Manga',
      tagline: 'Tebak karakter dan cerita anime populer',
      icon: '🎬',
      difficulty: 'Mudah',
      accent: 'pink',
      xpReward: 1000,
    });
    await component.saveCategory();
    fixture.detectChanges();
    expect(component.totalCategories()).toBe(4);
  });

  it('should list all accounts (player and admin) and allow deleting a player account', async () => {
    await mockAuth.login('admin@quiztion.id');

    const fixture = TestBed.createComponent(AdminDashboardPageComponent);
    const component = fixture.componentInstance;
    await component.loadAdminData();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;

    (compiled.querySelector('[data-nav="accounts"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(compiled.querySelectorAll('.player-mgmt-row').length).toBe(3);

    component.setAccountRoleFilter('admin');
    fixture.detectChanges();
    expect(compiled.querySelectorAll('.player-mgmt-row').length).toBe(1);
    expect(compiled.querySelector('[data-delete-account]')).toBeNull();

    component.setAccountRoleFilter('all');
    fixture.detectChanges();
    (compiled.querySelector('[data-delete-account="player-2"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    (compiled.querySelector('[data-dialog="confirm-delete"]') as HTMLButtonElement).click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.totalAccounts()).toBe(2);
    expect(component.totalUsers()).toBe(2);
  });
});
