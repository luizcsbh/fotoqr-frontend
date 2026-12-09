import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Bell, Check, CheckCheck, CircleAlert, Info, RefreshCw, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '../components/UI/Button';
import { Modal } from '../components/UI/Modal';
import { useAuth } from '../hooks/useAuth';
import {
  notificationQueryKey,
  notificationService,
  NotificationItem,
} from '../services/notification.service';

type NotificationFilter = 'all' | 'unread';

const levelDetails: Record<NotificationItem['level'], { label: string; className: string; icon: typeof Info }> = {
  info: { label: 'Aviso', className: 'bg-brand-50 text-brand-700', icon: Info },
  warning: { label: 'Atenção', className: 'bg-amber-50 text-amber-700', icon: AlertTriangle },
  critical: { label: 'Crítico', className: 'bg-red-50 text-red-700', icon: CircleAlert },
};

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function formatCreatedAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

export const NotificationsPage: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();
  const queryClient = useQueryClient();
  const queryKey = notificationQueryKey(user?.id);
  const [filter, setFilter] = useState<NotificationFilter>('all');
  const [notificationToDelete, setNotificationToDelete] = useState<NotificationItem | null>(null);
  // Notificações marcadas para exclusão em lote
  const [checkedIds, setCheckedIds] = useState<Set<number>>(() => new Set());
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const selectAllRef = useRef<HTMLInputElement>(null);
  const selectedNotificationId =
    (location.state as { notificationId?: number } | null)?.notificationId ?? null;

  const {
    data,
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useQuery({
    queryKey,
    queryFn: () => notificationService.list(),
    enabled: Boolean(user?.id),
  });

  const markReadMutation = useMutation({
    mutationFn: (id: number) => notificationService.markRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
    onError: (error: unknown) =>
      toast.error(getErrorMessage(error, 'Não foi possível marcar a notificação como lida.')),
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => notificationService.markAllRead(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey });
      toast.success('Todas as notificações foram marcadas como lidas.');
    },
    onError: (error: unknown) =>
      toast.error(getErrorMessage(error, 'Não foi possível marcar as notificações como lidas.')),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => notificationService.delete(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey });
      setNotificationToDelete(null);
      toast.success('Notificação excluída.');
    },
    onError: (error: unknown) =>
      toast.error(getErrorMessage(error, 'Não foi possível excluir a notificação.')),
  });

  const notifications = data?.items ?? [];
  const unreadCount = data?.unreadCount ?? 0;
  const filteredNotifications = useMemo(
    () => (filter === 'unread' ? notifications.filter((item) => !item.readAt) : notifications),
    [filter, notifications],
  );

  // Só contam as marcadas que estão visíveis no filtro atual
  const checkedVisible = filteredNotifications.filter((item) => checkedIds.has(item.id));
  const allChecked = filteredNotifications.length > 0 && checkedVisible.length === filteredNotifications.length;
  const someChecked = checkedVisible.length > 0 && !allChecked;
  // "Todas" marcadas sem filtro: apaga tudo no servidor, inclusive o que passa do limite da lista
  const deletesEverything = filter === 'all' && allChecked;

  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = someChecked;
  }, [someChecked]);

  const toggleChecked = (id: number) =>
    setCheckedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleAll = () =>
    setCheckedIds(allChecked ? new Set() : new Set(filteredNotifications.map((item) => item.id)));

  const bulkDeleteMutation = useMutation({
    mutationFn: () =>
      deletesEverything
        ? notificationService.deleteAll()
        : notificationService.deleteMany(checkedVisible.map((item) => item.id)),
    onSuccess: (deleted) => {
      void queryClient.invalidateQueries({ queryKey });
      setCheckedIds(new Set());
      setBulkDeleteOpen(false);
      toast.success(deleted === 1 ? '1 notificação excluída.' : `${deleted} notificações excluídas.`);
    },
    onError: (error: unknown) =>
      toast.error(getErrorMessage(error, 'Não foi possível excluir as notificações.')),
  });

  useEffect(() => {
    if (selectedNotificationId === null) return;
    document.getElementById(`notification-${selectedNotificationId}`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [selectedNotificationId, filteredNotifications]);

  return (
    <div className="min-h-[calc(100vh-8rem)] bg-canvas px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">
              <Bell className="h-4 w-4" />
              CENTRAL DE AVISOS
            </div>
            <h1 className="text-2xl font-black tracking-tight text-slate-900">Notificações</h1>
            <p className="mt-1 text-sm text-slate-500">
              Acompanhe atualizações importantes dos seus eventos.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-semibold text-slate-600">
              {unreadCount} {unreadCount === 1 ? 'não lida' : 'não lidas'}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<CheckCheck className="h-4 w-4" />}
              disabled={unreadCount === 0 || markAllReadMutation.isPending}
              isLoading={markAllReadMutation.isPending}
              onClick={() => markAllReadMutation.mutate()}
            >
              Marcar todas como lidas
            </Button>
          </div>
        </header>

        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            {([
              ['all', `Todas (${notifications.length})`],
              ['unread', `Não lidas (${unreadCount})`],
            ] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={filter === value}
                onClick={() => {
                  setFilter(value);
                  setCheckedIds(new Set());
                }}
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                  filter === value
                    ? 'bg-brand-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            leftIcon={<RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />}
            onClick={() => void refetch()}
            disabled={isFetching}
          >
            Atualizar
          </Button>
        </div>

        {isLoading ? (
          <div className="space-y-3" aria-label="Carregando notificações">
            {[1, 2, 3].map((item) => (
              <div key={item} className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            ))}
          </div>
        ) : isError ? (
          <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
            <CircleAlert className="mx-auto mb-2 h-8 w-8 text-red-500" />
            <h2 className="font-bold text-red-900">Não foi possível carregar as notificações</h2>
            <p className="mt-1 text-sm text-red-700">Verifique sua conexão e tente novamente.</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => void refetch()}
            >
              Tentar novamente
            </Button>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
              {filter === 'unread' ? <Check className="h-6 w-6" /> : <Bell className="h-6 w-6" />}
            </div>
            <h2 className="font-bold text-slate-900">
              {filter === 'unread'
                ? 'Você está em dia'
                : 'Nenhuma notificação por enquanto'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {filter === 'unread'
                ? 'Todas as notificações já foram lidas.'
                : 'Quando houver uma novidade sobre seus eventos, ela aparecerá aqui.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
              <label className="inline-flex cursor-pointer items-center gap-3 text-sm font-semibold text-slate-700">
                <input
                  ref={selectAllRef}
                  type="checkbox"
                  checked={allChecked}
                  onChange={toggleAll}
                  className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-brand-600"
                />
                Selecionar todas
                {checkedVisible.length > 0 && (
                  <span className="font-normal text-slate-500">
                    ({checkedVisible.length} {checkedVisible.length === 1 ? 'selecionada' : 'selecionadas'})
                  </span>
                )}
              </label>
              <Button
                type="button"
                variant="danger"
                size="sm"
                leftIcon={<Trash2 className="h-4 w-4" />}
                disabled={checkedVisible.length === 0}
                onClick={() => setBulkDeleteOpen(true)}
              >
                {deletesEverything ? 'Excluir todas' : 'Excluir selecionadas'}
              </Button>
            </div>
            {filteredNotifications.map((item) => {
              const details = levelDetails[item.level];
              const LevelIcon = details.icon;

              return (
                <article
                  key={item.id}
                  id={`notification-${item.id}`}
                  className={`rounded-2xl border bg-white p-4 shadow-xs transition-colors sm:p-5 ${
                    selectedNotificationId === item.id
                      ? 'border-brand-400 ring-2 ring-brand-200'
                      : item.readAt
                        ? 'border-slate-200'
                        : 'border-brand-200'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={checkedIds.has(item.id)}
                      onChange={() => toggleChecked(item.id)}
                      aria-label={`Selecionar notificação: ${item.title}`}
                      className="mt-3 h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 accent-brand-600"
                    />
                    <div className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${details.className}`}>
                      <LevelIcon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wide ${details.className}`}>
                          {details.label}
                        </span>
                        {!item.readAt && (
                          <span className="h-2 w-2 rounded-full bg-brand-600" aria-label="Não lida" />
                        )}
                        <time className="text-xs text-slate-500" dateTime={item.createdAt}>
                          {formatCreatedAt(item.createdAt)}
                        </time>
                      </div>
                      <h2 className="mt-2 font-bold text-slate-900">{item.title}</h2>
                      <p className="mt-1 whitespace-pre-line text-sm leading-6 text-slate-600">{item.message}</p>
                      <div className="mt-4 flex flex-wrap items-center gap-4">
                        <button
                          type="button"
                          onClick={() => setNotificationToDelete(item)}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600 hover:text-red-800"
                          aria-label={`Excluir notificação: ${item.title}`}
                        >
                          <Trash2 className="h-4 w-4" />
                          Excluir
                        </button>
                        {!item.readAt && (
                          <button
                            type="button"
                            disabled={markReadMutation.isPending}
                            onClick={() => markReadMutation.mutate(item.id)}
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-700 hover:text-brand-900 disabled:opacity-50"
                          >
                            <Check className="h-4 w-4" />
                            Marcar como lida
                          </button>
                        )}
                        {item.eventId && (
                          <Link
                            to={`/dashboard/event/${item.eventId}`}
                            onClick={() => {
                              if (!item.readAt) markReadMutation.mutate(item.id);
                            }}
                            className="text-xs font-bold text-slate-600 hover:text-slate-900"
                          >
                            Abrir evento
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <Modal
        isOpen={notificationToDelete !== null}
        onClose={() => {
          if (!deleteMutation.isPending) setNotificationToDelete(null);
        }}
        title="Excluir notificação?"
        description="Esta ação não pode ser desfeita."
        maxWidth="sm"
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={deleteMutation.isPending}
              onClick={() => setNotificationToDelete(null)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              isLoading={deleteMutation.isPending}
              disabled={!notificationToDelete}
              onClick={() => {
                if (notificationToDelete) deleteMutation.mutate(notificationToDelete.id);
              }}
            >
              Excluir
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Confirma a exclusão de{' '}
          <strong className="text-slate-900">{notificationToDelete?.title}</strong>?
        </p>
      </Modal>

      <Modal
        isOpen={bulkDeleteOpen}
        onClose={() => {
          if (!bulkDeleteMutation.isPending) setBulkDeleteOpen(false);
        }}
        title={deletesEverything ? 'Excluir todas as notificações?' : 'Excluir notificações selecionadas?'}
        description="Esta ação não pode ser desfeita."
        maxWidth="sm"
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={bulkDeleteMutation.isPending}
              onClick={() => setBulkDeleteOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              isLoading={bulkDeleteMutation.isPending}
              disabled={checkedVisible.length === 0}
              onClick={() => bulkDeleteMutation.mutate()}
            >
              {deletesEverything ? 'Excluir todas' : `Excluir ${checkedVisible.length}`}
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          {deletesEverything
            ? 'Todas as suas notificações serão excluídas.'
            : checkedVisible.length === 1
              ? 'A notificação selecionada será excluída.'
              : `As ${checkedVisible.length} notificações selecionadas serão excluídas.`}
        </p>
      </Modal>
    </div>
  );
};
