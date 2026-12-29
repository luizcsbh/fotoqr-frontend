import { api } from './api';

/** What is missing to open the session after the password or Google was right. */
export interface LoginChallenge {
  /** app: code of the authenticator app. pin: code sent by e-mail because the login looked suspicious. */
  kind: 'app' | 'pin';
  token: string;
  /** Masked address the PIN was sent to */
  email?: string;
}

/** Reads the answer of a login: the challenge of the second step, or null when signed in. */
export function readLoginAnswer(data: unknown): LoginChallenge | null {
  const answer = data as {
    success?: boolean;
    twoFactorRequired?: boolean;
    pinRequired?: boolean;
    challengeToken?: string;
    email?: string;
    user?: { id?: number };
  } | null;
  if (typeof answer?.challengeToken === 'string') {
    if (answer.twoFactorRequired) return { kind: 'app', token: answer.challengeToken };
    if (answer.pinRequired) return { kind: 'pin', token: answer.challengeToken, email: answer.email };
  }
  if (answer?.success !== true || !answer.user?.id) {
    throw new Error('O servidor não confirmou o login. Tente novamente.');
  }
  return null;
}

export const loginPinService = {
  async complete(challengeToken: string, pin: string): Promise<void> {
    readLoginAnswer((await api.post('/api/auth/pin', { challengeToken, pin })).data);
  },

  /** Sends another PIN and returns the token that goes with it. */
  async resend(challengeToken: string): Promise<string> {
    const response = await api.post('/api/auth/pin/resend', { challengeToken });
    return response.data.challengeToken;
  },
};
