import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, FolderHeart, RefreshCw, AlertCircle, ShieldCheck, HardDrive, Sparkles, Building2, Camera, ArrowUpRight } from 'lucide-react';
import { eventService } from '../services/event.service';
import { EventCard } from '../components/Event/EventCard';
import { CreateEventForm } from '../components/Event/CreateEventForm';
import { Modal } from '../components/UI/Modal';
import { Button } from '../components/UI/Button';
import { EmptyState } from '../components/UI/EmptyState';
import { CreateEventData } from '../types';
import toast from 'react-hot-toast';
import { AdSenseAd, adSlots } from '../components/AdSenseAd';
import { useAuth } from '../hooks/useAuth';
import { formatFileSize } from '../components/Upload/PhotoPreview';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const isSuperAdmin = user?.role === 'super_admin' || user?.role === 'platform_admin';
  const usage = user?.usage;
  const plan = user?.plan;
  const isCompany = user?.accountType === 'company';
  const storagePct = usage && usage.storageLimitBytes > 0
    ? Math.min(100, Math.round((usage.storageBytesUsed / usage.storageLimitBytes) * 100))
    : 0;
  const aiPct = usage && usage.aiCreditsLimit > 0
    ? Math.min(100, Math.round((usage.aiCreditsUsed / usage.aiCreditsLimit) * 100))
    : 0;
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterActive, setFilterActive] = useState<'all' | 'active' | 'paused'>('all');
  const queryClient = useQueryClient();

  // Fetch events
  const {
    data: events = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['events'],
    queryFn: () => eventService.getUserEvents(),
  });

  // Create event mutation
  const createMutation = useMutation({
    mutationFn: (data: CreateEventData) => eventService.createEvent(data),
    onSuccess: (newEvent) => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      setIsModalOpen(false);
      toast.success(`Álbum "${newEvent.title}" criado com sucesso!`);
    },
    onError: (err: unknown) => {
      const error = err as { message?: string };
      toast.error(error.message || 'Erro ao criar álbum.');
    },
  });

  // Toggle active mutation
  const toggleMutation = useMutation({
    mutationFn: ({ id, nextStatus }: { id: string; nextStatus: boolean }) =>
      eventService.toggleEvent(id, nextStatus),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      void refreshUser();
      toast.success('Status do evento atualizado!');
    },
    onError: (err: unknown) => {
      const error = err as { message?: string };
      toast.error(error.message || 'Erro ao atualizar status do evento.');
    },
  });

  const handleToggle = (id: string, currentStatus: boolean) => {
    toggleMutation.mutate({ id, nextStatus: !currentStatus });
  };

  // Filtered events
  const filteredEvents = events.filter((ev) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      ev.title.toLowerCase().includes(q) ||
      (ev.description && ev.description.toLowerCase().includes(q)) ||
      (ev.owner_name && ev.owner_name.toLowerCase().includes(q)) ||
      (ev.owner_email && ev.owner_email.toLowerCase().includes(q));

    if (!matchesSearch) return false;
    if (filterActive === 'active') return ev.is_active;
    if (filterActive === 'paused') return !ev.is_active;
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Top Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {isSuperAdmin ? 'Todos os Eventos' : 'Meus Eventos'}
            </h1>
            {isSuperAdmin && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-gradient-to-r from-amber-500/10 to-brand-500/10 text-brand-700 border border-brand-200">
                <ShieldCheck className="w-3.5 h-3.5 text-brand-600" />
                Super Admin
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 mt-1">
            {isSuperAdmin
              ? 'Acesso total de Super Administrador a todos os álbuns criados na plataforma.'
              : 'Gerencie seus álbuns de fotos, acesse QR Codes e baixe os envios em alta qualidade.'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link to="/dashboard/criar-evento">
            <Button
              variant="primary"
              leftIcon={<Plus className="w-5 h-5" />}
              size="md"
            >
              Criar Novo Evento
            </Button>
          </Link>
        </div>
      </div>

      {/* Account Plan & Quota Summary Bar */}
      {usage && plan && (
        <div className="mb-8 rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  isCompany ? 'bg-indigo-100 text-indigo-700' : 'bg-brand-100 text-brand-700'
                }`}
              >
                {isCompany ? <Building2 className="w-5 h-5" /> : <Camera className="w-5 h-5" />}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-extrabold text-slate-900">
                    {user?.organization?.name || 'Meu Espaço'}
                  </span>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      isCompany ? 'bg-indigo-50 text-indigo-700 border border-indigo-200' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {isCompany ? 'Empresa de Eventos' : 'Uso Pessoal'} · {plan.name}
                  </span>
                  {user?.subscription?.status === 'trialing' && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                      Teste 14 dias
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Eventos ativos: <strong>{usage.activeEventsCount}</strong>
                  {usage.maxActiveEvents !== null ? ` / ${usage.maxActiveEvents}` : ' (ilimitados)'}
                  {' · '}
                  {plan.features.invitations ? 'Suíte completa com convites e portaria' : 'Modo simplificado de compartilhamento de fotos'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1 max-w-xl">
              {/* Storage Quota */}
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                    <HardDrive className="w-3.5 h-3.5 text-brand-600" />
                    Armazenamento
                  </span>
                  <span className="font-bold text-slate-900">
                    {formatFileSize(usage.storageBytesUsed)} / {formatFileSize(usage.storageLimitBytes)}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      storagePct >= 90 ? 'bg-red-500' : storagePct >= 75 ? 'bg-amber-500' : 'bg-brand-600'
                    }`}
                    style={{ width: `${storagePct}%` }}
                  />
                </div>
              </div>

              {/* AI Moderation Credits (Company plans only) */}
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                    Moderação com IA
                  </span>
                  {plan.features.aiModeration ? (
                    <span className="font-bold text-slate-900">
                      {usage.aiCreditsUsed.toLocaleString('pt-BR')} / {usage.aiCreditsLimit.toLocaleString('pt-BR')}
                    </span>
                  ) : (
                    <span className="font-semibold text-slate-500">Somente Empresa</span>
                  )}
                </div>
                {plan.features.aiModeration ? (
                  <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        aiPct >= 90 ? 'bg-amber-500' : 'bg-indigo-600'
                      }`}
                      style={{ width: `${aiPct}%` }}
                    />
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500">
                    Disponível nos planos Empresa.
                  </p>
                )}
              </div>
            </div>

            <Link to="/planos" className="shrink-0">
              <Button variant="outline" size="sm" rightIcon={<ArrowUpRight className="w-4 h-4" />}>
                Plano & Cota
              </Button>
            </Link>
          </div>
        </div>
      )}

      <AdSenseAd
        slot={adSlots.dashboard}
        placement="painel de eventos"
        className="mb-8"
        disabled={Boolean(plan?.features?.hideAds)}
      />

      {/* Filter and Search Bar */}
      {events.length > 0 && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-6 bg-white p-3 rounded-2xl border border-slate-200/80">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="dashboard-search-events"
              name="search_query"
              type="text"
              placeholder="Buscar evento por título ou descrição..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-11 w-full pl-10 pr-4 bg-slate-50 text-slate-900 rounded-xl text-sm border-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all placeholder-slate-400"
            />
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl shrink-0 self-start sm:self-auto">
            <button
              onClick={() => setFilterActive('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${filterActive === 'all'
                  ? 'bg-white text-slate-900'
                  : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              Todos ({events.length})
            </button>
            <button
              onClick={() => setFilterActive('active')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${filterActive === 'active'
                  ? 'bg-white text-slate-900'
                  : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              Ativos ({events.filter((e) => e.is_active).length})
            </button>
            <button
              onClick={() => setFilterActive('paused')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${filterActive === 'paused'
                  ? 'bg-white text-slate-900'
                  : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              Pausados ({events.filter((e) => !e.is_active).length})
            </button>
          </div>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-64 rounded-2xl bg-white border border-slate-200 p-6 animate-pulse space-y-4"
            >
              <div className="h-5 bg-slate-200 rounded-md w-1/3" />
              <div className="h-6 bg-slate-200 rounded-md w-3/4" />
              <div className="h-4 bg-slate-200 rounded-md w-full" />
              <div className="h-10 bg-slate-100 rounded-xl w-full" />
            </div>
          ))}
        </div>
      )}

      {/* Error State */}
      {isError && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center text-red-700">
          <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-2" />
          <h3 className="font-bold text-base mb-1">Não foi possível carregar os eventos</h3>
          <p className="text-xs text-red-600 mb-4">Verifique sua conexão ou tente novamente.</p>
          <Button variant="outline" size="sm" onClick={() => refetch()} leftIcon={<RefreshCw className="w-4 h-4" />}>
            Recarregar
          </Button>
        </div>
      )}

      {/* Empty State when no events exist */}
      {!isLoading && !isError && events.length === 0 && (
        <EmptyState
          icon={<FolderHeart className="w-10 h-10" />}
          title="Nenhum álbum criado ainda"
          description="Crie seu primeiro álbum de fotos para gerar o QR Code e começar a receber momentos inesquecíveis dos seus convidados."
          actionText="Criar Meu Primeiro Evento"
          onAction={() => navigate('/dashboard/criar-evento')}
        />
      )}

      {/* Empty State when filter yields 0 */}
      {!isLoading && !isError && events.length > 0 && filteredEvents.length === 0 && (
        <EmptyState
          title="Nenhum evento encontrado"
          description="Tente ajustar sua busca ou limpar os filtros para visualizar outros eventos."
          actionText="Limpar busca"
          onAction={() => {
            setSearchQuery('');
            setFilterActive('all');
          }}
          actionVariant="secondary"
        />
      )}

      {/* Events Grid */}
      {!isLoading && !isError && filteredEvents.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredEvents.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onToggleActive={handleToggle}
              isToggling={toggleMutation.isPending}
            />
          ))}
        </div>
      )}

      {/* Create Event Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Criar Novo Álbum de Evento"
        description="Defina os detalhes do evento para gerar o QR Code exclusivo."
        maxWidth="lg"
      >
        <CreateEventForm
          onSubmit={async (data) => {
            await createMutation.mutateAsync(data);
          }}
          onCancel={() => setIsModalOpen(false)}
          isLoading={createMutation.isPending}
        />
      </Modal>
    </div>
  );
};
