export type UserRole = 'player' | 'admin';

export interface QuiztionUser {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface StoredAccount extends QuiztionUser {
  password: string;
}

export interface AuthResult {
  ok: boolean;
  message: string;
  user?: QuiztionUser;
}
