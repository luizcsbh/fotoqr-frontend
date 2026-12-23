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

  async listPayments(): Promise<PlanPayment[]> {
    const response = await api.get('/api/billing/payments');
    return response.data.data;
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
