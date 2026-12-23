import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { useRefreshSubscription } from '../../hooks/useSubscription';
import { billingService, Subscription } from '../../services/billing.service';
import { PlanMigrationPreview, planService } from '../../services/plan.service';
import { PlanDefinition } from '../../types';
import { errorMessage, formatCents, formatDay, formatPlanPrice } from '../../utils/billing';
import { planLimits, PLAN_FEATURES } from '../../utils/planFeatures';
import { Badge } from '../UI/Badge';
import { Button } from '../UI/Button';
import { Modal } from '../UI/Modal';

const ENTERPRISE = 'company_enterprise';

/** What changes, how much and when. Nothing is done before the person confirms here. */
const Confirmation: React.FC<{ preview: PlanMigrationPreview; target: PlanDefinition; onDone: () => void; onBack: () => void }> = ({
  preview,
  target,
  onDone,
  onBack,
}) => {
  const navigate = useNavigate();
  const refresh = useRefreshSubscription();
  const isPaid = target.priceCents > 0;
  const difference = preview.toPlan.priceCents - preview.fromPlan.priceCents;

  const selectMutation = useMutation({
    mutationFn: () => planService.selectPlan(target.slug, undefined, true),
    onSuccess: async (result) => {
      await refresh();
      onDone();
      toast.success(result.message || `Plano ${target.name} ativado.`);
    },
  });

  return (
    <div className="space-y-4 text-sm text-slate-700">
      <dl className="divide-y divide-slate-100 rounded-2xl border border-slate-200">
        {[
          { label: 'Plano atual', value: `${preview.fromPlan.name}, ${formatPlanPrice(preview.fromPlan)}` },
          { label: 'Novo plano', value: `${preview.toPlan.name}, ${formatPlanPrice(preview.toPlan)}` },
          {
            label: 'Diferença',
            value: difference === 0 ? 'Mesmo valor' : `${formatCents(Math.abs(difference))} ${difference > 0 ? 'a mais' : 'a menos'}`,
          },
          { label: 'Começa', value: isPaid ? 'Assim que o pagamento for confirmado' : 'Agora' },
          { label: 'A pagar agora', value: isPaid ? `${formatCents(preview.toPlan.priceCents)}, sem cobrança proporcional` : 'Nada' },
        ].map(({ label, value }) => (
          <div key={label} className="flex items-baseline justify-between gap-4 px-4 py-3">
            <dt className="shrink-0 text-slate-500">{label}</dt>
            <dd className="text-right font-semibold text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>

      {preview.losesTermUntil && (
        <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900">
          Seu plano atual está pago até {formatDay(preview.losesTermUntil)}. Ao trocar, os dias restantes se perdem.
          {!isPaid && ' Para usar o plano até essa data, prefira cancelar a assinatura.'}
        </p>
      )}
      {preview.blockers.map((blocker) => (
        <p key={blocker.code} role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-red-800">
          {blocker.message}
        </p>
      ))}
      {preview.warnings.length > 0 && (
        <ul className="list-disc space-y-1.5 pl-5">
          {preview.warnings.map((warning) => (
            <li key={warning.code}>{warning.message}</li>
          ))}
        </ul>
      )}
      {selectMutation.error && (
        <p className="text-red-700" role="alert">
          {errorMessage(selectMutation.error, 'Não foi possível trocar de plano. Tente novamente.')}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
        <Button variant="ghost" leftIcon={<ArrowLeft className="h-4 w-4" />} disabled={selectMutation.isPending} onClick={onBack}>
          Escolher outro
        </Button>
        <Button
          disabled={!preview.allowed}
          isLoading={selectMutation.isPending}
          onClick={() => (isPaid ? navigate(`/planos/${target.slug}/pagamento`) : selectMutation.mutate())}
        >
          {isPaid ? 'Confirmar e ir para o pagamento' : 'Confirmar troca'}
        </Button>
      </div>
    </div>
  );
};

/** Choice of another plan, followed by the confirmation. */
export const ChangePlanModal: React.FC<{ subscription: Subscription; onClose: () => void }> = ({ subscription, onClose }) => {
  const [target, setTarget] = useState<PlanDefinition | null>(null);
  const { data: plans = [], isLoading, error } = useQuery({ queryKey: ['plans'], queryFn: () => planService.listPlans() });
  const { data: config } = useQuery({ queryKey: ['billingConfig'], queryFn: billingService.getConfig });
  const previewMutation = useMutation({ mutationFn: (plan: PlanDefinition) => planService.previewMigration(plan.slug) });

  const canPay = (config?.methods.length ?? 0) > 0;
  const isInForce = ['active', 'trialing', 'canceling', 'free'].includes(subscription.state);
  const currentSlug = isInForce ? subscription.plan.slug : 'personal_free';
  const currentPrice = isInForce ? subscription.plan.priceCents : 0;

  const choose = (plan: PlanDefinition) => {
    setTarget(plan);
    previewMutation.mutate(plan);
  };

  const renderPlan = (plan: PlanDefinition) => {
    const isCurrent = plan.slug === currentSlug;
    const isUnavailable = plan.slug === ENTERPRISE || (plan.priceCents > 0 && !canPay);
    return (
      <li key={plan.slug} className={`rounded-2xl border p-4 ${isCurrent ? 'border-brand-500 ring-1 ring-brand-500' : 'border-slate-200'}`}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h4 className="flex items-center gap-2 font-extrabold text-slate-900">
            {plan.name}
            {isCurrent && <Badge variant="success">Plano atual</Badge>}
          </h4>
          <span className="text-sm font-bold text-slate-900">{formatPlanPrice(plan)}</span>
        </div>
        {plan.description && <p className="mt-1 text-sm text-slate-600">{plan.description}</p>}
        <ul className="mt-3 grid gap-x-4 gap-y-1.5 text-xs text-slate-700 sm:grid-cols-2">
          {[...planLimits(plan), ...PLAN_FEATURES.filter(({ key }) => plan.features[key]).map(({ label }) => label)].map((label) => (
            <li key={label} className="flex items-start gap-1.5">
              <Check className="mt-px h-3.5 w-3.5 shrink-0 text-emerald-600" />
              {label}
            </li>
          ))}
        </ul>
        {!isCurrent && (
          <Button
            size="sm"
            variant="outline"
            className="mt-4 w-full sm:w-auto"
            disabled={isUnavailable}
            aria-label={`Mudar para o plano ${plan.name}`}
            onClick={() => choose(plan)}
          >
            {plan.slug === ENTERPRISE
              ? 'Fale com a equipe FotoQR'
              : isUnavailable
                ? 'Indisponível no momento'
                : plan.priceCents > currentPrice
                  ? 'Fazer upgrade'
                  : 'Fazer downgrade'}
          </Button>
        )}
      </li>
    );
  };

  const renderContent = () => {
    if (!target) {
      if (isLoading) return <p className="py-8 text-center text-sm text-slate-500">Carregando planos...</p>;
      if (error) return <p className="py-8 text-center text-sm text-slate-600">{errorMessage(error, 'Não foi possível carregar os planos.')}</p>;
      return (
        <>
          {config && !canPay && (
            <p className="mb-4 text-sm text-slate-600">
              A contratação de planos pagos pelo site ainda não está disponível. Para mudar para um deles, fale com a equipe FotoQR.
            </p>
          )}
          <ul className="space-y-3">{plans.map(renderPlan)}</ul>
        </>
      );
    }
    if (previewMutation.data) {
      return (
        <Confirmation
          preview={previewMutation.data}
          target={target}
          onDone={onClose}
          onBack={() => {
            previewMutation.reset();
            setTarget(null);
          }}
        />
      );
    }
    if (previewMutation.error) {
      return (
        <div className="space-y-4 py-4 text-center text-sm text-slate-600">
          <p role="alert">{errorMessage(previewMutation.error, 'Não foi possível avaliar a troca de plano.')}</p>
          <Button size="sm" variant="secondary" onClick={() => setTarget(null)}>
            Voltar aos planos
          </Button>
        </div>
      );
    }
    return <p className="py-8 text-center text-sm text-slate-500">Avaliando a troca...</p>;
  };

  return (
    <Modal isOpen onClose={onClose} title={target ? 'Confirme a troca de plano' : 'Alterar plano'} maxWidth={target ? 'lg' : '2xl'}>
      {renderContent()}
    </Modal>
  );
};
