import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { AdminDashboardPageComponent } from './pages/admin-dashboard/admin-dashboard.page';
import { AuthPageComponent } from './pages/auth/auth.page';
import { PlayerDashboardPageComponent } from './pages/player-dashboard/player-dashboard.page';
import { QuizGamePageComponent } from './pages/quiz-game/quiz-game.page';
import { AuthService } from './services/auth.service';
import { PlayerDataService } from './services/player-data.service';

describe('Quiztion App', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [
        App,
        AuthPageComponent,
        PlayerDashboardPageComponent,
        QuizGamePageComponent,
        AdminDashboardPageComponent,
      ],
      providers: [provideRouter(routes)],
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
    const form = fixture.componentInstance.registerForm;

    form.setValue({
      username: 'NeonKid',
      email: 'neon@quiztion.id',
      password: 'password123',
      confirmPassword: 'different123',
    });

    expect(form.hasError('passwordMismatch')).toBe(true);
  });

  it('should render player dashboard with stats, categories, and recent games for demo player', async () => {
    const auth = TestBed.inject(AuthService);
    const loginResult = auth.login('player@quiztion.id', 'password123');
    expect(loginResult.ok).toBe(true);

    const fixture = TestBed.createComponent(PlayerDashboardPageComponent);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.textContent).toContain('Selamat Datang, NovaPlayer');
    expect(compiled.querySelector('[data-stat="total-score"]')?.textContent).toContain('3.900');
    expect(compiled.querySelector('[data-stat="total-games"]')?.textContent).toContain('5');
    expect(compiled.querySelector('[data-stat="accuracy"]')?.textContent).toContain('78%');
    expect(compiled.querySelector('[data-stat="best-score"]')?.textContent).toContain('1.000');
    expect(compiled.querySelectorAll('.category-card').length).toBe(6);
    expect(compiled.querySelectorAll('.recent-item').length).toBe(5);
  });

  it('should filter quiz categories by difficulty on player dashboard', async () => {
    const fixture = TestBed.createComponent(PlayerDashboardPageComponent);
    await fixture.whenStable();

    fixture.componentInstance.setFilter('Mudah');
    fixture.detectChanges();
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelectorAll('.category-card').length).toBe(2);
  });

  it('should render all 6 in-game quiz components with 10 randomized questions', async () => {
    const fixture = TestBed.createComponent(QuizGamePageComponent);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('[data-hud="question-number"]')?.textContent).toContain('SOAL 1 / 10');
    expect(compiled.querySelector('[data-hud="countdown-timer"]')?.textContent).toContain('15');
    expect(compiled.querySelector('[data-hud="progress-bar"]')).toBeTruthy();
    expect(compiled.querySelector('[data-hud="question-text"]')?.textContent?.trim().length).toBeGreaterThan(0);
    expect(compiled.querySelectorAll('.answer-btn').length).toBe(4);
    expect(compiled.querySelector('[data-hud="current-score"]')?.textContent).toContain('0 Poin');
  });

  it('should enforce +100 per correct answer, 0 for wrong, lock answer, and max 1.000 score', async () => {
    const auth = TestBed.inject(AuthService);
    const playerData = TestBed.inject(PlayerDataService);
    auth.login('player@quiztion.id', 'password123');

    const fixture = TestBed.createComponent(QuizGamePageComponent);
    const component = fixture.componentInstance;
    await fixture.whenStable();

    const total = component.totalQuestions();
    expect(total).toBe(10);

    // Answer all 10 correctly and verify lock prevents changing answer
    for (let i = 0; i < total; i++) {
      const q = component.currentQuestion()!;
      const wrongIndex = (q.correctIndex + 1) % 4;
      component.selectAnswer(q.correctIndex);
      // Attempting to change answer after submit must do nothing
      component.selectAnswer(wrongIndex);
      expect(component.selectedOptionIndex()).toBe(q.correctIndex);
      fixture.detectChanges();
      expect(component.currentScore()).toBe((i + 1) * 100);
      component.nextQuestion();
      fixture.detectChanges();
    }

    expect(component.gameFinished()).toBe(true);
    expect(component.currentScore()).toBe(1000);
    expect(component.correctCount()).toBe(10);
    expect(component.accuracyPercent()).toBe(100);

    const updatedGames = playerData.getRecentGames('demo-player-1');
    expect(updatedGames.length).toBe(6);
    expect(updatedGames[0].score).toBe(1000);

    // Start new round and answer wrong -> must give 0 points
    component.startRound('science');
    const q1 = component.currentQuestion()!;
    component.selectAnswer((q1.correctIndex + 1) % 4);
    expect(component.currentScore()).toBe(0);
  });

  it('should open logout confirmation dialog and only log out when confirmed', async () => {
    const auth = TestBed.inject(AuthService);
    auth.login('player@quiztion.id', 'password123');

    const fixture = TestBed.createComponent(PlayerDashboardPageComponent);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;

    // Click Logout button -> opens dialog, user stays logged in
    (compiled.querySelector('.nav-logout-btn') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(compiled.querySelector('[role="dialog"]')).toBeTruthy();
    expect(auth.isLoggedIn()).toBe(true);

    // Click Cancel -> closes dialog, user stays logged in
    (compiled.querySelector('[data-dialog="cancel-logout"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(compiled.querySelector('[role="dialog"]')).toBeNull();
    expect(auth.isLoggedIn()).toBe(true);

    // Open again and Confirm -> logs user out
    (compiled.querySelector('.nav-logout-btn') as HTMLButtonElement).click();
    fixture.detectChanges();
    (compiled.querySelector('[data-dialog="confirm-logout"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(auth.isLoggedIn()).toBe(false);
  });

  it('should render admin dashboard with stats, question CRUD, and category CRUD', async () => {
    const auth = TestBed.inject(AuthService);
    auth.login('admin@quiztion.id', 'admin123');

    const fixture = TestBed.createComponent(AdminDashboardPageComponent);
    const component = fixture.componentInstance;
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('[data-stat="total-users"]')?.textContent).toContain('2');
    expect(compiled.querySelector('[data-stat="total-questions"]')?.textContent).toContain('60');
    expect(compiled.querySelector('[data-stat="total-categories"]')?.textContent).toContain('6');
    expect(compiled.querySelector('[data-stat="total-games"]')?.textContent).toContain('5');

    // Add a question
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
    component.saveQuestion();
    fixture.detectChanges();
    expect(component.totalQuestions()).toBe(61);

    // Switch to Category Management and add a category
    component.setTab('categories');
    component.openAddCategory();
    component.categoryForm.setValue({
      name: 'Anime & Manga',
      tagline: 'Tebak karakter dan cerita anime populer',
      icon: '🎬',
      difficulty: 'Mudah',
      accent: 'pink',
      xpReward: 140,
    });
    component.saveCategory();
    fixture.detectChanges();
    expect(component.totalCategories()).toBe(7);
  });

  it('should list all accounts (player and admin) and allow deleting a player account', async () => {
    const auth = TestBed.inject(AuthService);
    const created = auth.register('BintangQuiz', 'bintang@quiztion.id', 'secret123');
    expect(created.ok).toBe(true);
    auth.login('admin@quiztion.id', 'admin123');

    const fixture = TestBed.createComponent(AdminDashboardPageComponent);
    const component = fixture.componentInstance;
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(component.totalUsers()).toBe(3);
    expect(component.totalAccounts()).toBe(3);

    // Open Accounts tab -> shows admin + 2 players
    (compiled.querySelector('[data-nav="accounts"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(compiled.querySelectorAll('.player-mgmt-row').length).toBe(3);
    expect(compiled.textContent).toContain('CyberAdmin');
    expect(compiled.textContent).toContain('BintangQuiz');
    expect(compiled.textContent).toContain('NovaPlayer');

    // Filter to Admin only
    component.setAccountRoleFilter('admin');
    fixture.detectChanges();
    expect(compiled.querySelectorAll('.player-mgmt-row').length).toBe(1);
    expect(compiled.querySelector('[data-delete-account]')).toBeNull();

    // Reset filter and delete BintangQuiz
    component.setAccountRoleFilter('all');
    fixture.detectChanges();
    const delBtn = compiled.querySelector(
      `[data-delete-account="${created.user!.id}"]`,
    ) as HTMLButtonElement;
    delBtn.click();
    fixture.detectChanges();
    (compiled.querySelector('[data-dialog="confirm-delete"]') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(component.totalAccounts()).toBe(2);
    expect(component.totalUsers()).toBe(2);
    expect(auth.getAllAccounts().some((acc) => acc.id === created.user!.id)).toBe(false);
  });
});
