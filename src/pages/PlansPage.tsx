import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Camera,
  Check,
  HardDrive,
  Info,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { PlanMigrationPreview, planService } from '../services/plan.service';
import { formatFileSize } from '../components/Upload/PhotoPreview';
import { Button } from '../components/UI/Button';
import { Modal } from '../components/UI/Modal';
import { PlanDefinition } from '../types';

function formatPrice(cents: number, interval: string): string {
  if (cents <= 0 && interval === 'free') return 'Grátis';
  if (cents <= 0) return 'Sob consulta';
  const brl = (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  if (interval === 'one_time') return `${brl} / evento`;
  if (interval === 'yearly') return `${brl} / ano`;
  return `${brl} / mês`;
}

export const PlansPage: React.FC = () => {
  const { user, isAuthenticated, refreshUser } = useAuth();
  const queryClient = useQueryClient();
  const [companyName, setCompanyName] = useState(user?.organization?.name || '');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState<'admin' | 'operator'>('operator');
  const [migrationPreview, setMigrationPreview] = useState<PlanMigrationPreview | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);

  const { data: plans = [], isLoading: isLoadingPlans } = useQuery({
    queryKey: ['plans'],
    queryFn: () => planService.listPlans(),
  });

  const { data: myPlan, refetch: refetchMyPlan } = useQuery({
    queryKey: ['myPlan'],
    queryFn: () => planService.getMyPlan(),
    enabled: isAuthenticated,
  });

  const isCompany = myPlan?.accountType === 'company';
  const isOwner = myPlan?.organization?.memberRole === 'owner';

  const { data: teamData, refetch: refetchTeam } = useQuery({
    queryKey: ['orgMembers'],
    queryFn: () => planService.listMembers(),
    enabled: isAuthenticated && isCompany,
  });

  const selectPlanMutation = useMutation({
    mutationFn: ({ slug, acceptPolicy }: { slug: string; acceptPolicy: boolean }) =>
      planService.selectPlan(slug, companyName, acceptPolicy),
    onSuccess: async (res) => {
      setMigrationPreview(null);
      await refreshUser();
      await refetchMyPlan();
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['orgMembers'] });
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

  const addMemberMutation = useMutation({
    mutationFn: () => planService.addMember(memberEmail, memberRole),
    onSuccess: () => {
      setMemberEmail('');
      void refetchTeam();
      toast.success('Colaborador adicionado à equipe!');
    },
    onError: (err: unknown) => {
      const error = err as { message?: string };
      toast.error(error?.message || 'Não foi possível adicionar o colaborador.');
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: (memberId: number) => planService.removeMember(memberId),
    onSuccess: () => {
      void refetchTeam();
      toast.success('Membro removido.');
    },
    onError: (err: unknown) => {
      const error = err as { message?: string };
      toast.error(error?.message || 'Não foi possível remover o membro.');
    },
  });

  const personalPlans = plans.filter((p) => p.segment === 'personal');
  const companyPlans = plans.filter((p) => p.segment === 'company');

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
          <div className="text-2xl font-black text-slate-900 mt-2">
            {formatPrice(plan.priceCents, plan.billingInterval)}
          </div>
          {plan.description && (
            <p className="text-xs text-slate-500 mt-2 leading-relaxed">{plan.description}</p>
          )}

          {/* Storage & AI Quota Highlights */}
          <div className="mt-4 space-y-2 rounded-2xl bg-slate-50 p-3.5 border border-slate-100">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                <HardDrive className="w-3.5 h-3.5 text-brand-600" />
                Armazenamento
              </span>
              <span className="font-extrabold text-slate-900">{formatFileSize(plan.storageLimitBytes)}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                Moderação com IA
              </span>
              <span className="font-extrabold text-slate-900">
                {plan.features.aiModeration
                  ? `${plan.aiCreditsMonthly.toLocaleString('pt-BR')} fotos/mês`
                  : 'Não incluída'}
              </span>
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
            {renderFeatureLine(plan.features.aiModeration, 'Moderação automática por IA (Sightengine)')}
            {renderFeatureLine(plan.features.djPlaylist, 'Playlist do DJ')}
            {renderFeatureLine(plan.features.invitations, 'Convites digitais + Lista de convidados')}
            {renderFeatureLine(plan.features.checkin, 'Portaria QR + Leitores exclusivos')}
            {renderFeatureLine(plan.features.reports, 'Relatórios XLSX / CSV')}
            {renderFeatureLine(plan.features.hideAds, 'Sem anúncios (AdSense desativado)')}
            {renderFeatureLine(plan.features.whiteLabel, 'White-label')}
          </ul>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-100">
          {!isAuthenticated ? (
            <Link to={`/login?mode=register`} className="block">
              <Button variant={isCompanyPlan ? 'primary' : 'outline'} className="w-full" size="sm">
                Criar conta
              </Button>
            </Link>
          ) : isCurrent ? (
            <Button variant="secondary" className="w-full" size="sm" disabled>
              Plano em uso
            </Button>
          ) : isEnterprise ? (
            <Button variant="outline" className="w-full" size="sm" disabled>
              Contratação sob consulta
            </Button>
          ) : (
            <Button
              variant={isCompanyPlan ? 'primary' : 'outline'}
              className="w-full"
              size="sm"
              disabled={!isOwner || isLoadingPreview}
              isLoading={isLoadingPreview}
              onClick={() => handleChoosePlan(plan.slug)}
            >
              {isOwner ? 'Escolher este plano' : 'Somente proprietário'}
            </Button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Planos, Armazenamento & Cotas de IA
          </h1>
          <p className="text-sm text-slate-500 mt-1 max-w-2xl">
            Escolha livremente entre planos Pessoais (para compartilhar fotos sem complexidade) ou planos para Empresas de Eventos (com convites, portaria, equipe e moderação automática por IA embutida no preço).
          </p>
        </div>
      </div>

      {/* Authenticated Account Status & Segment Info */}
      {isAuthenticated && myPlan && (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-lg font-extrabold text-slate-900">{myPlan.organization.name}</span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    isCompany ? 'bg-indigo-50 text-indigo-700' : 'bg-brand-50 text-brand-700'
                  }`}
                >
                  {isCompany ? 'Empresa de Eventos' : 'Uso Pessoal'}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
                  {myPlan.plan.name}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Eventos ativos: {myPlan.usage.activeEventsCount}
                {myPlan.usage.maxActiveEvents !== null ? ` de ${myPlan.usage.maxActiveEvents}` : ' (ilimitados)'}
                {' · '}Armazenamento: {formatFileSize(myPlan.usage.storageBytesUsed)} de{' '}
                {formatFileSize(myPlan.usage.storageLimitBytes)}
                {myPlan.plan.features.aiModeration
                  ? ` · IA este mês: ${myPlan.usage.aiCreditsUsed.toLocaleString('pt-BR')} de ${myPlan.usage.aiCreditsLimit.toLocaleString('pt-BR')} análises`
                  : ' · Moderação com IA: exclusiva nos planos Empresa'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isOwner && (
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Nome da empresa (ao migrar p/ Empresa)"
                  className="h-9 px-3 rounded-xl border border-slate-300 text-xs text-slate-900"
                />
              )}
              <Button
                size="sm"
                variant="ghost"
                onClick={async () => {
                  await planService.recalculateUsage();
                  await refetchMyPlan();
                  await refreshUser();
                  toast.success('Consumo recalculado.');
                }}
                leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              >
                Recalcular
              </Button>
            </div>
          </div>

          {/* Company Team Management */}
          {isCompany && (
            <div className="pt-5 border-t border-slate-100 space-y-4">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Users className="w-4 h-4 text-indigo-600" />
                  Equipe da Empresa
                </h2>
                <p className="text-xs text-slate-500">
                  Adicione administradores ou operadores de portaria ao seu workspace ({teamData?.members.length ?? 1}
                  {teamData?.maxMembers !== null ? ` / ${teamData?.maxMembers}` : ''} membro(s)).
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="email"
                  value={memberEmail}
                  onChange={(e) => setMemberEmail(e.target.value)}
                  placeholder="E-mail do colaborador já cadastrado"
                  className="h-10 flex-1 rounded-xl border border-slate-300 px-3 text-sm"
                />
                <select
                  value={memberRole}
                  onChange={(e) => setMemberRole(e.target.value as 'admin' | 'operator')}
                  className="h-10 rounded-xl border border-slate-300 px-3 text-sm bg-white"
                >
                  <option value="operator">Operador (Portaria/Leitor)</option>
                  <option value="admin">Administrador (Eventos & Convites)</option>
                </select>
                <Button
                  size="sm"
                  isLoading={addMemberMutation.isPending}
                  disabled={!memberEmail.trim()}
                  onClick={() => addMemberMutation.mutate()}
                  leftIcon={<UserPlus className="w-4 h-4" />}
                >
                  Adicionar
                </Button>
              </div>

              {teamData && teamData.members.length > 0 && (
                <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 overflow-hidden">
                  {teamData.members.map((m) => (
                    <li key={m.id} className="px-4 py-3 flex items-center justify-between gap-3 bg-slate-50/40">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{m.name}</div>
                        <div className="text-xs text-slate-500">
                          {m.email} ·{' '}
                          <span className="font-semibold text-indigo-700">
                            {m.role === 'owner' ? 'Proprietário' : m.role === 'admin' ? 'Administrador' : 'Operador'}
                          </span>
                        </div>
                      </div>
                      {m.role !== 'owner' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeMemberMutation.mutate(m.id)}
                          className="text-red-600 hover:bg-red-50"
                          leftIcon={<Trash2 className="w-4 h-4" />}
                        >
                          Remover
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      {isLoadingPlans ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-80 bg-white rounded-3xl border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <Camera className="w-5 h-5 text-brand-600" />
              <h2 className="text-xl font-extrabold text-slate-900">
                Segmento 1: Uso Pessoal (Compartilhar Fotos)
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {personalPlans.map(renderPlanCard)}
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-indigo-600" />
              <h2 className="text-xl font-extrabold text-slate-900">
                Segmento 2: Empresas de Eventos, Cerimoniais & Agências (com IA Embutida)
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {companyPlans.map(renderPlanCard)}
            </div>
          </section>
        </>
      )}

      {/* Migration Policy Summary */}
      <section className="rounded-3xl border border-slate-200/80 bg-slate-50/70 p-6 space-y-3">
        <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
          <Info className="w-4 h-4 text-brand-600" />
          Política de Migração entre Planos
        </h2>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-slate-600">
          <li className="flex items-start gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              <strong>Armazenamento:</strong> downgrades só são permitidos quando o espaço ocupado cabe na cota do plano de destino (sem apagar fotos automaticamente).
            </span>
          </li>
          <li className="flex items-start gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              <strong>Eventos ativos excedentes:</strong> ao migrar para um plano com limite menor, os eventos mais antigos acima da cota são pausados automaticamente (suas fotos continuam salvas).
            </span>
          </li>
          <li className="flex items-start gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              <strong>Cota de IA no ciclo:</strong> créditos de IA já consumidos no mês permanecem contabilizados ao trocar de plano dentro do mesmo mês.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              <strong>Moderação com IA & Equipe:</strong> ao migrar de Empresa para Pessoal, a IA e os módulos corporativos são desativados e colaboradores extras perdem acesso ao workspace.
            </span>
          </li>
        </ul>
      </section>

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
                <div className="text-slate-500">
                  IA: {migrationPreview.fromPlan.aiCreditsLimit > 0 ? `${migrationPreview.fromPlan.aiCreditsLimit.toLocaleString('pt-BR')}/mês` : 'Não incluída'}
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
                <div className="text-slate-600">
                  IA: {migrationPreview.toPlan.aiCreditsLimit > 0 ? `${migrationPreview.toPlan.aiCreditsLimit.toLocaleString('pt-BR')}/mês` : 'Não incluída'}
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
