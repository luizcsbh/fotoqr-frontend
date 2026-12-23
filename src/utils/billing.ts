import type { BadgeVariant } from '../components/UI/Badge';
import type { PaymentMethod, SubscriptionState } from '../services/billing.service';
import type { PlanDefinition } from '../types';

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  pix: 'Pix',
  card: 'Cartão',
  boleto: 'Boleto',
};

export const formatCents = (cents: number): string =>
  (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const INTERVAL_LABELS: Record<string, string> = { monthly: 'mês', yearly: 'ano', one_time: 'evento' };

/** "R$ 99,00 / mês", "Grátis" or "Sob consulta". */
export const formatPlanPrice = ({ priceCents, billingInterval }: Pick<PlanDefinition, 'priceCents' | 'billingInterval'>): string => {
  if (priceCents <= 0) return billingInterval === 'free' ? 'Grátis' : 'Sob consulta';
  return `${formatCents(priceCents)} / ${INTERVAL_LABELS[billingInterval] ?? 'período'}`;
};

export const paymentMethodLabel = ({ method, cardLast4 }: { method: PaymentMethod; cardLast4: string | null }): string =>
  cardLast4 ? `${PAYMENT_METHOD_LABELS[method]} final ${cardLast4}` : PAYMENT_METHOD_LABELS[method];

export const SUBSCRIPTION_STATES: Record<SubscriptionState, { label: string; variant: BadgeVariant }> = {
  free: { label: 'Gratuito', variant: 'neutral' },
  active: { label: 'Ativa', variant: 'success' },
  trialing: { label: 'Em teste', variant: 'info' },
  canceling: { label: 'Cancelada', variant: 'warning' },
  canceled: { label: 'Cancelada', variant: 'neutral' },
  past_due: { label: 'Em atraso', variant: 'danger' },
  expired: { label: 'Expirada', variant: 'neutral' },
};

/** What the end date of the subscription means in each state. */
export const termLabel = (state: SubscriptionState): string => {
  if (state === 'canceling') return 'Acesso até';
  if (state === 'trialing') return 'Teste termina em';
  if (state === 'canceled') return 'Acesso encerrado em';
  if (state === 'expired') return 'Teste terminou em';
  return state === 'past_due' ? 'Venceu em' : 'Próximo vencimento';
};

/** Errors rejected by the api client are plain objects, not Error instances. */
export const errorMessage = (error: unknown, fallback: string): string =>
  (error as { message?: string } | null)?.message || fallback;

export const BILLING_FIELD_CLASS =
  'mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-brand-500';

export const formatDay = (date: string): string =>
  new Date(date).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });

/** "março de 2026" */
export const formatMonth = (date: string): string =>
  new Date(date).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' });

/** Calendar days from today to the date, in Brazil: "hoje", "amanhã" or "em 12 dias". */
export const daysLeftLabel = (date: string): string => {
  const day = (value: Date) => Date.parse(value.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }));
  const days = Math.round((day(new Date(date)) - day(new Date())) / (24 * 60 * 60 * 1000));
  if (days <= 0) return 'hoje';
  return days === 1 ? 'amanhã' : `em ${days} dias`;
};

/** Short due date for the plan card and the dashboard. Null when nothing is due. */
export const dueLabel = (subscription?: { status: string; currentPeriodEnd: string | null; canceledAt?: string | null }): string | null => {
  if (!subscription?.currentPeriodEnd) return null;
  const day = formatDay(subscription.currentPeriodEnd);
  if (subscription.status === 'past_due') return `Venceu em ${day}`;
  if (subscription.status === 'canceled') return `Encerrado em ${day}`;
  if (subscription.canceledAt) return `Cancelado, acesso até ${day}`;
  return subscription.status === 'trialing' ? `Teste até ${day}` : `Fatura vence em ${day}`;
};
