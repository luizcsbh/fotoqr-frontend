import { PaymentMethod } from '../services/billing.service';

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  pix: 'Pix',
  card: 'Cartão',
  boleto: 'Boleto',
};

export const formatCents = (cents: number): string =>
  (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/** Errors rejected by the api client are plain objects, not Error instances. */
export const errorMessage = (error: unknown, fallback: string): string =>
  (error as { message?: string } | null)?.message || fallback;

export const BILLING_FIELD_CLASS =
  'mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-brand-500';

export const formatDay = (date: string): string =>
  new Date(date).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
