import { api } from './api';
import {
  AccountOrganization,
  AccountSubscription,
  AccountType,
  AccountUsage,
  OrganizationMemberItem,
  PlanDefinition,
} from '../types';

export interface MyAccountPlanResponse {
  accountType: AccountType;
  organization: AccountOrganization;
  plan: Omit<PlanDefinition, 'description' | 'storageLimitBytes' | 'aiCreditsMonthly'>;
  subscription: AccountSubscription;
  usage: AccountUsage;
}

export interface PlanMigrationPreview {
  allowed: boolean;
  fromPlan: {
    slug: string;
    name: string;
    priceCents: number;
    billingInterval: string;
    segment: AccountType;
    storageLimitBytes: number;
    aiCreditsLimit: number;
    maxActiveEvents: number | null;
    maxMembers: number | null;
  };
  toPlan: {
    slug: string;
    name: string;
    priceCents: number;
    billingInterval: string;
    segment: AccountType;
    storageLimitBytes: number;
    aiCreditsLimit: number;
    maxActiveEvents: number | null;
    maxMembers: number | null;
  };
  /** End of the paid term that is replaced: the remaining days are lost. */
  losesTermUntil: string | null;
  direction: 'upgrade' | 'downgrade' | 'lateral' | 'same';
  blockers: Array<{ code: string; message: string }>;
  warnings: Array<{ code: string; message: string }>;
  effects: {
    storageBytesUsed: number;
    targetStorageLimitBytes: number;
    eventsToPauseCount: number;
    membersToRemoveCount: number;
    losesAiModeration: boolean;
    losesCompanySuite: boolean;
    preservesAiUsageInCycle: boolean;
  };
  policyRules: string[];
}

export interface OrganizationEventMetricRow {
  eventId: number;
  title: string;
  category: string | null;
  eventDate: string | null;
  archivedAt: string | null;
  deleted: boolean;
  metrics: {
    totalGuests: number;
    totalInvitations: number;
    totalCheckins: number;
    absentGuests: number;
    attendanceRate: number;
    sentEmail: number;
    sentWhatsApp: number;
    satisfaction: {
      totalResponses: number;
      ratings: Array<{ criterionId: number; title: string; average: number; count: number }>;
      comments: Array<{ service: string | null; comment: string; submittedAt: string }>;
    };
  };
}

export interface OrganizationMetricsOverview {
  totals: {
    eventCount: number;
    totalGuests: number;
    totalInvitations: number;
    totalCheckins: number;
    absentGuests: number;
    sentEmail: number;
    sentWhatsApp: number;
    surveyResponses: number;
    attendanceRate: number;
    satisfactionAverage: number;
  };
  events: OrganizationEventMetricRow[];
}

export interface MailingDashboard {
  contacts: Array<{
    id: number;
    name: string;
    email: string;
    marketingConsent: boolean;
    sourceEventTitle: string | null;
    consentUpdatedAt: string | null;
  }>;
  optedInCount: number;
  campaigns: Array<{
    id: number;
    subject: string;
    status: string;
    recipientCount: number;
    sentCount: number;
    failedCount: number;
    skippedCount: number;
    createdAt: string;
    completedAt: string | null;
  }>;
  emailConfigured: boolean;
}

export const planService = {
  async listPlans(): Promise<PlanDefinition[]> {
    const response = await api.get('/api/plans');
    return response.data?.data ?? [];
  },

  async getMyPlan(): Promise<MyAccountPlanResponse> {
    const response = await api.get('/api/plans/me');
    return response.data.data;
  },

  async getOrganizationMetrics(): Promise<OrganizationMetricsOverview> {
    const response = await api.get('/api/organizations/metrics');
    return response.data.data;
  },

  async getMailingDashboard(): Promise<MailingDashboard> {
    const response = await api.get('/api/organizations/mailing');
    return response.data.data;
  },

  async sendMarketingCampaign(subject: string, body: string): Promise<{
    id: number;
    status: string;
    recipientCount: number;
    sentCount: number;
    failedCount: number;
    skippedCount: number;
  }> {
    const response = await api.post('/api/organizations/campaigns', { subject, body });
    return response.data.data;
  },

  async unsubscribeMarketingContact(contactId: number, token: string): Promise<void> {
    await api.post(`/api/marketing/unsubscribe/${contactId}`, { token });
  },

  async previewMigration(planSlug: string): Promise<PlanMigrationPreview> {
    const response = await api.get('/api/plans/migration-preview', { params: { planSlug } });
    return response.data.data;
  },

  async selectPlan(
    planSlug: string,
    companyName?: string,
    acceptPolicy = false
  ): Promise<{ context: MyAccountPlanResponse; migration: { eventsPaused: number; membersRemoved: number }; message?: string }> {
    const response = await api.post('/api/plans/select', {
      planSlug,
      ...(companyName?.trim() && { companyName: companyName.trim() }),
      acceptPolicy,
    });
    return {
      context: response.data.data,
      migration: response.data.migration ?? { eventsPaused: 0, membersRemoved: 0 },
      message: response.data.message,
    };
  },

  async switchAccountType(
    accountType: AccountType,
    companyName?: string,
    acceptPolicy = false
  ): Promise<MyAccountPlanResponse> {
    const response = await api.patch('/api/plans/account-type', {
      accountType,
      ...(companyName?.trim() && { companyName: companyName.trim() }),
      acceptPolicy,
    });
    return response.data.data;
  },

  async recalculateUsage(): Promise<MyAccountPlanResponse> {
    const response = await api.post('/api/plans/recalculate');
    return response.data.data;
  },

  async listMembers(): Promise<{
    organizationId: number;
    maxMembers: number | null;
    members: OrganizationMemberItem[];
  }> {
    const response = await api.get('/api/organizations/members');
    return response.data.data;
  },

  async addMember(email: string, role: 'admin' | 'operator' = 'operator'): Promise<OrganizationMemberItem> {
    const response = await api.post('/api/organizations/members', { email, role });
    return response.data.data;
  },

  async removeMember(memberId: number): Promise<void> {
    await api.delete(`/api/organizations/members/${memberId}`);
  },

  async updateCompanyProfile(name: string, document?: string): Promise<MyAccountPlanResponse> {
    const response = await api.patch('/api/organizations/profile', { name, document });
    return response.data.data;
  },
};
