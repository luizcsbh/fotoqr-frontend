import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { PlanTermNotice } from '../components/Billing/PlanTermNotice';
import { InvoiceDownloads } from '../components/Billing/InvoiceDownloads';
import { Badge, BadgeVariant } from '../components/UI/Badge';
import { Button } from '../components/UI/Button';
import { Card } from '../components/UI/Card';
import { planService } from '../services/plan.service';
import { billingService, PaymentStatus, PlanPayment } from '../services/billing.service';
import { errorMessage, formatCents, PAYMENT_METHOD_LABELS } from '../utils/billing';

const PAYMENT_STATUS: Record<PaymentStatus, { label: string; variant: BadgeVariant }> = {
  pending: { label: 'Aguardando pagamento', variant: 'warning' },
  paid: { label: 'Pago', variant: 'success' },
  failed: { label: 'Recusado', variant: 'danger' },
  expired: { label: 'Vencido', variant: 'neutral' },
  canceled: { label: 'Cancelado', variant: 'neutral' },
};

export const BillingPage: React.FC = () => {
  const {
    data: payments = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ['billingPayments'],
    queryFn: billingService.listPayments,
    refetchInterval: (query) => (query.state.data?.some((item) => item.status === 'pending') ? 3000 : false),
  });

  const { data: myPlan } = useQuery({ queryKey: ['myPlan'], queryFn: () => planService.getMyPlan() });

  const renderPayment = (payment: PlanPayment) => (
    <Card key={payment.id} className="p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="font-bold text-slate-900">{payment.planName}</h2>
        <Badge variant={PAYMENT_STATUS[payment.status].variant}>{PAYMENT_STATUS[payment.status].label}</Badge>
      </div>
      <p className="mt-1 text-xs text-slate-500">
        {formatCents(payment.amountCents)} em {new Date(payment.createdAt).toLocaleString('pt-BR')} por{' '}
        {PAYMENT_METHOD_LABELS[payment.method]}
        {payment.cardLast4 && ` final ${payment.cardLast4}`}
      </p>
      {payment.failureReason && <p className="mt-1 text-sm text-red-700">{payment.failureReason}</p>}
      {payment.hasInvoice && (
        <div className="mt-4 border-t border-slate-100 pt-4">
          <InvoiceDownloads paymentId={payment.id} />
        </div>
      )}
    </Card>
  );

  const renderContent = () => {
    if (isLoading) {
      return <p className="p-8 text-center text-sm text-slate-500">Carregando pagamentos...</p>;
    }
    if (error) {
      return (
        <Card className="p-8 text-center text-sm text-slate-600">
          {errorMessage(error, 'Não foi possível carregar os pagamentos.')}
        </Card>
      );
    }
    if (payments.length === 0) {
      return <Card className="p-8 text-center text-sm text-slate-600">Nenhum pagamento ainda.</Card>;
    }
    return <div className="space-y-4">{payments.map(renderPayment)}</div>;
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">Pagamentos e notas</h1>
        <Link to="/planos">
          <Button variant="outline">Ver planos</Button>
        </Link>
      </header>
      <PlanTermNotice subscription={myPlan?.subscription} isOwner={myPlan?.organization?.memberRole === 'owner'} />
      {renderContent()}
    </div>
  );
};
