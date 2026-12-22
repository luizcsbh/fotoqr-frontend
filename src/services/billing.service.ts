import { api } from './api';

export type PaymentMethod = 'pix' | 'card' | 'boleto';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'expired' | 'canceled' | 'refunded';

export interface SimulatedInvoice {
  id: number;
  status: 'issued' | 'rejected' | 'canceled';
  verificationCode: string | null;
  rejectionReason: string | null;
  customerName: string;
  customerDocument: string;
  issAmountCents: number;
  issuedAt: string | null;
}

export interface SimulatedPayment {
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
  invoice: SimulatedInvoice | null;
}

export interface BillingConfig {
  simulatorEnabled: boolean;
  cards: Array<{ token: string; label: string; number: string }>;
}

export interface CheckoutInput {
  planSlug: string;
  method: PaymentMethod;
  cardToken?: string;
  customerName: string;
  customerDocument: string;
  rejectInvoice: boolean;
  acceptPolicy: boolean;
}

export const billingService = {
  async getConfig(): Promise<BillingConfig> {
    const response = await api.get('/api/billing/config');
    return response.data.data;
  },

  async listPayments(): Promise<SimulatedPayment[]> {
    const response = await api.get('/api/billing/payments');
    return response.data.data;
  },

  async checkout(input: CheckoutInput): Promise<SimulatedPayment> {
    const response = await api.post('/api/billing/checkout', input);
    return response.data.data;
  },

  async simulateOutcome(paymentId: number, outcome: 'paid' | 'failed' | 'expired'): Promise<SimulatedPayment> {
    const response = await api.post(`/api/billing/payments/${paymentId}/simulate`, { outcome });
    return response.data.data;
  },

  async refund(paymentId: number): Promise<SimulatedPayment> {
    const response = await api.post(`/api/billing/payments/${paymentId}/refund`);
    return response.data.data;
  },

  async reissueInvoice(invoiceId: number): Promise<void> {
    await api.post(`/api/billing/invoices/${invoiceId}/reissue`);
  },

  async downloadInvoice(invoiceId: number, format: 'pdf' | 'xml'): Promise<void> {
    const response = await api.get(`/api/billing/invoices/${invoiceId}/${format}`, { responseType: 'blob' });
    const url = URL.createObjectURL(response.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nota-simulada-${invoiceId}.${format}`;
    link.click();
    URL.revokeObjectURL(url);
  },
};
