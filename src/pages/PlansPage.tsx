import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Camera,
  Check,
  HardDrive,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { billingService } from '../services/billing.service';
import { PlanMigrationPreview, planService } from '../services/plan.service';
import { formatFileSize } from '../components/Upload/PhotoPreview';
import { PlanTermNotice } from '../components/Billing/PlanTermNotice';
import { Button } from '../components/UI/Button';
import { Modal } from '../components/UI/Modal';
import { PlanDefinition } from '../types';
import { dueLabel } from '../utils/billing';

const MB = 1024 * 1024;
const GB = 1024 * MB;
const TB = 1024 * GB;

const personalFeatures: PlanDefinition['features'] = {
  invitations: false,
  checkin: false,
  whatsappDispatch: false,
  djPlaylist: false,
  messageWall: false,
  staffLinks: false,
  reports: false,
  satisfactionSurvey: false,
  aiModeration: false,
  manualPhotoReview: false,
  hideAds: false,
};

const companyFeatures: PlanDefinition['features'] = {
  invitations: true,
  checkin: true,
  whatsappDispatch: true,
  djPlaylist: true,
  messageWall: true,
  staffLinks: true,
  reports: true,
  satisfactionSurvey: true,
  aiModeration: false,
  manualPhotoReview: true,
  hideAds: true,
};

const agencyFeatures: PlanDefinition['features'] = { ...companyFeatures };

/** Shown while the server does not answer. Without prices: only the server knows them. */
const defaultPlanCatalog: Omit<PlanDefinition, 'priceCents'>[] = [
  {
    id: 1,
    slug: 'personal_free',
    name: 'Pessoal Grátis',
    description: 'Ideal para criar um álbum QR rápido e compartilhar as fotos da festa.',
    segment: 'personal',
    billingInterval: 'free',
    storageLimitBytes: 500 * MB,
    aiCreditsMonthly: 0,
    maxActiveEvents: 1,
    maxMembers: 1,
    retentionDays: 30,
    features: personalFeatures,
  },
  {
    id: 2,
    slug: 'personal_plus',
    name: 'Pessoal Festa Plus',
    description: 'Mais espaço em nuvem, sem anúncios e com playlist para o DJ.',
    segment: 'personal',
    billingInterval: 'monthly',
    storageLimitBytes: 10 * GB,
    aiCreditsMonthly: 0,
    maxActiveEvents: 3,
    maxMembers: 1,
    retentionDays: 365,
    features: {
      ...personalFeatures,
      djPlaylist: true,
      messageWall: true,
      manualPhotoReview: true,
      hideAds: true,
    },
  },
  {
    id: 3,
    slug: 'company_pro',
    name: 'Empresa Pro',
    description: 'Para cerimonialistas, fotógrafos e produtores que organizam eventos.',
    segment: 'company',
    billingInterval: 'monthly',
    storageLimitBytes: 50 * GB,
    aiCreditsMonthly: 0,
    maxActiveEvents: 8,
    maxMembers: 3,
    retentionDays: null,
    features: companyFeatures,
  },
  {
    id: 4,
    slug: 'company_agency',
    name: 'Agência & Casa de Eventos',
    description: 'Mais espaço, eventos e colaboradores para equipes em crescimento.',
    segment: 'company',
    billingInterval: 'monthly',
    storageLimitBytes: 250 * GB,
    aiCreditsMonthly: 0,
    maxActiveEvents: 30,
    maxMembers: 12,
    retentionDays: 730,
    features: agencyFeatures,
  },
  {
    id: 5,
    slug: 'company_enterprise',
    name: 'Enterprise',
    description: 'Armazenamento dedicado, eventos ilimitados e recursos personalizados.',
    segment: 'company',
    billingInterval: 'monthly',
    storageLimitBytes: TB,
    aiCreditsMonthly: 0,
    maxActiveEvents: null,
    maxMembers: null,
    retentionDays: null,
    features: agencyFeatures,
  },
];

export const PlansPage: React.FC = () => {
  const { isAuthenticated, refreshUser } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [migrationPreview, setMigrationPreview] = useState<PlanMigrationPreview | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);

  const {
    data: plans = [],
    isLoading: isLoadingPlans,
    isError: isPlansError,
    refetch: refetchPlans,
  } = useQuery({
    queryKey: ['plans'],
    queryFn: () => planService.listPlans(),
  });

  const { data: myPlan, refetch: refetchMyPlan } = useQuery({
    queryKey: ['myPlan'],
    queryFn: () => planService.getMyPlan(),
    enabled: isAuthenticated,
  });

  // Paid plans go through the payment page; with no payment gateway they cannot be hired on the site
  const { data: billingConfig, isLoading: isLoadingBilling } = useQuery({
    queryKey: ['billingConfig'],
    queryFn: billingService.getConfig,
  });
  const isPaymentEnabled = (billingConfig?.methods.length ?? 0) > 0;

  const due = dueLabel(myPlan?.subscription);
  const isOwner = myPlan?.organization?.memberRole === 'owner';

  const selectPlanMutation = useMutation({
    mutationFn: ({ slug, acceptPolicy }: { slug: string; acceptPolicy: boolean }) =>
      planService.selectPlan(slug, undefined, acceptPolicy),
    onSuccess: async (res) => {
      setMigrationPreview(null);
      await refreshUser();
      await refetchMyPlan();
      queryClient.invalidateQueries({ queryKey: ['events'] });
      const parts = [res.message || `Plano "${res.context.plan.name}" ativado!`];
      if (res.migration.eventsPaused > 0) {
        parts.push(`${res.migration.eventsPaused} evento(s) excedente(s) pausado(s).`);
      }
      if (res.migration.membersRemoved > 0) {
        parts.push(`${res.migration.membersRemoved} membro(s) excedente(s) removido(s).`);
      }
      toast.success(parts.join(' '));
    },
    onError: (err: unknown) => {
      const error = err as { message?: string };
      toast.error(error?.message || 'Não foi possível concluir a migração de plano.');
    },
  });

  const handleChoosePlan = async (planSlug: string) => {
    if (!isAuthenticated) {
      toast.error('Entre na sua conta para escolher um plano.');
      return;
    }
    setIsLoadingPreview(true);
    try {
      const preview = await planService.previewMigration(planSlug);
      setMigrationPreview(preview);
    } catch (err: unknown) {
      const error = err as { message?: string };
      toast.error(error?.message || 'Não foi possível avaliar a migração de plano.');
    } finally {
      setIsLoadingPreview(false);
    }
  };

  const checkoutPath = (plan: PlanDefinition) => `/planos/${plan.slug}/pagamento`;

  const displayedPlans = isPlansError && plans.length === 0 ? defaultPlanCatalog.map((plan) => ({ ...plan, priceCents: 0 })) : plans;
  const displayedPersonalPlans = displayedPlans.filter((p) => p.segment === 'personal');
  const displayedCompanyPlans = displayedPlans.filter((p) => p.segment === 'company');
  const isUsingDefaultCatalog = isPlansError && plans.length === 0;

  const renderFeatureLine = (ok: boolean, label: string) => (
    <li className={`flex items-center gap-2 text-xs ${ok ? 'text-slate-700' : 'text-slate-400 line-through'}`}>
      {ok ? (
        <Check className="w-4 h-4 text-emerald-600 shrink-0" />
      ) : (
        <X className="w-4 h-4 text-slate-300 shrink-0" />
      )}
      <span>{label}</span>
    </li>
  );

  const renderPlanCard = (plan: PlanDefinition) => {
    const isCurrent = myPlan?.plan?.slug === plan.slug;
    const isCompanyPlan = plan.segment === 'company';
    const isEnterprise = plan.slug === 'company_enterprise';
    const requiresPayment = isPaymentEnabled && plan.priceCents > 0;
    const isUnavailable = !isPaymentEnabled && plan.priceCents > 0;
    const isTrial = isCurrent && myPlan?.subscription?.status === 'trialing';
    // Once the term is over the plan in use is the free one, but the bill is of the plan subscribed to
    const isSubscribed = myPlan?.subscription?.planSlug === plan.slug;
    const isRenewable = isCurrent && myPlan?.subscription?.renewable === true;

    return (
      <div
        key={plan.id}
        className={`rounded-3xl border p-6 flex flex-col justify-between bg-white transition-all ${
          isCurrent
            ? isCompanyPlan
              ? 'border-indigo-500 ring-2 ring-indigo-500/20 shadow-md'
              : 'border-brand-500 ring-2 ring-brand-500/20 shadow-md'
            : 'border-slate-200/80 shadow-xs'
        }`}
      >
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <span
              className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                isCompanyPlan ? 'bg-indigo-50 text-indigo-700' : 'bg-brand-50 text-brand-700'
              }`}
            >
              {isCompanyPlan ? 'Empresa' : 'Pessoal'}
            </span>
            {isCurrent && (
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                Plano atual
              </span>
            )}
          </div>

          <h3 className="text-lg font-extrabold text-slate-900">{plan.name}</h3>
          {isSubscribed && due && <p className="mt-1 text-xs font-bold text-slate-700">{due}</p>}
          {plan.description && (
            <p className="text-xs text-slate-500 mt-2 leading-relaxed">{plan.description}</p>
          )}

          {/* Plan quota highlights */}
          <div className="mt-4 space-y-2 rounded-2xl bg-slate-50 p-3.5 border border-slate-100">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                <HardDrive className="w-3.5 h-3.5 text-brand-600" />
                Armazenamento
              </span>
              <span className="font-extrabold text-slate-900">{formatFileSize(plan.storageLimitBytes)}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">Eventos ativos</span>
              <span className="font-bold text-slate-900">
                {plan.maxActiveEvents !== null ? `Até ${plan.maxActiveEvents}` : 'Ilimitados'}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">Equipe</span>
              <span className="font-bold text-slate-900">
                {plan.maxMembers !== null ? `${plan.maxMembers} usuário(s)` : 'Ilimitada'}
              </span>
            </div>
          </div>

          <ul className="mt-4 space-y-2">
            {renderFeatureLine(true, 'Upload via QR Code + Galeria + Telão')}
            {renderFeatureLine(plan.features.messageWall, 'Mural de recados')}
            {renderFeatureLine(plan.features.manualPhotoReview, 'Aprovação manual das fotos')}
            {renderFeatureLine(plan.features.djPlaylist, 'Playlist do DJ')}
            {renderFeatureLine(plan.features.invitations, 'Convites digitais + Lista de convidados')}
            {renderFeatureLine(plan.features.checkin, 'Portaria QR + Leitores exclusivos')}
            {renderFeatureLine(plan.features.reports, 'Métricas empresariais, relatórios XLSX / CSV e mala direta')}
            {renderFeatureLine(plan.features.satisfactionSurvey, 'Pesquisa de satisfação pós-evento')}
            {renderFeatureLine(plan.features.hideAds, 'Sem anúncios (AdSense desativado)')}
          </ul>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-100">
          {!isAuthenticated ? (
            <Link
              to={`/login?mode=register${isCompanyPlan ? '&type=company' : ''}${isEnterprise ? '' : `&plan=${plan.slug}`}`}
              state={requiresPayment ? { from: { pathname: checkoutPath(plan) } } : undefined}
              className="block"
            >
              <Button variant={isCompanyPlan ? 'primary' : 'outline'} className="w-full" size="sm">
                {requiresPayment ? 'Contratar este plano' : 'Criar conta'}
              </Button>
            </Link>
          ) : isCurrent && !((isTrial || isRenewable) && requiresPayment) ? (
            <Button variant="secondary" className="w-full" size="sm" disabled>
              Plano em uso
            </Button>
          ) : (
            <Button
              variant={isCompanyPlan ? 'primary' : 'outline'}
              className="w-full"
              size="sm"
              disabled={!isOwner || isLoadingPreview || isLoadingBilling || isPlansError || isUnavailable}
              isLoading={isLoadingPreview}
              onClick={() => (requiresPayment ? navigate(checkoutPath(plan)) : handleChoosePlan(plan.slug))}
            >
              {isPlansError || (isUnavailable && !isLoadingBilling) ? 'Indisponível no momento' : !isOwner ? 'Somente proprietário' : isTrial ? 'Contratar este plano' : isRenewable ? 'Renovar este plano' : 'Escolher este plano'}
            </Button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <header className="relative isolate overflow-hidden rounded-[2rem] border border-indigo-100 bg-gradient-to-br from-white via-indigo-50/80 to-emerald-50/80 px-6 py-10 text-center shadow-sm sm:px-12 sm:py-14">
        <div className="absolute -right-20 -top-24 -z-10 h-64 w-64 rounded-full bg-brand-200/30 blur-3xl" />
        <div className="absolute -bottom-28 -left-20 -z-10 h-64 w-64 rounded-full bg-emerald-200/40 blur-3xl" />
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white/80 px-3 py-1.5 text-xs font-bold text-indigo-700">
          <Sparkles className="h-4 w-4" />
          PLANOS FOTOQREVENTOS
        </div>
        <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">Planos</h1>
        <p className="mx-auto mt-2 max-w-2xl text-sm leading-6 text-slate-600">
          Compare armazenamento, eventos ativos, equipe e recursos para escolher o plano ideal para sua festa ou empresa.
        </p>
        {isPaymentEnabled && isAuthenticated && (
          <Link to="/dashboard/cobrancas" className="mt-3 inline-block text-sm font-bold text-brand-700 underline underline-offset-2">
            Ver pagamentos e notas
          </Link>
        )}
      </header>

      {isAuthenticated && <PlanTermNotice subscription={myPlan?.subscription} isOwner={isOwner} />}

      {isAuthenticated && !isLoadingBilling && !isPaymentEnabled && !isPlansError && (
        <p role="status" className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900">
          A contratação de planos pagos pelo site ainda não está disponível. Para mudar para um deles, fale com a equipe FotoQR.
        </p>
      )}

      {isPlansError && (
        <div role="alert" className="flex flex-col items-start gap-4 rounded-3xl border border-amber-200 bg-amber-50 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-extrabold text-amber-950">
              {isUsingDefaultCatalog ? 'Exibindo os planos padrão do sistema.' : 'Não foi possível atualizar o catálogo.'}
            </h2>
            <p className="mt-1 text-sm text-amber-800">
              {isUsingDefaultCatalog
                ? 'A conexão com o servidor está indisponível. Os recursos são apenas referência; confirme os planos e preços quando a conexão voltar.'
                : 'Os valores exibidos podem estar desatualizados. Tente novamente em instantes.'}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => void refetchPlans()}>
            Tentar novamente
          </Button>
        </div>
      )}

      {isLoadingPlans ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-80 bg-white rounded-3xl border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : displayedPlans.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white px-6 py-10 text-center">
          <h2 className="font-extrabold text-slate-900">Nenhum plano disponível no momento.</h2>
          <p className="mt-2 text-sm text-slate-500">Volte em breve para conferir as opções.</p>
        </div>
      ) : (
        <>
          <section className="space-y-5">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                <Camera className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">Para comemorações pessoais</h2>
                <p className="mt-1 text-sm text-slate-500">Compartilhe fotos e crie lembranças com seus convidados.</p>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {displayedPersonalPlans.map(renderPlanCard)}
            </div>
          </section>

          <section className="space-y-5">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">Para profissionais e empresas de eventos</h2>
                <p className="mt-1 text-sm text-slate-500">Convites, portaria, equipe e ferramentas para organizar vários eventos.</p>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {displayedCompanyPlans.map(renderPlanCard)}
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
            <h2 className="text-xl font-extrabold text-slate-900">Dúvidas sobre os planos?</h2>
            <div className="mt-5 grid gap-5 md:grid-cols-3">
              <div>
                <h3 className="text-sm font-bold text-slate-800">Posso começar grátis?</h3>
                <p className="mt-1.5 text-sm leading-6 text-slate-600">
                  Sim. O plano Pessoal Grátis inclui um evento ativo e 500 MB de armazenamento.
                </p>
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800">Posso trocar de plano depois?</h3>
                <p className="mt-1.5 text-sm leading-6 text-slate-600">
                  {isPaymentEnabled
                    ? 'Sim. Você pode comparar e alterar seu plano a qualquer momento pela página de planos da sua conta.'
                    : 'Sim. Por enquanto, a mudança para um plano pago é feita pela equipe FotoQR.'}
                </p>
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800">Qual é a diferença entre pessoal e empresa?</h3>
                <p className="mt-1.5 text-sm leading-6 text-slate-600">
                  Os planos pessoais atendem comemorações individuais. Os empresariais incluem recursos para equipes e operação de eventos.
                </p>
              </div>
            </div>
          </section>
        </>
      )}

      {/* Plan Migration Confirmation Modal */}
      <Modal
        isOpen={migrationPreview !== null}
        onClose={() => !selectPlanMutation.isPending && setMigrationPreview(null)}
        maxWidth="md"
        title={
          migrationPreview
            ? `Migrar: ${migrationPreview.fromPlan.name} → ${migrationPreview.toPlan.name}`
            : 'Migração de Plano'
        }
        description="Revise os efeitos da política de migração antes de confirmar a alteração."
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setMigrationPreview(null)}
              disabled={selectPlanMutation.isPending}
            >
              Cancelar
            </Button>
            <Button
              variant={migrationPreview?.direction === 'downgrade' ? 'danger' : 'primary'}
              size="sm"
              disabled={!migrationPreview?.allowed || selectPlanMutation.isPending}
              isLoading={selectPlanMutation.isPending}
              onClick={() => {
                if (!migrationPreview) return;
                selectPlanMutation.mutate({
                  slug: migrationPreview.toPlan.slug,
                  acceptPolicy: true,
                });
              }}
            >
              Confirmar Migração
            </Button>
          </>
        }
      >
        {migrationPreview && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-3.5 border border-slate-200/70 text-xs">
              <div>
                <div className="text-slate-400 font-semibold uppercase text-[10px]">Plano atual</div>
                <div className="font-bold text-slate-900 mt-0.5">{migrationPreview.fromPlan.name}</div>
                <div className="text-slate-500 mt-1">
                  Storage: {formatFileSize(migrationPreview.fromPlan.storageLimitBytes)}
                </div>
              </div>
              <div className="border-l border-slate-200 pl-3">
                <div className="text-indigo-600 font-semibold uppercase text-[10px] inline-flex items-center gap-1">
                  <ArrowRight className="w-3 h-3" />
                  Novo plano
                </div>
                <div className="font-bold text-slate-900 mt-0.5">{migrationPreview.toPlan.name}</div>
                <div className="text-slate-600 mt-1">
                  Storage: {formatFileSize(migrationPreview.toPlan.storageLimitBytes)}
                </div>
              </div>
            </div>

            {migrationPreview.blockers.length > 0 && (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-3.5 space-y-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-red-800">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  Migração bloqueada pela política
                </div>
                {migrationPreview.blockers.map((b) => (
                  <p key={b.code} className="text-xs text-red-700 leading-relaxed">
                    {b.message}
                  </p>
                ))}
              </div>
            )}

            {migrationPreview.warnings.length > 0 && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 space-y-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-amber-800">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  Impactos desta migração
                </div>
                <ul className="space-y-1.5 list-disc list-inside text-xs text-amber-800">
                  {migrationPreview.warnings.map((w) => (
                    <li key={w.code}>{w.message}</li>
                  ))}
                </ul>
              </div>
            )}

            {migrationPreview.allowed && migrationPreview.warnings.length === 0 && (
              <p className="text-xs text-slate-600">
                Sua conta atende a todos os requisitos. O novo plano e as cotas serão aplicados imediatamente.
              </p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
