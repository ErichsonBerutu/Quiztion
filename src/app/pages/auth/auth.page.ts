import { Component, OnInit, computed, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

export type AuthMode = 'login' | 'register';

interface PreviewOption {
  key: string;
  label: string;
  correct: boolean;
}

const passwordsMatchValidator: ValidatorFn = (
  group: AbstractControl,
): ValidationErrors | null => {
  const password = group.get('password')?.value;
  const confirmPassword = group.get('confirmPassword')?.value;

  if (!confirmPassword) {
    return null;
  }

  return password === confirmPassword ? null : { passwordMismatch: true };
};

@Component({
  selector: 'app-auth-page',
  imports: [ReactiveFormsModule],
  templateUrl: './auth.page.html',
})
export class AuthPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly mode = signal<AuthMode>('login');
  readonly isSubmitting = signal(false);
  readonly shakeCard = signal(false);
  readonly statusMessage = signal<{ type: 'error' | 'success'; text: string } | null>(null);
  readonly showDemoHint = signal(false);

  readonly showLoginPassword = signal(false);
  readonly showRegisterPassword = signal(false);
  readonly showConfirmPassword = signal(false);

  readonly registerPasswordValue = signal('');
  readonly confirmPasswordValue = signal('');

  readonly previewSelected = signal<string | null>(null);
  readonly previewOptions: PreviewOption[] = [
    { key: 'A', label: 'Venus', correct: false },
    { key: 'B', label: 'Mars', correct: true },
    { key: 'C', label: 'Jupiter', correct: false },
    { key: 'D', label: 'Merkurius', correct: false },
  ];

  readonly loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  readonly registerForm = this.fb.nonNullable.group(
    {
      username: [
        '',
        [
          Validators.required,
          Validators.minLength(3),
          Validators.maxLength(20),
          Validators.pattern(/^[a-zA-Z0-9_]+$/),
        ],
      ],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: passwordsMatchValidator },
  );

  readonly passwordStrength = computed(() => {
    const value = this.registerPasswordValue();
    if (!value) {
      return { level: 0, label: '' };
    }

    let score = 0;
    if (value.length >= 6) score += 1;
    if (value.length >= 10) score += 1;
    if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
    if (/\d/.test(value) || /[^a-zA-Z0-9]/.test(value)) score += 1;

    const level = Math.max(1, Math.min(4, score));
    const labels: Record<number, string> = {
      1: 'Lemah',
      2: 'Lumayan',
      3: 'Kuat',
      4: 'Epic!',
    };

    return { level, label: labels[level] };
  });

  readonly passwordsMatchState = computed<'empty' | 'match' | 'mismatch'>(() => {
    const confirm = this.confirmPasswordValue();
    if (!confirm) return 'empty';
    return confirm === this.registerPasswordValue() ? 'match' : 'mismatch';
  });

  ngOnInit(): void {
    this.route.data.subscribe((data) => {
      if (data['mode'] === 'login' || data['mode'] === 'register') {
        this.mode.set(data['mode']);
        this.statusMessage.set(null);
      }
    });

    this.registerForm.controls.password.valueChanges.subscribe((value) => {
      this.registerPasswordValue.set(value);
    });

    this.registerForm.controls.confirmPassword.valueChanges.subscribe((value) => {
      this.confirmPasswordValue.set(value);
    });
  }

  switchMode(target: AuthMode): void {
    if (this.mode() === target) {
      return;
    }
    this.statusMessage.set(null);
    this.mode.set(target);
    this.router.navigate([target === 'login' ? '/login' : '/register'], { replaceUrl: true });
  }

  pickPreview(key: string): void {
    this.previewSelected.set(key);
  }

  fillDemo(email: string, password: string): void {
    this.switchMode('login');
    this.loginForm.setValue({ email, password });
    this.loginForm.markAsDirty();
    this.statusMessage.set(null);
  }

  async submitLogin(): Promise<void> {
    this.statusMessage.set(null);

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      this.triggerShake();
      this.statusMessage.set({
        type: 'error',
        text: 'Lengkapi email dan password dengan benar dulu ya!',
      });
      return;
    }

    this.isSubmitting.set(true);
    const { email, password } = this.loginForm.getRawValue();

    const result = await this.auth.login(email, password);
    this.isSubmitting.set(false);

    if (!result.ok) {
      this.triggerShake();
      this.statusMessage.set({ type: 'error', text: result.message });
      return;
    }

    this.statusMessage.set({ type: 'success', text: result.message });
    const destination = result.user?.role === 'admin' ? '/admin' : '/player';
    setTimeout(() => {
      this.router.navigate([destination]);
    }, 350);
  }

  async submitRegister(): Promise<void> {
    this.statusMessage.set(null);

    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      this.triggerShake();
      const mismatch = this.registerForm.hasError('passwordMismatch');
      this.statusMessage.set({
        type: 'error',
        text: mismatch
          ? 'Confirm password harus sama persis dengan password!'
          : 'Cek lagi semua kolom pendaftaran ya, ada yang belum valid.',
      });
      return;
    }

    this.isSubmitting.set(true);
    const { username, email, password } = this.registerForm.getRawValue();

    const result = await this.auth.register(username, email, password);
    this.isSubmitting.set(false);

    if (!result.ok) {
      this.triggerShake();
      this.statusMessage.set({ type: 'error', text: result.message });
      return;
    }

    this.statusMessage.set({ type: 'success', text: result.message });
    if (result.needsEmailConfirmation) {
      this.registerForm.reset();
      return;
    }

    setTimeout(() => {
      this.router.navigate(['/player']);
    }, 400);
  }

  getLoginError(field: 'email' | 'password'): string {
    const control = this.loginForm.controls[field];
    if (!control.touched || control.valid) return '';

    if (field === 'email') {
      if (control.hasError('required')) return 'Email wajib diisi.';
      if (control.hasError('email')) return 'Format email belum valid.';
    }

    if (field === 'password') {
      if (control.hasError('required')) return 'Password wajib diisi.';
      if (control.hasError('minlength')) return 'Password minimal 6 karakter.';
    }

    return '';
  }

  getRegisterError(field: 'username' | 'email' | 'password' | 'confirmPassword'): string {
    const control = this.registerForm.controls[field];

    if (
      field === 'confirmPassword' &&
      control.touched &&
      !control.hasError('required') &&
      this.registerForm.hasError('passwordMismatch')
    ) {
      return 'Confirm password tidak cocok dengan password.';
    }

    if (!control.touched || control.valid) return '';

    if (field === 'username') {
      if (control.hasError('required')) return 'Username wajib diisi.';
      if (control.hasError('minlength')) return 'Username minimal 3 karakter.';
      if (control.hasError('maxlength')) return 'Username maksimal 20 karakter.';
      if (control.hasError('pattern')) return 'Hanya huruf, angka, dan underscore (_).';
    }

    if (field === 'email') {
      if (control.hasError('required')) return 'Email wajib diisi.';
      if (control.hasError('email')) return 'Format email belum valid.';
    }

    if (field === 'password') {
      if (control.hasError('required')) return 'Password wajib diisi.';
      if (control.hasError('minlength')) return 'Password minimal 6 karakter.';
    }

    if (field === 'confirmPassword' && control.hasError('required')) {
      return 'Konfirmasi password wajib diisi.';
    }

    return '';
  }

  isRegisterFieldValid(field: 'username' | 'email' | 'password' | 'confirmPassword'): boolean {
    const control = this.registerForm.controls[field];
    if (field === 'confirmPassword') {
      return control.touched && control.valid && !this.registerForm.hasError('passwordMismatch');
    }
    return control.touched && control.valid;
  }

  private triggerShake(): void {
    this.shakeCard.set(false);
    setTimeout(() => this.shakeCard.set(true), 10);
    setTimeout(() => this.shakeCard.set(false), 450);
  }
}
