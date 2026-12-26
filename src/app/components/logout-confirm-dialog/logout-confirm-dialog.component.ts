import { Component, HostListener, input, output } from '@angular/core';

@Component({
  selector: 'app-logout-confirm-dialog',
  templateUrl: './logout-confirm-dialog.component.html',
})
export class LogoutConfirmDialogComponent {
  readonly username = input<string>('');
  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  @HostListener('window:keydown.escape')
  onEscape(): void {
    this.cancelled.emit();
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.cancelled.emit();
    }
  }
}
