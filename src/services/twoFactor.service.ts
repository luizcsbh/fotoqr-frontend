import { api } from './api';

export interface TwoFactorStatus {
  enabled: boolean;
  /** Mandatory for this account (super admin): it cannot be turned off. */
  required: boolean;
  recoveryCodesLeft: number;
}

export interface TwoFactorSetup {
  secret: string;
  otpauthUrl: string;
}

export const twoFactorService = {
  async getStatus(): Promise<TwoFactorStatus> {
    const response = await api.get('/api/auth/2fa');
    return response.data.data;
  },

  /** Second step of the login: the server opens the session when the code is right. */
  async completeLogin(challengeToken: string, code: string): Promise<void> {
    const response = await api.post('/api/auth/2fa/login', { challengeToken, code });
    if (response.data?.success !== true || !response.data?.user?.id) {
      throw new Error('O servidor não confirmou o login. Tente novamente.');
    }
  },

  async startSetup(password: string): Promise<TwoFactorSetup> {
    const response = await api.post('/api/auth/2fa/setup', { password });
    return response.data.data;
  },

  /** Returns the recovery codes, which are never shown again. */
  async enable(code: string): Promise<string[]> {
    const response = await api.post('/api/auth/2fa/enable', { code });
    return response.data.data.recoveryCodes;
  },

  async disable(password: string, code: string): Promise<void> {
    await api.post('/api/auth/2fa/disable', { password, code });
  },

  async regenerateRecoveryCodes(password: string, code: string): Promise<string[]> {
    const response = await api.post('/api/auth/2fa/recovery-codes', { password, code });
    return response.data.data.recoveryCodes;
  },
};
