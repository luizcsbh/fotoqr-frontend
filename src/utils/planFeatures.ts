import { formatFileSize } from '../components/Upload/PhotoPreview';
import { PlanDefinition } from '../types';

/** Features that change from plan to plan, in the order they are shown. */
export const PLAN_FEATURES: Array<{ key: keyof PlanDefinition['features']; label: string }> = [
  { key: 'messageWall', label: 'Mural de recados' },
  { key: 'manualPhotoReview', label: 'Aprovação manual das fotos' },
  { key: 'djPlaylist', label: 'Playlist do DJ' },
  { key: 'invitations', label: 'Convites digitais + Lista de convidados' },
  { key: 'checkin', label: 'Portaria QR + Leitores exclusivos' },
  { key: 'reports', label: 'Métricas empresariais, relatórios XLSX / CSV e mala direta' },
  { key: 'satisfactionSurvey', label: 'Pesquisa de satisfação pós-evento' },
  { key: 'hideAds', label: 'Sem anúncios (AdSense desativado)' },
];

export const planLimits = (plan: Pick<PlanDefinition, 'storageLimitBytes' | 'maxActiveEvents' | 'maxMembers'>): string[] => [
  `${formatFileSize(plan.storageLimitBytes)} de armazenamento`,
  plan.maxActiveEvents === null ? 'Eventos ilimitados' : `Até ${plan.maxActiveEvents} evento(s) ativo(s)`,
  plan.maxMembers === null ? 'Equipe ilimitada' : `${plan.maxMembers} usuário(s)`,
];
