import type { AuthUser, LoginCredentials } from "@/types";
import { api } from "@/lib/api";
import { STORAGE_KEYS, loadFromStorage, saveToStorage, removeFromStorage } from "@/lib/storage";

const SESSION_KEY = STORAGE_KEYS.AUTH;

export interface AuthSession {
  token: string;
  user: AuthUser;
}

interface AuthResponse {
  token: string;
  user: AuthUser;
}

export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthSession> {
    const { data } = await api.post<AuthResponse>("/auth/login", credentials);
    const session: AuthSession = { token: data.token, user: data.user };
    saveToStorage(SESSION_KEY, session);
    return session;
  },

  async logout(): Promise<void> {
    removeFromStorage(SESSION_KEY);
  },

  async getSession(): Promise<AuthSession | null> {
    const session = loadFromStorage<AuthSession | null>(SESSION_KEY, null);
    if (!session?.token) return null;

    const { data } = await api.get<{ user: AuthUser }>("/auth/me");
    const updatedSession = { token: session.token, user: data.user };
    saveToStorage(SESSION_KEY, updatedSession);
    return updatedSession;
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<AuthSession> {
    const session = loadFromStorage<AuthSession | null>(SESSION_KEY, null);
    if (!session?.token) throw new Error("You must be signed in to change your password.");

    await api.post("/auth/change-password", { currentPassword, newPassword });
    const updatedSession = {
      token: session.token,
      user: { ...session.user, mustChangePassword: false },
    };
    saveToStorage(SESSION_KEY, updatedSession);
    return updatedSession;
  },

  getSessionSync(): AuthSession | null {
    return loadFromStorage<AuthSession | null>(SESSION_KEY, null);
  },
};
