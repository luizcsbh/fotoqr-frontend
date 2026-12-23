import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarClock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { billingService } from '../../services/billing.service';
import { AccountSubscription } from '../../types';
import { formatDay } from '../../utils/billing';

/** Until when the trial or the paid plan is valid, and how to continue. Nothing for plans without an end. */
export const PlanTermNotice: React.FC<{ subscription?: AccountSubscription; isOwner: boolean }> = ({ subscription, isOwner }) => {
  const { data: config } = useQuery({ queryKey: ['billingConfig'], queryFn: billingService.getConfig });
  if (!subscription?.currentPeriodEnd) return null;

  const { status, planName, planSlug, currentPeriodEnd, renewable } = subscription;
  const isOver = status === 'past_due';
  const isTrial = status === 'trialing';
  const canPay = (config?.methods.length ?? 0) > 0;
  const isUrgent = isOver || renewable;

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
          {isOver ? (
            <>
              <strong>{planName}</strong> terminou em {formatDay(currentPeriodEnd)}. Sua conta segue os limites do plano gratuito; suas fotos e
              eventos não foram apagados.
            </>
          ) : (
            <>
              {isTrial ? 'Teste do plano ' : 'Plano '}
              <strong>{planName}</strong> válido até {formatDay(currentPeriodEnd)}.{!isTrial && ' A renovação não é automática.'}
            </>
          )}
          {isUrgent && config && !canPay && ' Para continuar com ele, fale com a equipe FotoQR.'}
        </span>
      </p>
      {isOwner && canPay && (isUrgent || isTrial) && (
        <Link to={`/planos/${planSlug}/pagamento`} className="shrink-0 font-bold text-brand-700 underline underline-offset-2">
          {isTrial || (isOver && !renewable) ? 'Contratar' : 'Renovar por mais um período'}
        </Link>
      )}
    </div>
  );
};
