import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, CalendarDays, CheckCircle2, Star, Ticket, Trash2, Users } from 'lucide-react';
import { Card } from '../components/UI/Card';
import { Button } from '../components/UI/Button';
import { useAuth } from '../hooks/useAuth';
import { OrganizationEventMetricRow, planService } from '../services/plan.service';

const formatNumber = (value: number) => new Intl.NumberFormat('pt-BR').format(value);

const eventRatingAverage = (event: OrganizationEventMetricRow) => {
  const ratings = event.metrics.satisfaction.ratings;
  const count = ratings.reduce((total, rating) => total + rating.count, 0);
  if (!count) return null;
  const sum = ratings.reduce((total, rating) => total + rating.average * rating.count, 0);
  return (sum / count).toFixed(1);
};

export const OrganizationMetricsPage: React.FC = () => {
  const { user } = useAuth();
  const canView = Boolean(
    user?.accountType === 'company' &&
    user.plan?.features.reports &&
    ['owner', 'admin'].includes(user.organization?.memberRole ?? '')
  );
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['organization-metrics'],
    queryFn: planService.getOrganizationMetrics,
    enabled: canView,
  });

  if (!canView) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <Card className="space-y-4 p-8 text-center">
          <BarChart3 className="mx-auto h-10 w-10 text-indigo-600" />
          <h1 className="text-xl font-bold text-slate-900">Métricas empresariais</h1>
          <p className="text-sm text-slate-600">Esta página está disponível para administradores de organizações empresariais com relatórios habilitados.</p>
          <Link to="/planos"><Button variant="outline">Ver planos</Button></Link>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return <div className="p-12 text-center text-sm text-slate-500">Carregando métricas da organização...</div>;
  }
  if (isError || !data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <Card className="space-y-4 p-8 text-center">
          <p className="text-sm text-slate-600">Não foi possível carregar as métricas da organização.</p>
          <Button variant="outline" onClick={() => void refetch()}>Tentar novamente</Button>
        </Card>
      </div>
    );
  }

  const { totals } = data;
  const summaryCards = [
    { label: 'Eventos no histórico', value: formatNumber(totals.eventCount), Icon: CalendarDays },
    { label: 'Convidados', value: formatNumber(totals.totalGuests), Icon: Users },
    { label: 'Convites enviados', value: formatNumber(totals.sentEmail + totals.sentWhatsApp), Icon: Ticket },
    { label: 'Entradas confirmadas', value: formatNumber(totals.totalCheckins), Icon: CheckCircle2 },
    { label: 'Presença geral', value: `${totals.attendanceRate}%`, Icon: BarChart3 },
    { label: 'Satisfação média', value: totals.satisfactionAverage ? `${totals.satisfactionAverage} / 5` : '—', Icon: Star },
  ];

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Visão empresarial</p>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">Métricas de todos os eventos</h1>
          <p className="mt-2 text-sm text-slate-600">O histórico de métricas permanece disponível mesmo após a exclusão de um evento.</p>
        </div>
        <Link to="/dashboard/mala-direta">
          <Button variant="outline">Abrir mala direta</Button>
        </Link>
      </header>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {summaryCards.map(({ label, value, Icon }) => (
          <Card key={label} className="space-y-3 p-4">
            <Icon className="h-5 w-5 text-indigo-600" />
            <div>
              <p className="text-xl font-extrabold text-slate-900">{value}</p>
              <p className="mt-1 text-xs text-slate-500">{label}</p>
            </div>
          </Card>
        ))}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Histórico por evento</h2>
          <span className="text-sm text-slate-500">{data.events.length} evento(s)</span>
        </div>
        {data.events.length === 0 ? (
          <Card className="p-8 text-center text-sm text-slate-500">Ainda não há eventos para exibir.</Card>
        ) : data.events.map((event) => (
          <Card key={`${event.deleted ? 'archived' : 'active'}-${event.eventId}`} className="p-4 sm:p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="truncate font-bold text-slate-900">{event.title}</h3>
                  {event.deleted ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                      <Trash2 className="h-3 w-3" /> Evento excluído
                    </span>
                  ) : (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">Ativo</span>
                  )}
                  {event.category && <span className="text-xs text-slate-500">{event.category}</span>}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {event.eventDate ? new Date(event.eventDate).toLocaleDateString('pt-BR') : 'Data não informada'}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs sm:grid-cols-4 lg:shrink-0">
                <span><strong className="text-slate-800">{formatNumber(event.metrics.totalGuests)}</strong> convidados</span>
                <span><strong className="text-slate-800">{formatNumber(event.metrics.totalInvitations)}</strong> convites</span>
                <span><strong className="text-slate-800">{formatNumber(event.metrics.totalCheckins)}</strong> entradas</span>
                <span><strong className="text-slate-800">{event.metrics.attendanceRate}%</strong> presença</span>
                <span><strong className="text-slate-800">{event.metrics.satisfaction.totalResponses}</strong> avaliações</span>
                <span><strong className="text-slate-800">{eventRatingAverage(event) ?? '—'}</strong> média / 5</span>
              </div>
              {!event.deleted && (
                <Link to={`/dashboard/event/${event.eventId}/metrics`} className="shrink-0">
                  <Button size="sm" variant="outline">Ver evento</Button>
                </Link>
              )}
            </div>
          </Card>
        ))}
      </section>
    </main>
  );
};
