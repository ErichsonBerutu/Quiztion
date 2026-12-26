import { Injectable, computed, inject, signal } from '@angular/core';
import { AuthResult, QuiztionUser, UserRole } from '../models/user.model';
import { SupabaseService } from './supabase.service';

interface ProfileRow {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  created_at: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly supabase = inject(SupabaseService).client;
  private readonly currentUserSignal = signal<QuiztionUser | null>(null);
  private readonly initializedSignal = signal(false);
  private initPromise: Promise<void> | null = null;

  readonly currentUser = this.currentUserSignal.asReadonly();
  readonly isLoggedIn = computed(() => this.currentUserSignal() !== null);
  readonly initialized = this.initializedSignal.asReadonly();

  constructor() {
    this.supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        this.currentUserSignal.set(null);
        return;
      }
      // Keep profile in sync when token refreshes or signs in from another tab
      void this.loadProfile(session.user.id).then((profile) => {
        if (profile) {
          this.currentUserSignal.set(profile);
        }
      });
    });
  }

  ensureInitialized(): Promise<void> {
    if (this.initializedSignal()) {
      return Promise.resolve();
    }
    if (!this.initPromise) {
      this.initPromise = this.restoreSession().finally(() => {
        this.initializedSignal.set(true);
      });
    }
    return this.initPromise;
  }

  async login(email: string, password: string): Promise<AuthResult> {
    const normalizedEmail = email.trim().toLowerCase();
    const { data, error } = await this.supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (error || !data.user) {
      return {
        ok: false,
        message: this.mapAuthError(error?.message),
      };
    }

    const profile = await this.loadProfile(data.user.id);
    if (!profile) {
      await this.supabase.auth.signOut();
      return {
        ok: false,
        message: 'Profil akun tidak ditemukan atau telah dihapus oleh Admin.',
      };
    }

    this.currentUserSignal.set(profile);
    this.initializedSignal.set(true);

    return {
      ok: true,
      message: `Selamat datang kembali, ${profile.username}!`,
      user: profile,
    };
  }

  async register(username: string, email: string, password: string): Promise<AuthResult> {
    const cleanUsername = username.trim();
    const normalizedEmail = email.trim().toLowerCase();

    const { data, error } = await this.supabase.auth.signUp({
      email: normalizedEmail,
      password,
      options: {
        data: {
          username: cleanUsername,
        },
      },
    });

    if (error) {
      return {
        ok: false,
        message: this.mapAuthError(error.message),
      };
    }

    if (!data.user) {
      return {
        ok: false,
        message: 'Pendaftaran gagal. Coba beberapa saat lagi ya.',
      };
    }

    // If email confirmation is required by Supabase project settings
    if (!data.session) {
      return {
        ok: true,
        needsEmailConfirmation: true,
        message:
          'Akun berhasil dibuat! Cek kotak masuk email kamu untuk konfirmasi sebelum login.',
      };
    }

    const profile = await this.loadProfile(data.user.id);
    const sessionUser: QuiztionUser = profile ?? {
      id: data.user.id,
      username: cleanUsername,
      email: normalizedEmail,
      role: 'player',
      createdAt: data.user.created_at ?? new Date().toISOString(),
    };

    this.currentUserSignal.set(sessionUser);
    this.initializedSignal.set(true);

    return {
      ok: true,
      message: `Akun berhasil dibuat! Siap bertarung di arena, ${sessionUser.username}?`,
      user: sessionUser,
    };
  }

  async logout(): Promise<void> {
    await this.supabase.auth.signOut();
    this.currentUserSignal.set(null);
  }

  async fetchAllAccounts(): Promise<QuiztionUser[]> {
    const { data, error } = await this.supabase
      .from('profiles')
      .select('id, username, email, role, created_at')
      .order('created_at', { ascending: false });

    if (error || !data) {
      return [];
    }

    return (data as ProfileRow[])
      .map((row) => this.mapProfile(row))
      .sort((a, b) => {
        if (a.role !== b.role) {
          return a.role === 'admin' ? -1 : 1;
        }
        return b.createdAt.localeCompare(a.createdAt);
      });
  }

  async deletePlayer(userId: string): Promise<{ ok: boolean; message?: string }> {
    const { error } = await this.supabase
      .from('profiles')
      .delete()
      .eq('id', userId)
      .eq('role', 'player');

    if (error) {
      return { ok: false, message: error.message };
    }
    return { ok: true };
  }

  private async restoreSession(): Promise<void> {
    try {
      const { data } = await this.supabase.auth.getSession();
      if (!data.session?.user) {
        this.currentUserSignal.set(null);
        return;
      }
      const profile = await this.loadProfile(data.session.user.id);
      this.currentUserSignal.set(profile);
    } catch {
      this.currentUserSignal.set(null);
    }
  }

  private async loadProfile(userId: string): Promise<QuiztionUser | null> {
    const { data, error } = await this.supabase
      .from('profiles')
      .select('id, username, email, role, created_at')
      .eq('id', userId)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    return this.mapProfile(data as ProfileRow);
  }

  private mapProfile(row: ProfileRow): QuiztionUser {
    return {
      id: row.id,
      username: row.username,
      email: row.email,
      role: row.role,
      createdAt: row.created_at,
    };
  }

  private mapAuthError(raw?: string): string {
    const message = (raw ?? '').toLowerCase();
    if (message.includes('invalid login credentials')) {
      return 'Email atau password tidak cocok. Cek lagi ya!';
    }
    if (message.includes('email not confirmed')) {
      return 'Email belum dikonfirmasi. Cek inbox kamu untuk aktivasi akun.';
    }
    if (message.includes('user already registered')) {
      return 'Email ini sudah terdaftar. Silakan langsung login!';
    }
    if (message.includes('duplicate') || message.includes('unique') || message.includes('database error saving new user')) {
      return 'Username atau email sudah dipakai player lain. Coba yang lain ya!';
    }
    if (message.includes('password should be at least')) {
      return 'Password minimal 6 karakter.';
    }
    if (message.includes('rate limit')) {
      return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi ya.';
    }
    return raw || 'Terjadi kesalahan autentikasi. Silakan coba lagi.';
  }
}
