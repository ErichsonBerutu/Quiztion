import { Routes } from '@angular/router';
import { adminGuard, authGuard } from './guards/auth.guard';
import { AdminDashboardPageComponent } from './pages/admin-dashboard/admin-dashboard.page';
import { AuthPageComponent } from './pages/auth/auth.page';
import { LobbyPageComponent } from './pages/lobby/lobby.page';
import { PlayerDashboardPageComponent } from './pages/player-dashboard/player-dashboard.page';
import { QuizGamePageComponent } from './pages/quiz-game/quiz-game.page';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'login', component: AuthPageComponent, data: { mode: 'login' } },
  { path: 'register', component: AuthPageComponent, data: { mode: 'register' } },
  { path: 'player', component: PlayerDashboardPageComponent, canActivate: [authGuard] },
  { path: 'admin', component: AdminDashboardPageComponent, canActivate: [adminGuard] },
  { path: 'game/:categoryId', component: QuizGamePageComponent, canActivate: [authGuard] },
  { path: 'lobby', component: LobbyPageComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: 'login' },
];
