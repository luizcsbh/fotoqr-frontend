import { useQuery } from '@tanstack/react-query';
import { googleAuthService } from '../services/googleAuth.service';

export const GOOGLE_ACCOUNT_KEY = ['googleAccount'];

/** Client ID of the Google button; null while Google sign-in is off. */
export const useGoogleClientId = () =>
  useQuery({ queryKey: ['googleClientId'], queryFn: googleAuthService.getClientId, staleTime: Infinity });

/** Google account linked to the signed-in account and whether it also has a password. */
export const useGoogleAccount = () =>
  useQuery({ queryKey: GOOGLE_ACCOUNT_KEY, queryFn: googleAuthService.getStatus, gcTime: 0 });
