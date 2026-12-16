import { api } from './api';

export interface SurveyCriterion {
  id?: number;
  title: string;
  active: boolean;
  position?: number;
}

export interface SurveyResults {
  totalResponses: number;
  deliveryStatuses: Array<{ status: string; count: number }>;
  ratings: Array<{
    criterionId: number;
    title: string;
    active: boolean;
    average: number;
    count: number;
  }>;
  comments: Array<{ comment: string; submittedAt: string }>;
  serviceComments?: Array<{
    criterionId: number;
    title: string;
    comment: string | null;
    submittedAt: string;
  }>;
}

export interface OwnerSurvey {
  configured: boolean;
  criteria: SurveyCriterion[];
  results: SurveyResults;
}

export interface PublicSurvey {
  eventTitle: string;
  criteria: Array<{ id: number; title: string }>;
  submitted: boolean;
}

export const satisfactionSurveyService = {
  async getOwnerSurvey(eventId: string | number): Promise<OwnerSurvey> {
    const response = await api.get(`/api/satisfaction/events/${eventId}`);
    return response.data.data;
  },

  async updateCriteria(eventId: string | number, criteria: SurveyCriterion[]): Promise<OwnerSurvey> {
    const response = await api.put(`/api/satisfaction/events/${eventId}`, { criteria });
    return response.data.data;
  },

  async getPublicSurvey(token: string): Promise<PublicSurvey> {
    const response = await api.get(`/api/satisfaction/public/${encodeURIComponent(token)}`);
    return response.data.data;
  },

  async submitPublicSurvey(
    token: string,
    ratings: Array<{ criterionId: number; rating: number; comment?: string }>,
    comment: string
  ): Promise<void> {
    await api.post(`/api/satisfaction/public/${encodeURIComponent(token)}`, { ratings, comment });
  },
};
