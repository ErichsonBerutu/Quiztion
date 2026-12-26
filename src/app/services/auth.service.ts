import { Injectable, computed, signal } from '@angular/core';
import { AuthResult, QuiztionUser, StoredAccount } from '../models/user.model';

const ACCOUNTS_KEY = 'quiztion_accounts_v1';
const SESSION_KEY = 'quiztion_session_v1';

const LEGACY_SEED_DATE = '2026-01-01T00:00:00.000Z';

function buildSeededAccounts(): StoredAccount[] {
  const nowIso = new Date().toISOString();
  return [
    {
      id: 'demo-player-1',
      username: 'NovaPlayer',
      email: 'player@quiztion.id',
      password: 'password123',
      role: 'player',
      createdAt: nowIso,
    },
    {
      id: 'demo-admin-1',
      username: 'CyberAdmin',
      email: 'admin@quiztion.id',
      password: 'admin123',
      role: 'admin',
      createdAt: nowIso,
    },
  ];
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly currentUserSignal = signal<QuiztionUser | null>(this.loadSession());

  readonly currentUser = this.currentUserSignal.asReadonly();
  readonly isLoggedIn = computed(() => this.currentUserSignal() !== null);

  constructor() {
    this.ensureSeededAccounts();
  }

  login(email: string, password: string): AuthResult {
    const normalizedEmail = email.trim().toLowerCase();
    const accounts = this.readAccounts();
    const match = accounts.find(
      (account) => account.email.toLowerCase() === normalizedEmail && account.password === password,
    );

    if (!match) {
      return {
        ok: false,
        message: 'Email atau password tidak cocok. Cek lagi ya!',
      };
    }

    const sessionUser = this.toPublicUser(match);
    this.saveSession(sessionUser);
    this.currentUserSignal.set(sessionUser);

    return {
      ok: true,
      message: `Selamat datang kembali, ${sessionUser.username}!`,
      user: sessionUser,
    };
  }

  register(username: string, email: string, password: string): AuthResult {
    const cleanUsername = username.trim();
    const normalizedEmail = email.trim().toLowerCase();
    const accounts = this.readAccounts();

    if (accounts.some((account) => account.email.toLowerCase() === normalizedEmail)) {
      return {
        ok: false,
        message: 'Email ini sudah terdaftar. Silakan langsung login!',
      };
    }

    if (accounts.some((account) => account.username.toLowerCase() === cleanUsername.toLowerCase())) {
      return {
        ok: false,
        message: 'Username sudah dipakai player lain. Coba nama yang lebih unik!',
      };
    }

    const newAccount: StoredAccount = {
      id: `user-${Date.now()}`,
      username: cleanUsername,
      email: normalizedEmail,
      password,
      role: 'player',
      createdAt: new Date().toISOString(),
    };

    accounts.push(newAccount);
    this.saveAccounts(accounts);

    const sessionUser = this.toPublicUser(newAccount);
    this.saveSession(sessionUser);
    this.currentUserSignal.set(sessionUser);

    return {
      ok: true,
      message: `Akun berhasil dibuat! Siap bertarung di arena, ${sessionUser.username}?`,
      user: sessionUser,
    };
  }

  logout(): void {
    this.currentUserSignal.set(null);
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore storage errors
    }
  }

  getTotalUsers(): number {
    this.ensureSeededAccounts();
    return this.readAccounts().length;
  }

  getAllAccounts(): QuiztionUser[] {
    this.ensureSeededAccounts();
    return this.readAccounts()
      .map((account) => this.toPublicUser(account))
      .sort((a, b) => {
        if (a.role !== b.role) {
          return a.role === 'admin' ? -1 : 1;
        }
        return b.createdAt.localeCompare(a.createdAt);
      });
  }

  getPlayers(): QuiztionUser[] {
    return this.getAllAccounts().filter((account) => account.role === 'player');
  }

  deletePlayer(userId: string): boolean {
    const accounts = this.readAccounts();
    const target = accounts.find((account) => account.id === userId);
    if (!target || target.role !== 'player') {
      return false;
    }

    const next = accounts.filter((account) => account.id !== userId);
    this.saveAccounts(next);
    return true;
  }

  private ensureSeededAccounts(): void {
    const existing = this.readAccounts();
    if (existing.length === 0) {
      this.saveAccounts(buildSeededAccounts());
      return;
    }

    let migrated = false;
    const nowIso = new Date().toISOString();
    const updated = existing.map((account) => {
      if (account.createdAt === LEGACY_SEED_DATE) {
        migrated = true;
        return { ...account, createdAt: nowIso };
      }
      return account;
    });

    if (migrated) {
      this.saveAccounts(updated);
    }
  }

  private readAccounts(): StoredAccount[] {
    try {
      const raw = localStorage.getItem(ACCOUNTS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private saveAccounts(accounts: StoredAccount[]): void {
    try {
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    } catch {
      // ignore storage errors
    }
  }

  private loadSession(): QuiztionUser | null {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as QuiztionUser;
    } catch {
      return null;
    }
  }

  private saveSession(user: QuiztionUser): void {
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    } catch {
      // ignore storage errors
    }
  }

  private toPublicUser(account: StoredAccount): QuiztionUser {
    const { password: _password, ...publicUser } = account;
    return publicUser;
  }
}
