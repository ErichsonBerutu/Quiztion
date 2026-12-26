import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { LogoutConfirmDialogComponent } from '../../components/logout-confirm-dialog/logout-confirm-dialog.component';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-lobby-page',
  imports: [LogoutConfirmDialogComponent],
  templateUrl: './lobby.page.html',
})
export class LobbyPageComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly user = this.auth.currentUser;
  readonly showLogoutConfirm = signal(false);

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
