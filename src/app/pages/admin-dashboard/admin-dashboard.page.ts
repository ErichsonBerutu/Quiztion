import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { LogoutConfirmDialogComponent } from '../../components/logout-confirm-dialog/logout-confirm-dialog.component';
import { DifficultyLevel, NeonAccent, QuizCategory, QuizQuestion } from '../../models/quiz.model';
import { QuiztionUser } from '../../models/user.model';
import { AuthService } from '../../services/auth.service';
import { PlayerDataService } from '../../services/player-data.service';

type AdminTab = 'questions' | 'categories' | 'accounts';

interface DeleteTarget {
  type: 'question' | 'category' | 'account';
  id: string;
  label: string;
  extraNote?: string;
}

interface AdminAccountRow extends QuiztionUser {
  totalGames: number;
  totalScore: number;
  accuracy: number;
}

@Component({
  selector: 'app-admin-dashboard-page',
  imports: [ReactiveFormsModule, LogoutConfirmDialogComponent],
  templateUrl: './admin-dashboard.page.html',
})
export class AdminDashboardPageComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly playerData = inject(PlayerDataService);
  private readonly router = inject(Router);
  private readonly clockNow = signal(Date.now());
  private readonly clockTimerId = setInterval(() => {
    this.clockNow.set(Date.now());
  }, 30_000);

  readonly user = this.auth.currentUser;
  readonly optionKeys = ['A', 'B', 'C', 'D'] as const;
  readonly emojiOptions = ['🚀', '💻', '🎮', '🎧', '🌍', '🧠', '⚡', '🏆', '🎨', '🔬', '📚', '🎬'];
  readonly accentOptions: NeonAccent[] = ['cyan', 'pink', 'violet', 'lime', 'amber'];
  readonly difficultyOptions: DifficultyLevel[] = ['Mudah', 'Menengah', 'Sulit'];

  readonly activeTab = signal<AdminTab>('questions');
  readonly activeNav = signal<'overview' | 'questions' | 'categories' | 'accounts'>('overview');
  readonly sidebarOpen = signal(false);
  readonly searchQuery = signal('');
  readonly accountSearchQuery = signal('');
  readonly accountRoleFilter = signal<'all' | 'player' | 'admin'>('all');
  readonly categoryFilter = signal<string>('all');
  readonly toastMessage = signal<string | null>(null);
  readonly isLoading = signal(true);

  readonly showLogoutConfirm = signal(false);
  readonly showQuestionModal = signal(false);
  readonly editingQuestionId = signal<string | null>(null);

  readonly showCategoryModal = signal(false);
  readonly editingCategoryId = signal<string | null>(null);

  readonly deleteTarget = signal<DeleteTarget | null>(null);

  readonly accountRows = signal<AdminAccountRow[]>([]);
  readonly totalUsers = computed(() => this.accountRows().length);
  readonly totalAccounts = computed(() => this.accountRows().length);
  readonly totalGames = computed(() =>
    this.accountRows().reduce((sum, acc) => sum + acc.totalGames, 0),
  );

  readonly filteredAccounts = computed(() => {
    const q = this.accountSearchQuery().trim().toLowerCase();
    const roleFilter = this.accountRoleFilter();

    return this.accountRows().filter((account) => {
      const matchRole = roleFilter === 'all' || account.role === roleFilter;
      if (!matchRole) return false;
      if (!q) return true;
      return (
        account.username.toLowerCase().includes(q) ||
        account.email.toLowerCase().includes(q) ||
        account.role.toLowerCase().includes(q)
      );
    });
  });

  readonly categories = computed(() => this.playerData.getCategories());
  readonly allQuestions = computed(() => this.playerData.questions());

  readonly totalQuestions = computed(() => this.allQuestions().length);
  readonly totalCategories = computed(() => this.categories().length);

  readonly userInitial = computed(() => {
    const name = this.user()?.username?.trim() ?? 'A';
    return name.charAt(0).toUpperCase();
  });

  readonly filteredQuestions = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const filterCat = this.categoryFilter();

    return this.allQuestions().filter((item) => {
      const matchCat = filterCat === 'all' || item.categoryId === filterCat;
      if (!matchCat) return false;
      if (!q) return true;
      return (
        item.prompt.toLowerCase().includes(q) ||
        item.options.some((opt) => opt.toLowerCase().includes(q)) ||
        item.explanation.toLowerCase().includes(q)
      );
    });
  });

  readonly questionForm = this.fb.nonNullable.group({
    categoryId: ['', [Validators.required]],
    prompt: ['', [Validators.required, Validators.minLength(5)]],
    optionA: ['', [Validators.required]],
    optionB: ['', [Validators.required]],
    optionC: ['', [Validators.required]],
    optionD: ['', [Validators.required]],
    correctIndex: [0, [Validators.required, Validators.min(0), Validators.max(3)]],
    explanation: ['', [Validators.required, Validators.minLength(4)]],
  });

  readonly categoryForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(36)]],
    tagline: ['', [Validators.required, Validators.minLength(4), Validators.maxLength(90)]],
    icon: ['⚡', [Validators.required]],
    difficulty: ['Menengah' as DifficultyLevel, [Validators.required]],
    accent: ['cyan' as NeonAccent, [Validators.required]],
    xpReward: [1000, [Validators.required, Validators.min(50), Validators.max(5000)]],
  });

  async ngOnInit(): Promise<void> {
    await this.loadAdminData();
  }

  async loadAdminData(): Promise<void> {
    this.isLoading.set(true);
    try {
      await this.playerData.refreshCatalog();
      await this.refreshAccountMetrics();
    } finally {
      this.isLoading.set(false);
    }
  }

  setTab(tab: AdminTab): void {
    this.activeTab.set(tab);
    this.activeNav.set(tab);
  }

  toggleSidebar(): void {
    this.sidebarOpen.update((open) => !open);
  }

  closeSidebar(): void {
    this.sidebarOpen.set(false);
  }

  navigateSection(section: 'overview' | 'questions' | 'categories' | 'accounts'): void {
    this.activeNav.set(section);
    this.sidebarOpen.set(false);

    if (section === 'overview') {
      document.getElementById('admin-overview')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
      return;
    }

    this.activeTab.set(section);
    document.getElementById('admin-mgmt-section')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchQuery.set(value);
  }

  onAccountSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.accountSearchQuery.set(value);
  }

  setAccountRoleFilter(role: 'all' | 'player' | 'admin'): void {
    this.accountRoleFilter.set(role);
  }

  onCategoryFilterChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.categoryFilter.set(value);
  }

  getCategoryLabel(categoryId: string): string {
    const cat = this.categories().find((c) => c.id === categoryId);
    return cat ? `${cat.icon} ${cat.name}` : categoryId;
  }

  // ===== Question Modal CRUD =====
  openAddQuestion(): void {
    const firstCat = this.categories()[0]?.id ?? '';
    this.editingQuestionId.set(null);
    this.questionForm.reset({
      categoryId: firstCat,
      prompt: '',
      optionA: '',
      optionB: '',
      optionC: '',
      optionD: '',
      correctIndex: 0,
      explanation: '',
    });
    this.activeTab.set('questions');
    this.activeNav.set('questions');
    this.sidebarOpen.set(false);
    this.showQuestionModal.set(true);
  }

  openEditQuestion(question: QuizQuestion): void {
    this.editingQuestionId.set(question.id);
    this.questionForm.setValue({
      categoryId: question.categoryId,
      prompt: question.prompt,
      optionA: question.options[0],
      optionB: question.options[1],
      optionC: question.options[2],
      optionD: question.options[3],
      correctIndex: question.correctIndex,
      explanation: question.explanation,
    });
    this.showQuestionModal.set(true);
  }

  closeQuestionModal(): void {
    this.showQuestionModal.set(false);
    this.editingQuestionId.set(null);
  }

  async saveQuestion(): Promise<void> {
    if (this.questionForm.invalid) {
      this.questionForm.markAllAsTouched();
      return;
    }

    const raw = this.questionForm.getRawValue();
    const payload: Omit<QuizQuestion, 'id'> = {
      categoryId: raw.categoryId,
      prompt: raw.prompt.trim(),
      options: [
        raw.optionA.trim(),
        raw.optionB.trim(),
        raw.optionC.trim(),
        raw.optionD.trim(),
      ],
      correctIndex: Number(raw.correctIndex),
      explanation: raw.explanation.trim(),
    };

    const editingId = this.editingQuestionId();
    const result = editingId
      ? await this.playerData.updateQuestion(editingId, payload)
      : await this.playerData.addQuestion(payload);

    if (!result.ok) {
      this.showToast(`Gagal menyimpan soal: ${result.message ?? 'Coba lagi.'}`);
      return;
    }

    this.showToast(
      editingId ? 'Soal berhasil diperbarui!' : 'Soal baru berhasil ditambahkan ke Quiztion!',
    );
    this.closeQuestionModal();
  }

  // ===== Category Modal CRUD =====
  openAddCategory(): void {
    this.editingCategoryId.set(null);
    this.categoryForm.reset({
      name: '',
      tagline: '',
      icon: '⚡',
      difficulty: 'Menengah',
      accent: 'cyan',
      xpReward: 1000,
    });
    this.activeTab.set('categories');
    this.activeNav.set('categories');
    this.sidebarOpen.set(false);
    this.showCategoryModal.set(true);
  }

  openEditCategory(cat: QuizCategory): void {
    this.editingCategoryId.set(cat.id);
    this.categoryForm.setValue({
      name: cat.name,
      tagline: cat.tagline,
      icon: cat.icon,
      difficulty: cat.difficulty,
      accent: cat.accent,
      xpReward: cat.xpReward,
    });
    this.showCategoryModal.set(true);
  }

  closeCategoryModal(): void {
    this.showCategoryModal.set(false);
    this.editingCategoryId.set(null);
  }

  pickCategoryEmoji(emoji: string): void {
    this.categoryForm.controls.icon.setValue(emoji);
  }

  pickCategoryAccent(accent: NeonAccent): void {
    this.categoryForm.controls.accent.setValue(accent);
  }

  async saveCategory(): Promise<void> {
    if (this.categoryForm.invalid) {
      this.categoryForm.markAllAsTouched();
      return;
    }

    const raw = this.categoryForm.getRawValue();
    const payload = {
      name: raw.name.trim(),
      tagline: raw.tagline.trim(),
      icon: raw.icon.trim() || '⚡',
      difficulty: raw.difficulty,
      accent: raw.accent,
      xpReward: Number(raw.xpReward),
    };

    const editingId = this.editingCategoryId();
    const result = editingId
      ? await this.playerData.updateCategory(editingId, payload)
      : await this.playerData.addCategory(payload);

    if (!result.ok) {
      this.showToast(`Gagal menyimpan kategori: ${result.message ?? 'Coba lagi.'}`);
      return;
    }

    this.showToast(
      editingId
        ? `Kategori "${payload.name}" berhasil diperbarui!`
        : `Kategori "${payload.name}" berhasil dibuat!`,
    );
    this.closeCategoryModal();
  }

  // ===== Delete Confirmation =====
  askDeleteQuestion(question: QuizQuestion): void {
    this.deleteTarget.set({
      type: 'question',
      id: question.id,
      label: question.prompt,
    });
  }

  askDeleteCategory(cat: QuizCategory): void {
    this.deleteTarget.set({
      type: 'category',
      id: cat.id,
      label: `${cat.icon} ${cat.name}`,
      extraNote:
        cat.questionCount > 0
          ? `${cat.questionCount} soal di dalam kategori ini juga akan dihapus.`
          : undefined,
    });
  }

  askDeleteAccount(account: AdminAccountRow): void {
    if (account.role === 'admin') return;
    this.deleteTarget.set({
      type: 'account',
      id: account.id,
      label: `${account.username} (${account.email})`,
      extraNote:
        account.totalGames > 0
          ? `Profil dan ${account.totalGames} riwayat pertandingannya akan dihapus.`
          : 'Profil akun ini akan dihapus dari Quiztion.',
    });
  }

  cancelDelete(): void {
    this.deleteTarget.set(null);
  }

  async confirmDelete(): Promise<void> {
    const target = this.deleteTarget();
    if (!target) return;

    if (target.type === 'question') {
      const res = await this.playerData.deleteQuestion(target.id);
      this.showToast(res.ok ? 'Soal berhasil dihapus.' : `Gagal menghapus soal: ${res.message}`);
    } else if (target.type === 'category') {
      const res = await this.playerData.deleteCategory(target.id);
      if (res.ok && this.categoryFilter() === target.id) {
        this.categoryFilter.set('all');
      }
      this.showToast(
        res.ok ? 'Kategori berhasil dihapus.' : `Gagal menghapus kategori: ${res.message}`,
      );
    } else {
      const res = await this.auth.deletePlayer(target.id);
      if (res.ok) {
        await this.refreshAccountMetrics();
        this.showToast(`Akun "${target.label}" berhasil dihapus.`);
      } else {
        this.showToast(`Gagal menghapus akun: ${res.message}`);
      }
    }

    this.deleteTarget.set(null);
  }

  formatJoinDate(isoDate: string): string {
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) return '-';

    const datePart = date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    const timePart = date.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const diffSeconds = Math.max(0, Math.floor((this.clockNow() - date.getTime()) / 1000));
    let relative = 'Baru saja';
    if (diffSeconds >= 86_400) {
      relative = `${Math.floor(diffSeconds / 86_400)} hari lalu`;
    } else if (diffSeconds >= 3_600) {
      relative = `${Math.floor(diffSeconds / 3_600)} jam lalu`;
    } else if (diffSeconds >= 60) {
      relative = `${Math.floor(diffSeconds / 60)} menit lalu`;
    }

    return `${datePart}, ${timePart} • ${relative}`;
  }

  ngOnDestroy(): void {
    clearInterval(this.clockTimerId);
  }

  getInitial(name: string): string {
    return name.trim().charAt(0).toUpperCase() || 'P';
  }

  // ===== Logout =====
  openLogoutConfirm(): void {
    this.showLogoutConfirm.set(true);
  }

  cancelLogout(): void {
    this.showLogoutConfirm.set(false);
  }

  async confirmLogout(): Promise<void> {
    this.showLogoutConfirm.set(false);
    await this.auth.logout();
    this.router.navigate(['/login']);
  }

  formatNumber(value: number): string {
    return value.toLocaleString('id-ID');
  }

  private showToast(message: string): void {
    this.toastMessage.set(message);
  }

  private async refreshAccountMetrics(): Promise<void> {
    const [accounts, summaries] = await Promise.all([
      this.auth.fetchAllAccounts(),
      this.playerData.fetchAllGameSummaries(),
    ]);

    const rows: AdminAccountRow[] = accounts.map((account) => {
      if (account.role !== 'player') {
        return { ...account, totalGames: 0, totalScore: 0, accuracy: 0 };
      }

      const mine = summaries.filter((s) => s.userId === account.id);
      const totalGames = mine.length;
      const totalScore = mine.reduce((sum, s) => sum + s.score, 0);
      const totalCorrect = mine.reduce((sum, s) => sum + s.correctAnswers, 0);
      const totalQuestions = mine.reduce((sum, s) => sum + s.totalQuestions, 0);
      const accuracy = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;

      return {
        ...account,
        totalGames,
        totalScore,
        accuracy,
      };
    });

    this.accountRows.set(rows);
  }
}
