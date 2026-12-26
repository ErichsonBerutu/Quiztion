import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { LogoutConfirmDialogComponent } from '../../components/logout-confirm-dialog/logout-confirm-dialog.component';
import { DifficultyLevel, QuizCategory, RecentGame } from '../../models/quiz.model';
import { AuthService } from '../../services/auth.service';
import { PlayerDataService } from '../../services/player-data.service';

type DifficultyFilter = 'Semua' | DifficultyLevel;

@Component({
  selector: 'app-player-dashboard-page',
  imports: [LogoutConfirmDialogComponent],
  templateUrl: './player-dashboard.page.html',
})
export class PlayerDashboardPageComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly playerData = inject(PlayerDataService);
  private readonly router = inject(Router);

  readonly user = this.auth.currentUser;
  readonly difficultyFilters: DifficultyFilter[] = ['Semua', 'Mudah', 'Menengah', 'Sulit'];

  readonly categories = computed(() => this.playerData.getCategories());
  readonly recentGames = signal<RecentGame[]>([]);
  readonly isLoading = signal(true);

  readonly activeFilter = signal<DifficultyFilter>('Semua');
  readonly selectedCategory = signal<QuizCategory | null>(null);
  readonly showLogoutConfirm = signal(false);

  readonly stats = computed(() => this.playerData.computeStats(this.recentGames()));

  readonly filteredCategories = computed(() => {
    const filter = this.activeFilter();
    const list = this.categories();
    if (filter === 'Semua') {
      return list;
    }
    return list.filter((cat) => cat.difficulty === filter);
  });

  readonly userInitial = computed(() => {
    const name = this.user()?.username?.trim() ?? 'P';
    return name.charAt(0).toUpperCase();
  });

  async ngOnInit(): Promise<void> {
    await this.loadDashboardData();
  }

  async loadDashboardData(): Promise<void> {
    this.isLoading.set(true);
    try {
      await this.playerData.refreshCatalog();
      const current = this.user();
      if (current) {
        const games = await this.playerData.fetchRecentGames(current.id);
        this.recentGames.set(games);
      }

      const available = this.filteredCategories();
      const chosen = this.selectedCategory();
      if (!chosen || !available.some((cat) => cat.id === chosen.id)) {
        this.selectedCategory.set(available[0] ?? null);
      }
    } finally {
      this.isLoading.set(false);
    }
  }

  setFilter(filter: DifficultyFilter): void {
    this.activeFilter.set(filter);
    const list = this.filteredCategories();
    const current = this.selectedCategory();
    if (!current || !list.some((cat) => cat.id === current.id)) {
      this.selectedCategory.set(list[0] ?? null);
    }
  }

  selectCategory(category: QuizCategory): void {
    this.selectedCategory.set(category);
  }

  startSelectedQuiz(): void {
    const cat = this.selectedCategory();
    if (!cat) return;
    this.router.navigate(['/game', cat.id]);
  }

  scrollToCategories(): void {
    document
      .getElementById('category-section')
      ?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }

  getAccuracyTier(accuracy: number): 'high' | 'mid' | 'low' {
    if (accuracy >= 80) return 'high';
    if (accuracy >= 60) return 'mid';
    return 'low';
  }

  formatNumber(value: number): string {
    return value.toLocaleString('id-ID');
  }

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
}
