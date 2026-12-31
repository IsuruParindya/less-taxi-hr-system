import type { User, LoginCredentials } from "@/types";
import { MOCK_USERS } from "@/data/mock";
import { STORAGE_KEYS, loadFromStorage, saveToStorage, removeFromStorage, delay } from "@/lib/storage";
// import { api } from "@/lib/api"; // Ready for backend: POST /auth/login, POST /auth/logout, GET /auth/me

const SESSION_KEY = STORAGE_KEYS.AUTH;

export interface AuthSession {
  user: User;
  token: string; // mock token placeholder for future JWT
}

/**
 * DEVELOPMENT-ONLY mock authentication.
 * Real implementation should call the Express backend (JWT/session) and never store passwords client-side.
 */
export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthSession> {
    await delay(500);
    const match = MOCK_USERS.find(
      (u) => u.email.toLowerCase() === credentials.email.toLowerCase() && u.password === credentials.password
    );
    if (!match) {
      throw new Error("Invalid email or password. Please check your credentials.");
    }
    const { password: _pw, ...user } = match;
    void _pw;
    const session: AuthSession = { user, token: `mock-token-${user.id}-${Date.now()}` };
    saveToStorage(SESSION_KEY, session);
    return session;
    // Backend: const { data } = await api.post<AuthSession>("/auth/login", credentials); return data;
  },

  async logout(): Promise<void> {
    await delay(150);
    removeFromStorage(SESSION_KEY);
    // Backend: await api.post("/auth/logout");
  },

  async getSession(): Promise<AuthSession | null> {
    await delay(100);
    return loadFromStorage<AuthSession | null>(SESSION_KEY, null);
    // Backend: const { data } = await api.get<AuthSession>("/auth/me"); return data;
  },

  getSessionSync(): AuthSession | null {
    return loadFromStorage<AuthSession | null>(SESSION_KEY, null);
  },
};
