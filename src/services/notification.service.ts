import { api } from './api';

export interface NotificationItem {
  id: number;
  eventId: number | null;
  type: string;
  level: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  readAt: string | null;
  createdAt: string;
  metadata?: Record<string, unknown> | null;
}

export const notificationQueryKey = (userId?: string) => ['notifications', userId] as const;

export const notificationService = {
  async list(): Promise<{ items: NotificationItem[]; unreadCount: number }> {
    const response = await api.get('/api/notifications');
    return {
      items: response.data?.data ?? [],
      unreadCount: response.data?.unreadCount ?? 0,
    };
  },
  async markRead(id: number): Promise<void> {
    await api.patch(`/api/notifications/${id}/read`);
  },
  async markAllRead(): Promise<void> {
    await api.post('/api/notifications/read-all');
  },
  async delete(id: number): Promise<void> {
    await api.delete(`/api/notifications/${id}`);
  },
  /** Exclui as notificações indicadas (até 100 por vez). */
  async deleteMany(ids: number[]): Promise<number> {
    const response = await api.post('/api/notifications/delete', { ids });
    return response.data?.deleted ?? 0;
  },
  /** Exclui todas as notificações do usuário, inclusive as que não cabem na lista. */
  async deleteAll(): Promise<number> {
    const response = await api.delete('/api/notifications');
    return response.data?.deleted ?? 0;
  },
};
