import React from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FlaskConical } from 'lucide-react';
import toast from 'react-hot-toast';
import { InvoiceDownloads } from '../components/Billing/InvoiceDownloads';
import { Badge, BadgeVariant } from '../components/UI/Badge';
import { Button } from '../components/UI/Button';
import { Card } from '../components/UI/Card';
import { useAuth } from '../hooks/useAuth';
import { billingService, PaymentStatus, SimulatedInvoice, SimulatedPayment } from '../services/billing.service';
import { errorMessage, formatCents, PAYMENT_METHOD_LABELS } from '../utils/billing';

const PAYMENT_STATUS: Record<PaymentStatus, { label: string; variant: BadgeVariant }> = {
  pending: { label: 'Aguardando pagamento', variant: 'warning' },
  paid: { label: 'Pago', variant: 'success' },
  failed: { label: 'Recusado', variant: 'danger' },
  expired: { label: 'Vencido', variant: 'neutral' },
  canceled: { label: 'Substituído', variant: 'neutral' },
  refunded: { label: 'Estornado', variant: 'info' },
};

const INVOICE_STATUS: Record<SimulatedInvoice['status'], { label: string; variant: BadgeVariant }> = {
  issued: { label: 'Autorizada', variant: 'success' },
  rejected: { label: 'Rejeitada', variant: 'danger' },
  canceled: { label: 'Cancelada', variant: 'neutral' },
};

type Action = { label: string; run: () => Promise<unknown>; success: string };

export const BillingPage: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isOwner = user?.organization?.memberRole === 'owner';

  const { data: config, isLoading: isLoadingConfig } = useQuery({
    queryKey: ['billingConfig'],
    queryFn: billingService.getConfig,
  });
  const {
    data: payments = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ['billingPayments'],
    queryFn: billingService.listPayments,
    enabled: config?.simulatorEnabled === true,
  });

  const actionMutation = useMutation({
    mutationFn: (action: Action) => action.run(),
    onSuccess: (_result, action) => {
      toast.success(action.success);
      void queryClient.invalidateQueries({ queryKey: ['billingPayments'] });
    },
    onError: (err: unknown) => toast.error(errorMessage(err, 'Não foi possível concluir a simulação.')),
  });

  const renderAction = (action: Action) => (
    <Button
      size="sm"
      variant="outline"
      disabled={actionMutation.isPending}
      onClick={() => actionMutation.mutate(action)}
    >
      {action.label}
    </Button>
  );

  const renderInvoice = (invoice: SimulatedInvoice) => (
    <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
      <div className="flex flex-wrap items-center gap-2 text-sm text-slate-700">
        <strong>Nota simulada nº {invoice.id}</strong>
        <Badge variant={INVOICE_STATUS[invoice.status].variant}>{INVOICE_STATUS[invoice.status].label}</Badge>
      </div>
      <p className="text-xs text-slate-500">
        {invoice.customerName}, {invoice.customerDocument}. ISS ilustrativo de {formatCents(invoice.issAmountCents)}.
      </p>
      {invoice.status === 'rejected' ? (
        <div className="space-y-2">
          <p className="text-sm text-red-700">{invoice.rejectionReason}</p>
          {isOwner &&
            renderAction({
              label: 'Reemitir nota',
              run: () => billingService.reissueInvoice(invoice.id),
              success: 'Nota simulada reemitida.',
            })}
        </div>
      ) : (
        <InvoiceDownloads invoiceId={invoice.id} />
      )}
    </div>
  );

  const renderPayment = (payment: SimulatedPayment) => (
    <Card key={payment.id} className="p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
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
        </div>
        {isOwner &&
          payment.status === 'paid' &&
          renderAction({
            label: 'Simular estorno',
            run: () => billingService.refund(payment.id),
            success: 'Pagamento estornado e nota cancelada. O plano ativo não mudou.',
          })}
      </div>
      {payment.invoice && renderInvoice(payment.invoice)}
    </Card>
  );

  const renderContent = () => {
    if (isLoadingConfig || isLoading) {
      return <p className="p-8 text-center text-sm text-slate-500">Carregando pagamentos...</p>;
    }
    if (!config?.simulatorEnabled) {
      return <Card className="p-8 text-center text-sm text-slate-600">O simulador de pagamentos está desativado.</Card>;
    }
    if (error) {
      return (
        <Card className="p-8 text-center text-sm text-slate-600">
          {errorMessage(error, 'Não foi possível carregar os pagamentos.')}
        </Card>
      );
    }
    if (payments.length === 0) {
      return (
        <Card className="p-8 text-center text-sm text-slate-600">
          Nenhum pagamento simulado ainda. Escolha um plano pago para começar.
        </Card>
      );
    }
    return <div className="space-y-4">{payments.map(renderPayment)}</div>;
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">Pagamentos e notas</h1>
          <p className="mt-2 flex items-center gap-2 text-sm text-amber-800">
            <FlaskConical className="h-4 w-4 shrink-0" />
            Simulação: nada é cobrado e as notas não têm valor fiscal.
          </p>
        </div>
        <Link to="/planos">
          <Button variant="outline">Ver planos</Button>
        </Link>
      </header>
      {renderContent()}
    </div>
  );
};
