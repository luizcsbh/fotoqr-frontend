import { api } from './api';
import { AccessSummary, AccountType, AuditLogPage, ManagedUser, ManagedUserPage, ManagedUserRole, PlanDefinition } from '../types';

export interface AuditLogQuery {
  page?: number;
  limit?: number;
  action?: string;
  category?: 'access' | 'alerts';
  search?: string;
  /** ISO date-times */
  from?: string;
  to?: string;
}

export interface UserQuery {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
  status?: 'active' | 'inactive';
}

/** Drops empty filters so they are not sent as `?search=` */
const compact = (params: object) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== ''));

/** Super admin console (audit trail and user management). */
export const adminService = {
  async getAuditLogs(query: AuditLogQuery): Promise<AuditLogPage> {
    const response = await api.get('/api/admin/audit-logs', { params: compact(query) });
    return response.data.data;
  },

  async getAccessSummary(): Promise<AccessSummary> {
    const response = await api.get('/api/admin/access-summary');
    return response.data.data;
  },

  async getUsers(query: UserQuery): Promise<ManagedUserPage> {
    const response = await api.get('/api/admin/users', { params: compact(query) });
    return response.data.data;
  },

  async createUser(data: {
    name: string;
    email: string;
    password: string;
    role: ManagedUserRole;
    accountType?: AccountType;
    companyName?: string;
    planSlug?: string;
  }): Promise<ManagedUser> {
    const response = await api.post('/api/admin/users', data);
    return response.data.data;
  },

  async getPlans(): Promise<PlanDefinition[]> {
    const response = await api.get('/api/admin/plans');
    return response.data.data ?? [];
  },

  async updateUserPlan(
    id: number,
    options: {
      planSlug?: string;
      status?: 'active' | 'past_due' | 'canceled' | 'trialing' | 'manual_grant';
      extraStorageBytes?: number;
      extraAiCredits?: number;
      accountType?: AccountType;
    }
  ): Promise<ManagedUser> {
    const response = await api.patch(`/api/admin/users/${id}/plan`, options);
    return response.data.data;
  },

  async updateUser(
    id: number,
    changes: { name?: string; email?: string; password?: string; role?: ManagedUserRole; isActive?: boolean }
  ): Promise<ManagedUser> {
    const response = await api.patch(`/api/admin/users/${id}`, changes);
    return response.data.data;
  },

  async deleteUser(id: number): Promise<{ eventsDeleted: number; photosDeleted: number; message: string }> {
    const response = await api.delete(`/api/admin/users/${id}`);
    return response.data;
  },
};
