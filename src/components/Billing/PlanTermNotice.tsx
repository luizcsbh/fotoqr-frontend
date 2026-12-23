import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarClock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { billingService } from '../../services/billing.service';
import { planService } from '../../services/plan.service';
import { AccountSubscription } from '../../types';
import { daysLeftLabel, formatCents, formatDay } from '../../utils/billing';

/** When the customer's bill (or trial) is due, how much it is and how to pay it. */
export const PlanTermNotice: React.FC<{ subscription?: AccountSubscription; isOwner: boolean }> = ({ subscription, isOwner }) => {
  const { data: config } = useQuery({ queryKey: ['billingConfig'], queryFn: billingService.getConfig });
  const { data: plans } = useQuery({ queryKey: ['plans'], queryFn: () => planService.listPlans() });
  if (!subscription) return null;

  const { status, planName, planSlug, currentPeriodEnd, renewable, canceledAt } = subscription;
  const isOver = ['past_due', 'canceled'].includes(status) && currentPeriodEnd !== null;
  const isTrial = status === 'trialing';
  const canPay = (config?.methods.length ?? 0) > 0;
  const isUrgent = isOver || (renewable && !canceledAt);
  const price = plans?.find((plan) => plan.slug === planSlug)?.priceCents ?? 0;

  const renderText = () => {
    if (!currentPeriodEnd) {
      return (
        <>
          <strong>{planName}</strong>: {plans && price === 0 ? 'plano sem cobrança, nenhuma fatura a vencer.' : 'sem data de vencimento, nenhuma fatura em aberto.'}
        </>
      );
    }
    const day = <strong>{formatDay(currentPeriodEnd)}</strong>;
    if (isOver) {
      return (
        <>
          O plano {planName} {status === 'canceled' ? 'foi cancelado e terminou' : 'venceu'} em {day}. Sua conta segue os limites do plano gratuito; suas fotos e eventos não foram apagados.
        </>
      );
    }
    if (canceledAt) {
      return (
        <>
          Assinatura cancelada. Seu acesso ao {planName} continua até {day} ({daysLeftLabel(currentPeriodEnd)}).
        </>
      );
    }
    if (isTrial) {
      return (
        <>
          Seu teste do plano {planName} termina em {day} ({daysLeftLabel(currentPeriodEnd)}).
        </>
      );
    }
    return (
      <>
        Sua próxima fatura vence em {day} ({daysLeftLabel(currentPeriodEnd)}): {planName}
        {price > 0 && `, ${formatCents(price)}`}. A cobrança não é automática.
      </>
    );
  };

  return (
    <div
      role="status"
      className={`flex flex-col gap-3 rounded-2xl border px-5 py-4 text-sm sm:flex-row sm:items-center sm:justify-between ${
        isUrgent ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-slate-200 bg-white text-slate-700'
      }`}
    >
      <p className="flex items-start gap-2.5">
        <CalendarClock className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          {renderText()}
          {isUrgent && config && !canPay && ' Para continuar com ele, fale com a equipe FotoQR.'}
        </span>
      </p>
      {isOwner && canPay && (isUrgent || (isTrial && !canceledAt)) && (
        <Link to={`/planos/${planSlug}/pagamento`} className="shrink-0 font-bold text-brand-700 underline underline-offset-2">
          {isTrial || !renewable ? 'Contratar' : 'Pagar fatura'}
        </Link>
      )}
    </div>
  );
};
