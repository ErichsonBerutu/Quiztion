import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { LogoutConfirmDialogComponent } from '../../components/logout-confirm-dialog/logout-confirm-dialog.component';
import { DifficultyLevel, QuizCategory } from '../../models/quiz.model';
import { AuthService } from '../../services/auth.service';
import { PlayerDataService } from '../../services/player-data.service';

type DifficultyFilter = 'Semua' | DifficultyLevel;

@Component({
  selector: 'app-player-dashboard-page',
  imports: [LogoutConfirmDialogComponent],
  templateUrl: './player-dashboard.page.html',
})
export class PlayerDashboardPageComponent {
  private readonly auth = inject(AuthService);
  private readonly playerData = inject(PlayerDataService);
  private readonly router = inject(Router);

  readonly user = this.auth.currentUser;
  readonly categories = this.playerData.getCategories();
  readonly difficultyFilters: DifficultyFilter[] = ['Semua', 'Mudah', 'Menengah', 'Sulit'];

  readonly activeFilter = signal<DifficultyFilter>('Semua');
  readonly selectedCategory = signal<QuizCategory | null>(this.categories[0] ?? null);
  readonly showLogoutConfirm = signal(false);

  readonly recentGames = computed(() => {
    const current = this.user();
    if (!current) return [];
    return this.playerData.getRecentGames(current.id);
  });

  readonly stats = computed(() => this.playerData.computeStats(this.recentGames()));

  readonly filteredCategories = computed(() => {
    const filter = this.activeFilter();
    if (filter === 'Semua') {
      return this.categories;
    }
    return this.categories.filter((cat) => cat.difficulty === filter);
  });

  readonly userInitial = computed(() => {
    const name = this.user()?.username?.trim() ?? 'P';
    return name.charAt(0).toUpperCase();
  });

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
    document.getElementById('category-section')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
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

  confirmLogout(): void {
    this.showLogoutConfirm.set(false);
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
