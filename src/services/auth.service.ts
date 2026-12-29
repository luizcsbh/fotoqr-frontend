import { api, resolveApiUrl } from './api';
import { LoginChallenge, readLoginAnswer } from './loginPin.service';
import { AccountType, User } from '../types';

export const authService = {
  async register(
    name: string,
    email: string,
    password: string,
    accountType: AccountType = 'personal',
    companyName?: string,
    planSlug?: string
  ): Promise<void> {
    const response = await api.post('/api/auth/register', {
      name,
      email,
      password,
      accountType,
      ...(companyName?.trim() && { companyName: companyName.trim() }),
      ...(planSlug && { planSlug }),
    });
    if (response.data?.success !== true || !response.data?.user?.id) {
      throw new Error('O servidor não confirmou a criação da conta.');
    }
  },

  /** Returns the challenge of the second step, when there is one, or null when signed in. */
  async login(email: string, password: string): Promise<LoginChallenge | null> {
    return readLoginAnswer((await api.post('/api/auth/login', { email, password })).data);
  },

  async getCurrentUser(): Promise<User | null> {
    const response = await api.get('/api/auth/me');
    if (!response.data || typeof response.data !== 'object' || !('user' in response.data)) {
      throw new Error('Resposta inválida do servidor de autenticação.');
    }
    const raw = response.data?.user;
    if (raw === null) return null;
    if (!raw?.id) {
      throw new Error('Resposta inválida do servidor de autenticação.');
    }

    const rawAvatar = String(raw.avatarUrl || raw.avatar_url || '');
    let avatarUrl = '';
    if (rawAvatar) {
      if (rawAvatar.startsWith('http://') || rawAvatar.startsWith('https://') || rawAvatar.startsWith('data:')) {
        avatarUrl = rawAvatar;
      } else {
        avatarUrl = resolveApiUrl(rawAvatar);
      }
    }

    return {
      id: String(raw.id),
      name: raw.name || raw.email || 'Usuário',
      email: raw.email || '',
      avatar_url: avatarUrl,
      created_at: raw.createdAt || raw.created_at || '',
      role: raw.role,
      accountType: raw.accountType,
      ...(raw.organization && { organization: raw.organization }),
      ...(raw.plan && { plan: raw.plan }),
      ...(raw.subscription && { subscription: raw.subscription }),
      ...(raw.usage && { usage: raw.usage }),
      ...(raw.scope && { scope: raw.scope }),
      ...(raw.twoFactorSetupRequired && { twoFactorSetupRequired: true }),
    };
  },

  async updateProfile(name: string): Promise<void> {
    await api.patch('/api/auth/profile', { name });
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await api.put('/api/auth/profile/password', { currentPassword, newPassword });
  },

  async updateAvatar(file: File): Promise<void> {
    const formData = new FormData();
    formData.append('avatar', file);
    await api.post('/api/auth/profile/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  async logout(): Promise<void> {
    await api.post('/api/auth/logout');
  },

  async forgotPassword(email: string): Promise<void> {
    await api.post('/api/auth/forgot-password', { email });
  },

  async resetPassword(email: string, token: string, newPassword: string): Promise<void> {
    await api.post('/api/auth/reset-password', { email, token, newPassword });
  },
};
