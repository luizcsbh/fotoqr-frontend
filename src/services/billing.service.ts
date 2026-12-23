import { api } from './api';

export type PaymentMethod = 'pix' | 'card' | 'boleto';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'expired' | 'canceled';

export interface PlanPayment {
  id: number;
  planSlug: string;
  planName: string;
  amountCents: number;
  method: PaymentMethod;
  status: PaymentStatus;
  failureReason: string | null;
  paymentCode: string | null;
  cardLast4: string | null;
  expiresAt: string | null;
  createdAt: string;
  hasInvoice: boolean;
}

/** canceling: canceled, but still valid until the end of the term. expired: the trial ended. */
export type SubscriptionState = 'free' | 'active' | 'trialing' | 'canceling' | 'canceled' | 'past_due' | 'expired';

export interface Subscription {
  id: number;
  state: SubscriptionState;
  plan: { slug: string; name: string; description: string | null; priceCents: number; billingInterval: string };
  subscriberSince: string | null;
  currentPeriodStart: string;
  currentPeriodEnd: string | null;
  canceledAt: string | null;
  lastPayment: { method: PaymentMethod; cardLast4: string | null; customerName: string; paidAt: string; amountCents: number } | null;
  /** What this person may do now, decided by the server. */
  actions: { pay: boolean; change: boolean; cancel: boolean; resume: boolean };
}

export interface PaymentPage {
  items: PlanPayment[];
  total: number;
  page: number;
  totalPages: number;
}

export interface BillingConfig {
  /** Empty while there is no payment gateway: paid plans then cannot be hired on the site. */
  methods: PaymentMethod[];
  testCards: Array<{ token: string; label: string; number: string }>;
}

export interface CheckoutInput {
  planSlug: string;
  method: PaymentMethod;
  cardToken?: string;
  customerName: string;
  customerDocument: string;
  acceptPolicy: boolean;
}

export const billingService = {
  async getConfig(): Promise<BillingConfig> {
    const response = await api.get('/api/billing/config');
    return response.data.data;
  },

  async getSubscription(): Promise<Subscription> {
    const response = await api.get('/api/billing/subscription');
    return response.data.data;
  },

  async cancelSubscription(reason: string): Promise<Subscription> {
    const response = await api.post('/api/billing/subscription/cancel', { ...(reason.trim() && { reason: reason.trim() }) });
    return response.data.data;
  },

  async resumeSubscription(): Promise<Subscription> {
    const response = await api.post('/api/billing/subscription/resume');
    return response.data.data;
  },

  async listPayments(page = 1): Promise<PaymentPage> {
    const response = await api.get('/api/billing/payments', { params: { page } });
    return { items: response.data.data, ...response.data.pagination };
  },

  async getPayment(paymentId: number): Promise<PlanPayment> {
    const response = await api.get(`/api/billing/payments/${paymentId}`);
    return response.data.data;
  },

  async checkout(input: CheckoutInput): Promise<PlanPayment> {
    const response = await api.post('/api/billing/checkout', input);
    return response.data.data;
  },

  async downloadInvoice(paymentId: number, format: 'pdf' | 'xml'): Promise<void> {
    const response = await api.get(`/api/billing/payments/${paymentId}/invoice.${format}`, { responseType: 'blob' });
    const url = URL.createObjectURL(response.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nota-de-teste-${paymentId}.${format}`;
    link.click();
    URL.revokeObjectURL(url);
  },
};
