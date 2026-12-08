import React, { FormEvent, useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Mail, RefreshCw, ShieldCheck, Trash2, UserPlus, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Button } from '../components/UI/Button';
import { formatFileSize } from '../components/Upload/PhotoPreview';
import { useAuth } from '../hooks/useAuth';
import { planService } from '../services/plan.service';

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === 'object' && error !== null && 'message' in error && typeof error.message === 'string') {
    return error.message;
  }
  return fallback;
}

export const CompanyTeamPage: React.FC = () => {
  const { refreshUser } = useAuth();
  const queryClient = useQueryClient();
  const [companyName, setCompanyName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState<'admin' | 'operator'>('operator');

  const {
    data: myPlan,
    isLoading: isLoadingPlan,
    isError: isPlanError,
    refetch: refetchPlan,
  } = useQuery({
    queryKey: ['myPlan'],
    queryFn: () => planService.getMyPlan(),
  });

  const isCompany = myPlan?.accountType === 'company';
  const isOwner = myPlan?.organization.memberRole === 'owner';
  const canManageTeam = isOwner || myPlan?.organization.memberRole === 'admin';

  const {
    data: teamData,
    isLoading: isLoadingTeam,
    isError: isTeamError,
    refetch: refetchTeam,
  } = useQuery({
    queryKey: ['orgMembers'],
    queryFn: () => planService.listMembers(),
    enabled: isCompany,
  });

  useEffect(() => {
    if (myPlan?.organization.name) setCompanyName(myPlan.organization.name);
  }, [myPlan?.organization.name]);

  const updateCompanyMutation = useMutation({
    mutationFn: () => planService.updateCompanyProfile(companyName.trim()),
    onSuccess: async (updatedPlan) => {
      queryClient.setQueryData(['myPlan'], updatedPlan);
      await refreshUser();
      toast.success('Dados da empresa atualizados.');
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, 'Não foi possível salvar os dados da empresa.')),
  });

  const recalculateMutation = useMutation({
    mutationFn: () => planService.recalculateUsage(),
    onSuccess: async (updatedPlan) => {
      queryClient.setQueryData(['myPlan'], updatedPlan);
      await refreshUser();
      toast.success('Uso do plano atualizado.');
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, 'Não foi possível atualizar o uso do plano.')),
  });

  const addMemberMutation = useMutation({
    mutationFn: () => planService.addMember(memberEmail.trim(), memberRole),
    onSuccess: async () => {
      setMemberEmail('');
      await queryClient.invalidateQueries({ queryKey: ['orgMembers'] });
      toast.success('Colaborador adicionado à equipe.');
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, 'Não foi possível adicionar o colaborador.')),
  });

  const removeMemberMutation = useMutation({
    mutationFn: (memberId: number) => planService.removeMember(memberId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['orgMembers'] });
      toast.success('Membro removido da equipe.');
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, 'Não foi possível remover o membro.')),
  });

  const handleCompanySubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateCompanyMutation.mutate();
  };

  const handleAddMember = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    addMemberMutation.mutate();
  };

  const pageClassName = 'mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-10 lg:px-8';

  if (isLoadingPlan) {
    return (
      <div className={pageClassName}>
        <div className="h-28 animate-pulse rounded-3xl bg-white" />
        <div className="h-72 animate-pulse rounded-3xl bg-white" />
      </div>
    );
  }

  if (isPlanError && !myPlan) {
    return (
      <div className={pageClassName}>
        <section role="alert" className="rounded-3xl border border-red-200 bg-white p-6">
          <h1 className="text-xl font-black text-slate-900">Não foi possível carregar a empresa</h1>
          <p className="mt-2 text-sm text-slate-600">Confira sua conexão e tente novamente.</p>
          <Button className="mt-4" variant="outline" onClick={() => void refetchPlan()}>
            Tentar novamente
          </Button>
        </section>
      </div>
    );
  }

  if (!myPlan) return null;

  if (!isCompany) {
    return (
      <div className={pageClassName}>
        <header>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">Empresa e equipe</h1>
          <p className="mt-2 text-sm text-slate-600">Gerencie os dados da empresa e os acessos dos colaboradores.</p>
        </header>
        <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700">
            <Building2 className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-xl font-extrabold text-slate-900">Ative uma conta de empresa</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            A gestão de equipe está disponível nos planos para empresas de eventos. Escolha um plano empresarial para
            cadastrar colaboradores e organizar os acessos em um só workspace.
          </p>
          <Link to="/planos" className="mt-5 inline-flex">
            <Button rightIcon={<Building2 className="h-4 w-4" />}>Ver planos para empresas</Button>
          </Link>
        </section>
      </div>
    );
  }

  const members = teamData?.members ?? [];
  const maxMembers = teamData ? teamData.maxMembers : myPlan.plan.maxMembers;
  const hasReachedMemberLimit = Boolean(teamData && maxMembers !== null && members.length >= maxMembers);

  return (
    <div className={pageClassName}>
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
            <Building2 className="h-4 w-4" />
            WORKSPACE EMPRESARIAL
          </div>
          <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-900">Empresa e equipe</h1>
          <p className="mt-2 text-sm text-slate-600">Gerencie os dados da empresa, os colaboradores e o uso do plano.</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          isLoading={recalculateMutation.isPending}
          onClick={() => recalculateMutation.mutate()}
          leftIcon={<RefreshCw className="h-4 w-4" />}
        >
          Atualizar uso
        </Button>
      </header>

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-extrabold text-slate-900">{myPlan.organization.name}</h2>
              <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">
                {myPlan.plan.name}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              {isOwner ? 'Proprietário' : myPlan.organization.memberRole === 'admin' ? 'Administrador' : 'Operador'}
            </p>
          </div>
          {isOwner && (
            <form onSubmit={handleCompanySubmit} className="flex w-full flex-col gap-2 sm:flex-row lg:max-w-xl">
              <label className="sr-only" htmlFor="company-name">Nome da empresa</label>
              <input
                id="company-name"
                type="text"
                value={companyName}
                onChange={(event) => setCompanyName(event.target.value)}
                minLength={2}
                maxLength={255}
                required
                className="h-10 min-w-0 flex-1 rounded-xl border border-slate-300 px-3 text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-brand-500"
                placeholder="Nome da empresa"
              />
              <Button
                type="submit"
                size="sm"
                isLoading={updateCompanyMutation.isPending}
                disabled={companyName.trim().length < 2 || companyName.trim() === myPlan.organization.name}
              >
                Salvar dados
              </Button>
            </form>
          )}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-xs font-semibold text-slate-500">Eventos ativos</p>
            <p className="mt-1 text-lg font-extrabold text-slate-900">
              {myPlan.usage.activeEventsCount}
              {myPlan.usage.maxActiveEvents !== null ? ` / ${myPlan.usage.maxActiveEvents}` : ' · Ilimitados'}
            </p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-xs font-semibold text-slate-500">Armazenamento</p>
            <p className="mt-1 text-lg font-extrabold text-slate-900">
              {formatFileSize(myPlan.usage.storageBytesUsed)}
              <span className="text-sm font-semibold text-slate-500"> / {formatFileSize(myPlan.usage.storageLimitBytes)}</span>
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900">
              <Users className="h-5 w-5 text-indigo-600" />
              Equipe
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {teamData
                ? `${members.length} de ${maxMembers === null ? 'ilimitados' : maxMembers} membros utilizados.`
                : 'Consulte o limite de membros do seu plano.'}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Acessos por função
          </span>
        </div>

        {teamData && canManageTeam && !hasReachedMemberLimit && (
          <form onSubmit={handleAddMember} className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto_auto]">
            <label className="relative block">
              <span className="sr-only">E-mail do colaborador</span>
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                value={memberEmail}
                onChange={(event) => setMemberEmail(event.target.value)}
                placeholder="E-mail da conta já cadastrada"
                required
                className="h-11 w-full rounded-xl border border-slate-300 pl-10 pr-3 text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-brand-500"
              />
            </label>
            <label>
              <span className="sr-only">Função do colaborador</span>
              <select
                value={memberRole}
                onChange={(event) => setMemberRole(event.target.value as 'admin' | 'operator')}
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 sm:w-64"
              >
                <option value="operator">Operador · Portaria</option>
                <option value="admin">Administrador · Eventos</option>
              </select>
            </label>
            <Button
              type="submit"
              isLoading={addMemberMutation.isPending}
              disabled={!memberEmail.trim()}
              leftIcon={<UserPlus className="h-4 w-4" />}
            >
              Adicionar
            </Button>
          </form>
        )}

        {teamData && canManageTeam && hasReachedMemberLimit && (
          <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            O limite de colaboradores do plano foi atingido.{' '}
            <Link to="/planos" className="font-bold underline underline-offset-2">Ver outros planos</Link>
          </div>
        )}

        {!canManageTeam && (
          <p className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
            Apenas o proprietário e os administradores podem adicionar ou remover colaboradores.
          </p>
        )}

        {isLoadingTeam ? (
          <div className="mt-5 h-28 animate-pulse rounded-2xl bg-slate-50" />
        ) : isTeamError && !teamData ? (
          <div role="alert" className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm text-red-800">Não foi possível carregar a equipe.</p>
            <Button className="mt-3" size="sm" variant="outline" onClick={() => void refetchTeam()}>
              Tentar novamente
            </Button>
          </div>
        ) : (
          <ul className="mt-5 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200">
            {members.map((member) => (
              <li key={member.id} className="flex items-center justify-between gap-3 bg-white px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900">{member.name}</p>
                  <p className="truncate text-xs text-slate-500">{member.email}</p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="text-xs font-semibold text-indigo-700">
                    {member.role === 'owner' ? 'Proprietário' : member.role === 'admin' ? 'Administrador' : 'Operador'}
                  </span>
                  {canManageTeam && member.role !== 'owner' && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="text-red-600 hover:bg-red-50"
                      disabled={removeMemberMutation.isPending}
                      isLoading={removeMemberMutation.isPending && removeMemberMutation.variables === member.id}
                      onClick={() => removeMemberMutation.mutate(member.id)}
                      leftIcon={<Trash2 className="h-4 w-4" />}
                    >
                      Remover
                    </Button>
                  )}
                </div>
              </li>
            ))}
            {members.length === 0 && (
              <li className="px-4 py-8 text-center text-sm text-slate-500">Ainda não há membros nesta equipe.</li>
            )}
          </ul>
        )}
      </section>
    </div>
  );
};
