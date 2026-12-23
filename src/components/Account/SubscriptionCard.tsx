import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSubscription } from '../../hooks/useSubscription';
import { planService } from '../../services/plan.service';
import { errorMessage, formatDay, formatMonth, formatPlanPrice, SUBSCRIPTION_STATES, termLabel } from '../../utils/billing';
import { Badge } from '../UI/Badge';
import { Card } from '../UI/Card';

/** Shown when there is no subscription in force: what can be hired, with the prices of the server. */
const AvailablePlans: React.FC = () => {
  const { data: plans = [] } = useQuery({ queryKey: ['plans'], queryFn: () => planService.listPlans() });
  const offers = plans.filter((plan) => plan.priceCents > 0);
  if (offers.length === 0) return null;
  return (
    <ul className="mt-4 divide-y divide-slate-100 border-t border-slate-100">
      {offers.map((plan) => (
        <li key={plan.slug} className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
          <span className="text-slate-700">{plan.name}</span>
          <span className="shrink-0 font-bold text-slate-900">{formatPlanPrice(plan)}</span>
        </li>
      ))}
    </ul>
  );
};

/** Summary of the subscription, with the way to the page that manages it. */
export const SubscriptionCard: React.FC = () => {
  const { data: subscription, isLoading, error } = useSubscription();

  if (isLoading) return <Card className="h-44 animate-pulse bg-slate-50" aria-label="Carregando assinatura" />;
  if (error || !subscription) {
    return <Card className="text-sm text-slate-600">{errorMessage(error, 'Não foi possível carregar a assinatura. Atualize a página.')}</Card>;
  }

  const { state, plan, subscriberSince, currentPeriodEnd } = subscription;
  const isInForce = ['active', 'trialing', 'canceling'].includes(state);

  if (!isInForce) {
    return (
      <Card padding="none">
        <div className="p-5 sm:p-6">
          <h3 className="text-lg font-extrabold text-slate-900">Você não tem uma assinatura ativa</h3>
          <p className="mt-1 text-sm text-slate-600">
            {state === 'free' || !currentPeriodEnd
              ? 'Sua conta usa o plano gratuito.'
              : `O plano ${plan.name} terminou em ${formatDay(currentPeriodEnd)}. Sua conta usa os limites do plano gratuito.`}
          </p>
          <AvailablePlans />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:px-6">
          <Link
            to="/planos"
            className="inline-flex min-h-11 items-center rounded-xl bg-brand-600 px-4 text-sm font-medium text-white transition-colors hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
          >
            Contratar um plano
          </Link>
          {state !== 'free' && (
            <Link to="/conta/assinatura" className="text-sm font-bold text-brand-700 hover:text-brand-800">
              Gerenciar assinatura
            </Link>
          )}
        </div>
      </Card>
    );
  }

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="p-5 sm:p-6">
        {subscriberSince && (
          <span className="inline-block rounded-full bg-brand-600 px-3 py-1 text-xs font-bold text-white">
            {state === 'trialing' ? 'Em teste desde ' : 'Assinante desde '}
            {formatMonth(subscriberSince)}
          </span>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2.5">
          <h3 className="text-xl font-black text-slate-900">{plan.name}</h3>
          {state !== 'active' && <Badge variant={SUBSCRIPTION_STATES[state].variant}>{SUBSCRIPTION_STATES[state].label}</Badge>}
        </div>
        <p className="mt-4 text-xs text-slate-500">{termLabel(state)}</p>
        <strong className="text-lg text-slate-900">{currentPeriodEnd ? formatDay(currentPeriodEnd) : 'Sem data de vencimento'}</strong>
      </div>
      <Link
        to="/conta/assinatura"
        className="flex items-center justify-between border-t border-slate-100 px-5 py-4 text-sm font-bold text-slate-900 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-500 sm:px-6"
      >
        Gerenciar assinatura
        <ChevronRight className="h-4 w-4 text-slate-400" />
      </Link>
    </Card>
  );
};
