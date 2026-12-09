import { PlanDefinition, PlanFeatures } from '../types';

/** Por quanto tempo as fotos ficam guardadas (null = sem prazo). */
export function formatRetention(days: number | null): string {
  if (days === null) return 'Sem prazo';
  if (days % 365 === 0) {
    const years = days / 365;
    return years === 1 ? '1 ano' : `${years} anos`;
  }
  return `${days} dias`;
}

/**
 * Em quais planos um recurso está disponível, para o selo exibido junto ao recurso.
 * Os planos chegam da API, então o selo acompanha qualquer mudança no catálogo.
 */
export function featureAvailability(plans: PlanDefinition[], feature: keyof PlanFeatures): string | null {
  if (plans.length === 0) return null;
  const withFeature = plans.filter((p) => p.features[feature]);
  if (withFeature.length === 0) return null;
  if (withFeature.length === plans.length) return 'Todos os planos';

  const companyPlans = plans.filter((p) => p.segment === 'company');
  const onlyCompany = withFeature.every((p) => p.segment === 'company');
  if (onlyCompany && withFeature.length === companyPlans.length) return 'Planos Empresa';

  // Plano mais barato (na ordem do catálogo) que já inclui o recurso
  return `A partir do ${withFeature[0].name}`;
}
