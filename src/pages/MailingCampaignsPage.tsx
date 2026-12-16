import React, { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Mail, Send, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '../components/UI/Button';
import { Card } from '../components/UI/Card';
import { useAuth } from '../hooks/useAuth';
import { planService } from '../services/plan.service';

const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleString('pt-BR') : '—';

export const MailingCampaignsPage: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const canManage = Boolean(
    user?.accountType === 'company' &&
    user.plan?.features.reports &&
    ['owner', 'admin'].includes(user.organization?.memberRole ?? '')
  );
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['organization-mailing'],
    queryFn: planService.getMailingDashboard,
    enabled: canManage,
  });
  const campaignMutation = useMutation({
    mutationFn: () => planService.sendMarketingCampaign(subject, body),
    onSuccess: async (campaign) => {
      await queryClient.invalidateQueries({ queryKey: ['organization-mailing'] });
      setSubject('');
      setBody('');
      toast.success(`Campanha enviada: ${campaign.sentCount}/${campaign.recipientCount} e-mail(s).`);
      if (campaign.failedCount > 0) toast.error(`${campaign.failedCount} envio(s) falharam.`);
      if (campaign.skippedCount > 0) toast(`${campaign.skippedCount} contato(s) foram ignorados por retirada de consentimento.`);
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : 'Falha ao enviar a campanha.';
      toast.error(message);
    },
  });

  const submitCampaign = (event: FormEvent) => {
    event.preventDefault();
    if (subject.trim() && body.trim()) campaignMutation.mutate();
  };

  if (!canManage) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16">
        <Card className="space-y-4 p-8 text-center">
          <Mail className="mx-auto h-10 w-10 text-indigo-600" />
          <h1 className="text-xl font-bold text-slate-900">Mala direta empresarial</h1>
          <p className="text-sm text-slate-600">Disponível para administradores de organizações empresariais com relatórios habilitados.</p>
          <Link to="/planos"><Button variant="outline">Ver planos</Button></Link>
        </Card>
      </main>
    );
  }

  if (isLoading) return <div className="p-12 text-center text-sm text-slate-500">Carregando contatos...</div>;
  if (isError || !data) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16">
        <Card className="space-y-4 p-8 text-center">
          <p className="text-sm text-slate-600">Não foi possível carregar a lista de contatos.</p>
          <Button variant="outline" onClick={() => void refetch()}>Tentar novamente</Button>
        </Card>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Organização empresarial</p>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">Mala direta</h1>
          <p className="mt-2 text-sm text-slate-600">Contatos dos eventos permanecem disponíveis enquanto a organização existir.</p>
        </div>
        <Link to="/dashboard/metricas"><Button variant="outline">Ver métricas gerais</Button></Link>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
        <Card className="space-y-5 p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-700"><Send className="h-5 w-5" /></div>
            <div>
              <h2 className="font-bold text-slate-900">Criar campanha por e-mail</h2>
              <p className="mt-1 text-sm text-slate-600">
                Será enviada somente aos {data.optedInCount} contato(s) que autorizaram receber campanhas.
              </p>
            </div>
          </div>

          {!data.emailConfigured && (
            <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              O envio de e-mail não está configurado. Configure o provedor de e-mail do sistema antes de enviar.
            </p>
          )}

          <form className="space-y-4" onSubmit={submitCampaign}>
            <label className="block text-sm font-medium text-slate-700">
              Assunto
              <input
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                maxLength={200}
                required
                className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Mensagem
              <textarea
                value={body}
                onChange={(event) => setBody(event.target.value)}
                maxLength={5000}
                rows={8}
                required
                className="mt-1.5 w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </label>
            <p className="text-xs leading-5 text-slate-500">
              A mensagem inclui um link para cancelar a inscrição. Contatos sem consentimento ou que cancelaram a inscrição não recebem campanhas.
            </p>
            <Button
              type="submit"
              isLoading={campaignMutation.isPending}
              disabled={!data.emailConfigured || data.optedInCount === 0 || !subject.trim() || !body.trim()}
              leftIcon={<Send className="h-4 w-4" />}
            >
              Enviar para contatos autorizados
            </Button>
          </form>
        </Card>

        <Card className="space-y-4 p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-slate-900">Contatos preservados</h2>
              <p className="mt-1 text-sm text-slate-500">{data.contacts.length} contato(s) · {data.optedInCount} com consentimento</p>
            </div>
            <Users className="h-5 w-5 text-indigo-600" />
          </div>
          <p className="rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-600">
            O consentimento é dado pelo convidado na página do convite. A retirada do consentimento bloqueia futuros envios.
          </p>
          <div className="max-h-[440px] space-y-2 overflow-y-auto">
            {data.contacts.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">Os contatos com e-mail aparecerão aqui após a exclusão de um evento ou a escolha de uma preferência no convite.</p>
            ) : data.contacts.map((contact) => (
              <div key={contact.id} className="rounded-xl border border-slate-200 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">{contact.name}</p>
                    <p className="truncate text-xs text-slate-500">{contact.email}</p>
                    {contact.sourceEventTitle && <p className="mt-1 truncate text-[11px] text-slate-400">Evento: {contact.sourceEventTitle}</p>}
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-semibold ${
                    contact.marketingConsent ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {contact.marketingConsent ? 'Autorizado' : 'Sem consentimento'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="space-y-4 p-5 sm:p-6">
        <h2 className="font-bold text-slate-900">Campanhas recentes</h2>
        {data.campaigns.length === 0 ? (
          <p className="text-sm text-slate-500">Nenhuma campanha enviada ainda.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-3">Assunto</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Enviados</th>
                  <th className="py-2 pr-3">Falhas</th>
                  <th className="py-2 pr-3">Ignorados</th>
                  <th className="py-2">Data</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.campaigns.map((campaign) => (
                  <tr key={campaign.id}>
                    <td className="py-3 pr-3 font-medium text-slate-800">{campaign.subject}</td>
                    <td className="py-3 pr-3 capitalize text-slate-600">{campaign.status}</td>
                    <td className="py-3 pr-3 text-slate-600">{campaign.sentCount}/{campaign.recipientCount}</td>
                    <td className="py-3 pr-3 text-slate-600">{campaign.failedCount}</td>
                    <td className="py-3 pr-3 text-slate-600">{campaign.skippedCount}</td>
                    <td className="py-3 text-slate-500">{formatDate(campaign.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </main>
  );
};
