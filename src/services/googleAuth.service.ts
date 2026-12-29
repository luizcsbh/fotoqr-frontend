import { api } from './api';
import { AccountType } from '../types';

export interface GoogleAccountStatus {
  linked: boolean;
  email: string | null;
  /** Without a password the Google account is the only way in, so it cannot be unlinked. */
  hasPassword: boolean;
}

export interface GoogleSignup {
  accountType: AccountType;
  companyName?: string;
  planSlug?: string;
}

export const googleAuthService = {
  /** Null when Google sign-in is off on the server. */
  async getClientId(): Promise<string | null> {
    const response = await api.get('/api/auth/google/config');
    return response.data.data.clientId;
  },

  /** Like authService.login: returns the challenge of the second step, or null when signed in. */
  async signIn(credential: string, signup?: GoogleSignup): Promise<string | null> {
    const response = await api.post('/api/auth/google', { credential, ...(signup && { signup }) });
    if (response.data?.twoFactorRequired === true && typeof response.data.challengeToken === 'string') {
      return response.data.challengeToken;
    }
    if (response.data?.success !== true || !response.data?.user?.id) {
      throw new Error('O servidor não confirmou o login. Tente novamente.');
    }
    return null;
  },

  async getStatus(): Promise<GoogleAccountStatus> {
    const response = await api.get('/api/auth/google');
    return response.data.data;
  },

  async link(password: string, credential: string): Promise<void> {
    await api.post('/api/auth/google/link', { password, credential });
  },

  async unlink(password: string): Promise<void> {
    await api.post('/api/auth/google/unlink', { password });
  },
};

/** E-mail inside the credential, only to fill in the form: the server is the one that checks it. */
export function readCredentialEmail(credential: string): string {
  try {
    const payload = credential.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { email } = JSON.parse(atob(payload)) as { email?: unknown };
    return typeof email === 'string' ? email.toLowerCase() : '';
  } catch {
    return '';
  }
}
