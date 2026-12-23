import React, { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { billingService, PaymentStatus, PlanPayment } from '../../services/billing.service';
import { errorMessage, formatCents, formatDay, paymentMethodLabel } from '../../utils/billing';
import { Badge, BadgeVariant } from '../UI/Badge';
import { Card } from '../UI/Card';
import { Pagination } from '../UI/Pagination';

const PAYMENT_STATUS: Record<PaymentStatus, { label: string; variant: BadgeVariant }> = {
  pending: { label: 'Aguardando pagamento', variant: 'warning' },
  paid: { label: 'Pago', variant: 'success' },
  failed: { label: 'Recusado', variant: 'danger' },
  expired: { label: 'Vencido', variant: 'neutral' },
  canceled: { label: 'Cancelado', variant: 'neutral' },
};

const InvoiceLinks: React.FC<{ payment: PlanPayment }> = ({ payment }) => {
  if (!payment.hasInvoice) return <span className="text-slate-400">Não há</span>;
  const download = (format: 'pdf' | 'xml') => {
    billingService.downloadInvoice(payment.id, format).catch(() => toast.error('Não foi possível baixar a nota.'));
  };
  return (
    <span className="inline-flex gap-3">
      {(['pdf', 'xml'] as const).map((format) => (
        <button
          key={format}
          type="button"
          onClick={() => download(format)}
          aria-label={`Baixar nota de teste em ${format.toUpperCase()} de ${formatDay(payment.createdAt)}`}
          className="font-bold uppercase text-brand-700 underline underline-offset-2 hover:text-brand-800"
        >
          {format}
        </button>
      ))}
    </span>
  );
};

/** Every charge of the account, newest first. A table on large screens, a list on small ones. */
export const PaymentHistory: React.FC = () => {
  const [page, setPage] = useState(1);
  const { data, isLoading, error } = useQuery({
    queryKey: ['billingPayments', page],
    queryFn: () => billingService.listPayments(page),
    placeholderData: keepPreviousData,
    refetchInterval: (query) => (query.state.data?.items.some((item) => item.status === 'pending') ? 5000 : false),
  });

  if (isLoading) return <Card className="h-32 animate-pulse bg-slate-50" aria-label="Carregando pagamentos" />;
  if (error || !data) {
    return <Card className="text-sm text-slate-600">{errorMessage(error, 'Não foi possível carregar os pagamentos.')}</Card>;
  }
  if (data.items.length === 0) return <Card className="text-sm text-slate-600">Nenhum pagamento até agora.</Card>;

  const badge = ({ status }: PlanPayment) => <Badge variant={PAYMENT_STATUS[status].variant}>{PAYMENT_STATUS[status].label}</Badge>;
  const hasInvoices = data.items.some((payment) => payment.hasInvoice);

  return (
    <>
      <Card padding="none" className="overflow-hidden">
        <table className="hidden w-full text-left text-sm md:table">
          <thead className="border-b border-slate-200 text-xs text-slate-500">
            <tr>
              {['Data', 'Descrição', 'Valor', 'Pagamento', 'Status', 'Nota'].map((title) => (
                <th key={title} scope="col" className="px-4 py-3 font-medium first:pl-6 last:pr-6">
                  {title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.items.map((payment) => (
              <tr key={payment.id}>
                <td className="whitespace-nowrap py-3.5 pl-6 pr-4 text-slate-600 tabular-nums">{formatDay(payment.createdAt)}</td>
                <td className="px-4 py-3.5 text-slate-900">
                  Plano {payment.planName}
                  {payment.failureReason && <span className="block text-xs text-red-700">{payment.failureReason}</span>}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-slate-900 tabular-nums">{formatCents(payment.amountCents)}</td>
                <td className="px-4 py-3.5 text-slate-600">{paymentMethodLabel(payment)}</td>
                <td className="px-4 py-3.5">{badge(payment)}</td>
                <td className="py-3.5 pl-4 pr-6 text-xs">
                  <InvoiceLinks payment={payment} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <ul className="divide-y divide-slate-100 md:hidden">
          {data.items.map((payment) => (
            <li key={payment.id} className="space-y-1.5 px-5 py-4 text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-semibold text-slate-900">Plano {payment.planName}</span>
                <span className="shrink-0 font-semibold text-slate-900">{formatCents(payment.amountCents)}</span>
              </div>
              <p className="text-xs text-slate-500">
                {formatDay(payment.createdAt)}, {paymentMethodLabel(payment)}
              </p>
              {payment.failureReason && <p className="text-xs text-red-700">{payment.failureReason}</p>}
              <div className="flex items-center justify-between gap-3 text-xs">
                {badge(payment)}
                {payment.hasInvoice && <InvoiceLinks payment={payment} />}
              </div>
            </li>
          ))}
        </ul>
      </Card>
      {hasInvoices && <p className="mt-2 text-xs text-slate-500">As notas são de teste, sem valor fiscal.</p>}
      {data.totalPages > 1 && (
        <Pagination page={data.page} totalPages={data.totalPages} total={data.total} itemLabel="pagamentos" onPageChange={setPage} />
      )}
    </>
  );
};
