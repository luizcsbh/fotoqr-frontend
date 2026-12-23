import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { AccountRow, AccountSection } from '../components/Account/AccountLayout';
import { CancelSubscriptionModal } from '../components/Account/CancelSubscriptionModal';
import { ChangePlanModal } from '../components/Account/ChangePlanModal';
import { PaymentHistory } from '../components/Account/PaymentHistory';
import { Badge } from '../components/UI/Badge';
import { Button } from '../components/UI/Button';
import { Card } from '../components/UI/Card';
import { useRefreshSubscription, useSubscription } from '../hooks/useSubscription';
import { billingService } from '../services/billing.service';
import { daysLeftLabel, errorMessage, formatDay, formatPlanPrice, paymentMethodLabel, SUBSCRIPTION_STATES, termLabel } from '../utils/billing';

/** /conta/assinatura — everything about the subscription: plan, payments and cancellation. */
export const BillingPage: React.FC = () => {
  const { data: subscription, isLoading, error, refetch } = useSubscription();
  const refresh = useRefreshSubscription();
  const [openModal, setOpenModal] = useState<'change' | 'cancel' | null>(null);

  const resumeMutation = useMutation({
    mutationFn: billingService.resumeSubscription,
    onSuccess: async () => {
      await refresh();
      toast.success('Cancelamento desfeito. Sua assinatura continua.');
    },
    onError: (resumeError: unknown) => toast.error(errorMessage(resumeError, 'Não foi possível desfazer o cancelamento.')),
  });

  if (isLoading) {
    return (
      <div className="space-y-8" aria-label="Carregando assinatura">
        <Card className="h-64 animate-pulse bg-slate-50" />
        <Card className="h-32 animate-pulse bg-slate-50" />
      </div>
    );
  }
  if (error || !subscription) {
    return (
      <Card className="space-y-4 text-sm text-slate-600">
        <p>{errorMessage(error, 'Não foi possível carregar a assinatura.')}</p>
        <Button size="sm" variant="secondary" onClick={() => void refetch()}>
          Tentar novamente
        </Button>
      </Card>
    );
  }

  const { id, state, plan, subscriberSince, currentPeriodEnd, canceledAt, lastPayment, actions } = subscription;
  const isFree = state === 'free';
  const isInForce = ['active', 'trialing', 'canceling'].includes(state);
  const { label, variant } = SUBSCRIPTION_STATES[state];

  return (
    <>
      <AccountSection title="Detalhes do plano">
        <Card padding="none" className="divide-y divide-slate-100">
          <div className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="text-2xl font-black text-slate-900">{plan.name}</h3>
              <Badge variant={variant}>{label}</Badge>
            </div>
            <p className="mt-1 text-lg font-bold text-slate-700">{formatPlanPrice(plan)}</p>
            {plan.description && <p className="mt-2 max-w-prose text-sm text-slate-600">{plan.description}</p>}
          </div>

          {!isFree && (
            <dl className="grid gap-x-6 gap-y-4 p-5 text-sm sm:grid-cols-2 sm:p-6">
              {[
                { term: termLabel(state), value: currentPeriodEnd ? `${formatDay(currentPeriodEnd)}${isInForce ? ` (${daysLeftLabel(currentPeriodEnd)})` : ''}` : 'Sem data de vencimento' },
                { term: state === 'trialing' ? 'Teste iniciado em' : 'Ativada em', value: subscriberSince && formatDay(subscriberSince) },
                { term: 'Cancelada em', value: canceledAt && formatDay(canceledAt) },
                { term: 'Número da assinatura', value: String(id) },
              ]
                .filter(({ value }) => value)
                .map(({ term, value }) => (
                  <div key={term}>
                    <dt className="text-xs text-slate-500">{term}</dt>
                    <dd className="mt-0.5 font-semibold text-slate-900">{value}</dd>
                  </div>
                ))}
            </dl>
          )}

          {(actions.change || actions.pay || actions.resume) && (
            <div className="flex flex-col gap-2 p-5 sm:flex-row sm:flex-wrap sm:px-6">
              {actions.resume && (
                <Button isLoading={resumeMutation.isPending} onClick={() => resumeMutation.mutate()}>
                  Desfazer cancelamento
                </Button>
              )}
              {actions.pay && !actions.resume && (
                <Link
                  to={`/planos/${plan.slug}/pagamento`}
                  className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand-600 px-4 text-sm font-medium text-white transition-colors hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
                >
                  {state === 'active' || state === 'past_due' ? 'Pagar fatura' : 'Contratar este plano'}
                </Link>
              )}
              {actions.change && (
                <Button variant="outline" onClick={() => setOpenModal('change')}>
                  Alterar plano
                </Button>
              )}
            </div>
          )}
        </Card>
      </AccountSection>

      <AccountSection title="Informações de pagamento">
        <Card padding="none" className="divide-y divide-slate-100">
          {lastPayment ? (
            <>
              <AccountRow label="Última forma de pagamento">{paymentMethodLabel(lastPayment)}</AccountRow>
              <AccountRow label={lastPayment.method === 'card' ? 'Titular' : 'Pagador'}>{lastPayment.customerName}</AccountRow>
              <AccountRow label="Pago em">{formatDay(lastPayment.paidAt)}</AccountRow>
            </>
          ) : (
            <p className="px-5 py-4 text-sm text-slate-600 sm:px-6">Nenhuma forma de pagamento foi usada ainda.</p>
          )}
          <p className="px-5 py-4 text-sm text-slate-600 sm:px-6">
            Não guardamos o seu cartão e não há cobrança automática: você escolhe a forma de pagamento a cada fatura.
          </p>
        </Card>
      </AccountSection>

      <AccountSection title="Histórico de pagamentos">
        <PaymentHistory />
      </AccountSection>

      {actions.cancel && (
        <AccountSection
          title="Cancelar assinatura"
          description={
            currentPeriodEnd
              ? `Você continua com o plano até ${formatDay(currentPeriodEnd)} e pode voltar atrás até lá.`
              : 'Seu plano não tem data de fim: o cancelamento encerra o acesso na hora.'
          }
        >
          <Button variant="secondary" onClick={() => setOpenModal('cancel')}>
            Cancelar assinatura
          </Button>
        </AccountSection>
      )}

      {openModal === 'change' && <ChangePlanModal subscription={subscription} onClose={() => setOpenModal(null)} />}
      {openModal === 'cancel' && <CancelSubscriptionModal subscription={subscription} onClose={() => setOpenModal(null)} />}
    </>
  );
};
