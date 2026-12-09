import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  QrCode,
  Download,
  Smartphone,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  MonitorPlay,
  MessageSquareHeart,
  Mail,
  ScanLine,
  Music,
  Palette,
  BarChart3,
  KeyRound,
  Layers,
  Heart,
  Cake,
  Briefcase,
  GraduationCap,
  PartyPopper,
  Baby,
  Camera,
  Building2,
  CalendarClock,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '../components/UI/Button';
import { useAuth } from '../hooks/useAuth';
import { AdSenseAd, adSlots } from '../components/AdSenseAd';
import { planService } from '../services/plan.service';
import { featureAvailability, formatRetention } from '../utils/planFormat';
import { AccountType, PlanDefinition, PlanFeatures } from '../types';

interface FeatureItem {
  icon: LucideIcon;
  title: string;
  description: string;
  /** Recurso que depende do plano; sem chave nem selo, está em todos os planos. */
  feature?: keyof PlanFeatures;
  /** Selo fixo, para itens que não correspondem a um recurso do plano. */
  badge?: string;
}

/** Recursos para quem quer reunir as fotos da própria festa. */
const partyFeatures: FeatureItem[] = [
  {
    icon: QrCode,
    title: 'Álbum colaborativo por QR Code',
    description:
      'Convidados enviam fotos pelo navegador do celular, sem baixar app e sem criar conta. Se quiser, aprove cada foto antes de publicar.',
  },
  {
    icon: MonitorPlay,
    title: 'Telão ao vivo',
    description: 'Slideshow das fotos em tempo real, com o QR Code na tela para novos envios durante a festa.',
  },
  {
    icon: MessageSquareHeart,
    title: 'Mural de mensagens',
    description: 'Os convidados deixam recados carinhosos que podem aparecer no telão junto com as fotos.',
    feature: 'messageWall',
  },
  {
    icon: Palette,
    title: 'QR Code personalizado',
    description: 'Temas, cores e ícones para o QR Code, com placas de mesa prontas para imprimir.',
  },
  {
    icon: Download,
    title: 'Download completo em ZIP',
    description: 'Ao final do evento, baixe todas as fotos reunidas em um único arquivo.',
  },
  {
    icon: Music,
    title: 'Playlist do DJ',
    description: 'Convidados pedem músicas e o DJ acompanha os pedidos em um console próprio, com busca no Spotify.',
    feature: 'djPlaylist',
  },
];

/** Recursos para cerimoniais, produtoras, fotógrafos e casas de eventos. */
const companyFeatures: FeatureItem[] = [
  {
    icon: ShieldCheck,
    title: 'Moderação automática por IA',
    description: 'Cada foto é analisada ao chegar. As suspeitas vão para a sua fila de revisão antes de aparecer no álbum ou no telão.',
    feature: 'aiModeration',
  },
  {
    icon: Mail,
    title: 'Convites e lista de convidados',
    description: 'Convite individual com QR Code único, PDF e envio por e-mail ou WhatsApp. Importe convidados de planilhas CSV/XLSX.',
    feature: 'invitations',
  },
  {
    icon: ScanLine,
    title: 'Portaria com check-in',
    description: 'O leitor de QR Code no celular valida cada convite na entrada e impede o uso duplicado.',
    feature: 'checkin',
  },
  {
    icon: KeyRound,
    title: 'Equipe e links de acesso',
    description: 'Membros na sua conta e links exclusivos para recepção e DJ, sem compartilhar a sua senha.',
    feature: 'staffLinks',
  },
  {
    icon: BarChart3,
    title: 'Métricas e relatórios',
    description: 'Confirmações, presenças e check-ins em tempo real, com exportação em XLSX ou CSV.',
    feature: 'reports',
  },
  {
    icon: Layers,
    title: 'Vários eventos ao mesmo tempo',
    description: 'Mais eventos ativos, equipe maior e fotos guardadas por mais tempo para atender vários clientes em paralelo.',
    badge: 'Planos Empresa',
  },
];

const segments: Record<AccountType, { label: string; shortLabel: string; icon: LucideIcon; pitch: string }> = {
  personal: {
    label: 'Para sua festa',
    shortLabel: 'Sua festa',
    icon: Camera,
    pitch: 'Casamento, aniversário ou formatura: comece grátis e passe para o Festa Plus quando quiser mais eventos e nenhum anúncio.',
  },
  company: {
    label: 'Para empresas de eventos',
    shortLabel: 'Empresas',
    icon: Building2,
    pitch: 'Cerimoniais, produtoras, fotógrafos e casas de festas: convites, portaria, equipe e moderação por IA em vários eventos ao mesmo tempo.',
  },
};

const eventTypes = [
  { icon: Heart, label: 'Casamentos' },
  { icon: Cake, label: 'Aniversários' },
  { icon: Baby, label: 'Chás e batizados' },
  { icon: GraduationCap, label: 'Formaturas' },
  { icon: Briefcase, label: 'Eventos corporativos' },
  { icon: PartyPopper, label: 'Festas e confraternizações' },
];

const faqs = [
  {
    question: 'Os convidados precisam instalar algum aplicativo?',
    answer: 'Não. Basta apontar a câmera do celular para o QR Code: o álbum abre direto no navegador e o envio de fotos é feito na hora, sem criar conta.',
  },
  {
    question: 'Existe plano gratuito?',
    answer:
      'Sim. O plano Pessoal Grátis permite criar um álbum e reunir as fotos da sua festa. Para mais eventos, playlist do DJ e nenhum anúncio, existe o Pessoal Festa Plus. Empresas de eventos contam com planos que incluem convites, portaria, equipe e moderação por IA.',
  },
  {
    question: 'Qual a diferença entre conta pessoal e conta de empresa?',
    answer:
      'A conta pessoal é para quem organiza a própria festa e quer reunir as fotos. A conta de empresa é para quem organiza eventos de clientes: inclui convites, check-in na portaria, membros de equipe, relatórios e moderação automática por IA. Contas de empresa começam no plano Empresa Pro.',
  },
  {
    question: 'As fotos perdem qualidade?',
    answer:
      'As fotos são otimizadas para até 2048 px no lado maior, em JPEG de alta qualidade. Ficam nítidas no telão e nas redes, e muito melhores do que fotos repassadas por aplicativos de mensagem.',
  },
  {
    question: 'Posso controlar o que aparece no álbum e no telão?',
    answer:
      'Sim. Em todos os planos você pode ativar a aprovação manual e só publicar as fotos que aprovar. Nos planos Empresa, a moderação automática por IA também analisa cada foto e manda as suspeitas para revisão.',
  },
  {
    question: 'Por quanto tempo as fotos ficam guardadas?',
    answer:
      'Depende do plano: o prazo de guarda aparece em cada plano acima. Recomendamos baixar o ZIP com todas as fotos ao final do evento.',
  },
  {
    question: 'Posso trocar de plano depois?',
    answer:
      'Sim, a qualquer momento na página de planos. Ao migrar para um plano menor, eventos acima do novo limite ficam pausados, sem perder as fotos. As regras completas de migração estão na página de planos.',
  },
];

const registerLink = (segment: AccountType) => `/login?mode=register&type=${segment}`;

export const LandingPage: React.FC = () => {
  const { isAuthenticated, user } = useAuth();
  const [segment, setSegment] = useState<AccountType>(
    user?.plan?.segment === 'company' ? 'company' : 'personal'
  );

  const {
    data: plans = [],
    isLoading: isLoadingPlans,
    isError: plansFailed,
  } = useQuery({
    queryKey: ['plans'],
    queryFn: () => planService.listPlans(),
    staleTime: 10 * 60 * 1000,
  });

  const segmentPlans = plans.filter((p) => p.segment === segment);
  const currentPlanSlug = user?.plan?.slug;

  const availabilityFor = (item: FeatureItem): string | null =>
    item.badge ?? (item.feature ? featureAvailability(plans, item.feature) : 'Todos os planos');

  const renderFeature = (item: FeatureItem, tone: 'brand' | 'indigo') => {
    const Icon = item.icon;
    const availability = availabilityFor(item);
    const iconTone = tone === 'brand' ? 'bg-brand-50 text-brand-600' : 'bg-indigo-50 text-indigo-600';
    const badgeTone =
      availability === 'Todos os planos' ? 'bg-emerald-50 text-emerald-700' : 'bg-indigo-50 text-indigo-700';

    return (
      <div
        key={item.title}
        className="flex gap-4 p-5 rounded-2xl bg-white border border-slate-200/80 hover:border-slate-300 hover:shadow-md transition-all duration-300"
      >
        <div className={`w-11 h-11 shrink-0 rounded-xl flex items-center justify-center ${iconTone}`}>
          <Icon className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <h4 className="font-bold text-slate-900">{item.title}</h4>
          {availability && (
            <span className={`inline-block mt-1 text-[11px] font-bold px-2 py-0.5 rounded-full ${badgeTone}`}>
              {availability}
            </span>
          )}
          <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{item.description}</p>
        </div>
      </div>
    );
  };

  const renderPlanCard = (plan: PlanDefinition) => {
    const isCompanyPlan = plan.segment === 'company';
    const isCurrent = currentPlanSlug === plan.slug;
    const isEnterprise = plan.slug === 'company_enterprise';
    const accent = isCompanyPlan ? 'indigo' : 'brand';

    const quotas = [
      {
        icon: CalendarClock,
        label: 'Eventos ativos',
        value: plan.maxActiveEvents !== null ? `Até ${plan.maxActiveEvents}` : 'Ilimitados',
      },
      { icon: Download, label: 'Fotos guardadas por', value: formatRetention(plan.retentionDays) },
      ...(isCompanyPlan
        ? [
            {
              icon: Users,
              label: 'Equipe',
              value: plan.maxMembers !== null ? `${plan.maxMembers} usuários` : 'Ilimitada',
            },
            {
              icon: Sparkles,
              label: 'Análises de IA',
              value: `${plan.aiCreditsMonthly.toLocaleString('pt-BR')}/mês`,
            },
          ]
        : []),
    ];

    let cta: React.ReactNode;
    if (isCurrent) {
      cta = (
        <Button variant="secondary" size="sm" className="w-full" disabled>
          Seu plano atual
        </Button>
      );
    } else if (isAuthenticated || isEnterprise) {
      cta = (
        <Link to="/planos" className="block">
          <Button variant="outline" size="sm" className="w-full">
            {isEnterprise ? 'Contratação sob consulta' : 'Ver na página de planos'}
          </Button>
        </Link>
      );
    } else {
      cta = (
        <Link to={registerLink(plan.segment)} className="block">
          <Button variant={plan.priceCents <= 0 || isCompanyPlan ? 'primary' : 'outline'} size="sm" className="w-full">
            {plan.priceCents <= 0 ? 'Começar grátis' : isCompanyPlan ? 'Criar conta de empresa' : 'Criar conta'}
          </Button>
        </Link>
      );
    }

    return (
      <div
        key={plan.id}
        className={`flex flex-col rounded-3xl border bg-white p-6 transition-all ${
          isCurrent
            ? accent === 'indigo'
              ? 'border-indigo-500 ring-2 ring-indigo-500/20 shadow-md'
              : 'border-brand-500 ring-2 ring-brand-500/20 shadow-md'
            : 'border-slate-200/80 shadow-xs hover:shadow-md'
        }`}
      >
        <h4 className="text-xl font-extrabold text-slate-900">{plan.name}</h4>
        {plan.description && <p className="mt-2 text-sm text-slate-500 leading-relaxed">{plan.description}</p>}

        <dl className="mt-5 space-y-2.5 flex-1">
          {quotas.map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-center justify-between gap-3 text-sm">
              <dt className="inline-flex items-center gap-2 text-slate-600">
                <Icon className={`w-4 h-4 shrink-0 ${accent === 'indigo' ? 'text-indigo-600' : 'text-brand-600'}`} />
                {label}
              </dt>
              <dd className="font-bold text-slate-900 text-right">{value}</dd>
            </div>
          ))}
          {!isCompanyPlan && (
            <div className="flex items-center justify-between gap-3 text-sm">
              <dt className="inline-flex items-center gap-2 text-slate-600">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-brand-600" />
                Anúncios
              </dt>
              <dd className="font-bold text-slate-900">{plan.features.hideAds ? 'Sem anúncios' : 'Com anúncios'}</dd>
            </div>
          )}
        </dl>

        <div className="mt-6">{cta}</div>
      </div>
    );
  };

  return (
    <div className="flex flex-col min-h-[calc(100vh-5rem)]">
      {/* Hero */}
      <section className="relative overflow-hidden pt-12 pb-16 sm:pt-20 sm:pb-24">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 bg-gradient-to-b from-brand-100/60 via-emerald-50/30 to-transparent blur-3xl -z-10 pointer-events-none" />

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-50 border border-brand-200/80 text-brand-700 text-xs sm:text-sm font-semibold mb-8">
            <Sparkles className="w-4 h-4 text-brand-600" />
            <span>Planos para a sua festa e para empresas de eventos</span>
          </div>

          <h1 className="text-4xl sm:text-6xl sm:leading-none font-black text-slate-900 tracking-tight leading-[1.15] mb-6">
            Todas as fotos do seu evento, reunidas por um{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-600 to-emerald-500">QR Code</span>
          </h1>

          <p className="text-lg sm:text-xl sm:leading-8 text-slate-600 max-w-2xl mx-auto mb-10 leading-relaxed">
            Os convidados escaneiam e enviam as fotos pelo navegador,{' '}
            <strong className="text-slate-800 font-semibold">sem baixar aplicativo nem criar conta.</strong> Comece
            grátis na sua festa ou use os planos para empresas, com convites, portaria e moderação por IA.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 max-w-lg mx-auto">
            {isAuthenticated ? (
              <>
                <Link to="/dashboard" className="w-full sm:w-auto">
                  <Button
                    variant="primary"
                    size="lg"
                    className="w-full sm:w-auto shadow-brand-600/30 text-base"
                    rightIcon={<ArrowRight className="w-5 h-5" />}
                  >
                    Ir para Meus Eventos
                  </Button>
                </Link>
                <Link to="/planos" className="w-full sm:w-auto">
                  <Button variant="secondary" size="lg" className="w-full sm:w-auto text-base">
                    Ver planos
                  </Button>
                </Link>
              </>
            ) : (
              <>
                <Link to={registerLink('personal')} className="w-full sm:w-auto">
                  <Button
                    variant="primary"
                    size="lg"
                    className="w-full sm:w-auto shadow-brand-600/30 text-base"
                    leftIcon={<Camera className="w-5 h-5" />}
                  >
                    Criar álbum grátis
                  </Button>
                </Link>
                <Link to={registerLink('company')} className="w-full sm:w-auto">
                  <Button
                    variant="secondary"
                    size="lg"
                    className="w-full sm:w-auto text-base"
                    leftIcon={<Building2 className="w-5 h-5" />}
                  >
                    Sou empresa de eventos
                  </Button>
                </Link>
              </>
            )}
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs font-medium text-slate-500">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-brand-600" />
              <span>Sem app para os convidados</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-brand-600" />
              <span>Plano grátis para começar</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-brand-600" />
              <span>Download completo em ZIP</span>
            </div>
          </div>
        </div>
      </section>

      <AdSenseAd
        slot={adSlots.landing}
        placement="página inicial"
        className="mb-12"
        disabled={Boolean(user?.plan?.features?.hideAds)}
      />

      {/* Como funciona */}
      <section id="como-funciona" className="py-16 bg-white border-t border-slate-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-xs font-bold uppercase tracking-wider text-brand-600 mb-2">Como funciona</h2>
            <h3 className="text-3xl font-extrabold text-slate-900 tracking-tight sm:text-4xl">
              Três passos, nenhum app
            </h3>
            <p className="mt-4 text-base text-slate-500">
              Chega de pedir para os convidados mandarem fotos por WhatsApp, com a qualidade reduzida.
            </p>
          </div>

          <ol className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: QrCode,
                title: 'Crie o evento',
                text: 'Defina nome, data e capa. O QR Code fica pronto na hora para imprimir nas mesas ou projetar no telão.',
              },
              {
                icon: Smartphone,
                title: 'Convidados escaneiam',
                text: 'A câmera do celular abre o álbum no navegador e as fotos são enviadas na hora.',
              },
              {
                icon: Download,
                title: 'Você recebe tudo',
                text: 'Acompanhe as fotos chegando pelo painel e, ao final, baixe todas em um único ZIP.',
              },
            ].map(({ icon: Icon, title, text }, index) => (
              <li
                key={title}
                className="relative p-7 rounded-3xl bg-slate-50 border border-slate-200/80"
              >
                <div className="flex items-center gap-3 mb-4">
                  <span className="w-10 h-10 rounded-2xl bg-brand-600 text-white font-black flex items-center justify-center shadow-md shadow-brand-600/20">
                    {index + 1}
                  </span>
                  <Icon className="w-6 h-6 text-brand-600" />
                </div>
                <h4 className="text-lg font-bold text-slate-900 mb-2">{title}</h4>
                <p className="text-sm text-slate-600 leading-relaxed">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Recursos */}
      <section id="recursos" className="py-16 sm:py-20 bg-slate-50 border-t border-slate-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-xs font-bold uppercase tracking-wider text-brand-600 mb-2">Recursos</h2>
            <h3 className="text-3xl font-extrabold text-slate-900 tracking-tight sm:text-4xl">
              Do álbum da festa à operação do evento
            </h3>
            <p className="mt-4 text-base text-slate-500">
              Cada recurso indica em quais planos está disponível.
            </p>
          </div>

          <div>
            <div className="flex items-center gap-2 mb-5">
              <Camera className="w-5 h-5 text-brand-600" />
              <h4 className="text-lg font-extrabold text-slate-900">Para reunir as fotos da festa</h4>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {partyFeatures.map((item) => renderFeature(item, 'brand'))}
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 mb-5">
              <Building2 className="w-5 h-5 text-indigo-600" />
              <h4 className="text-lg font-extrabold text-slate-900">Para quem organiza eventos profissionalmente</h4>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {companyFeatures.map((item) => renderFeature(item, 'indigo'))}
            </div>
          </div>
        </div>
      </section>

      {/* Planos */}
      <section id="planos" className="py-16 sm:py-20 bg-white border-t border-slate-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-xs font-bold uppercase tracking-wider text-brand-600 mb-2">Planos</h2>
            <h3 className="text-3xl font-extrabold text-slate-900 tracking-tight sm:text-4xl">
              Escolha o plano para o seu tipo de evento
            </h3>
          </div>

          <div className="flex justify-center mb-4">
            <div role="tablist" aria-label="Tipo de conta" className="inline-flex p-1 rounded-2xl bg-slate-100 border border-slate-200/80">
              {(Object.keys(segments) as AccountType[]).map((key) => {
                const { label, shortLabel, icon: Icon } = segments[key];
                const selected = segment === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setSegment(key)}
                    className={`inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${
                      selected
                        ? key === 'company'
                          ? 'bg-white text-indigo-700 shadow-sm'
                          : 'bg-white text-brand-700 shadow-sm'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="sm:hidden">{shortLabel}</span>
                    <span className="hidden sm:inline">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <p className="text-center text-sm text-slate-500 max-w-2xl mx-auto mb-10">{segments[segment].pitch}</p>

          {isLoadingPlans ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-96 rounded-3xl bg-slate-50 border border-slate-200 animate-pulse" />
              ))}
            </div>
          ) : plansFailed || segmentPlans.length === 0 ? (
            <div className="text-center rounded-3xl border border-slate-200/80 bg-slate-50 p-8">
              <p className="text-sm text-slate-600 mb-4">Não foi possível carregar os planos agora.</p>
              <Link to="/planos">
                <Button variant="outline" size="sm" rightIcon={<ArrowRight className="w-4 h-4" />}>
                  Ver a página de planos
                </Button>
              </Link>
            </div>
          ) : (
            <div
              className={`grid grid-cols-1 gap-6 ${
                segmentPlans.length === 2 ? 'md:grid-cols-2 max-w-4xl mx-auto' : 'md:grid-cols-3'
              }`}
            >
              {segmentPlans.map(renderPlanCard)}
            </div>
          )}

          <div className="mt-8 text-center">
            <Link
              to="/planos"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 hover:text-brand-800"
            >
              Comparar todos os recursos dos planos
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Tipos de evento */}
      <section className="py-16 bg-slate-50 border-t border-slate-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-xs font-bold uppercase tracking-wider text-brand-600 mb-2">Para todo tipo de celebração</h2>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-10">
            Feito para o seu evento, seja ele qual for
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {eventTypes.map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-white border border-slate-200/80"
              >
                <Icon className="w-6 h-6 text-brand-600" />
                <span className="text-sm font-semibold text-slate-700">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="duvidas" className="py-16 bg-white border-t border-slate-100">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <h2 className="text-xs font-bold uppercase tracking-wider text-brand-600 mb-2">Dúvidas frequentes</h2>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">Perguntas e respostas</h3>
          </div>
          <div className="space-y-3">
            {faqs.map(({ question, answer }) => (
              <details
                key={question}
                className="group rounded-2xl bg-slate-50 border border-slate-200/80 p-5 open:bg-white open:shadow-xs"
              >
                <summary className="flex items-center justify-between gap-4 cursor-pointer list-none font-semibold text-slate-900">
                  {question}
                  <ArrowRight className="w-4 h-4 shrink-0 text-brand-600 transition-transform group-open:rotate-90" />
                </summary>
                <p className="mt-3 text-sm text-slate-600 leading-relaxed">{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA final */}
      <section className="bg-gradient-to-r from-brand-700 via-brand-600 to-emerald-600 text-white py-16 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl sm:text-4xl font-extrabold mb-4">Pronto para reunir as fotos do seu evento?</h2>
          <p className="text-brand-100 text-base sm:text-lg mb-8 max-w-xl mx-auto">
            Crie seu primeiro álbum em menos de 1 minuto, ou monte a conta da sua empresa e organize vários eventos.
          </p>
          {isAuthenticated ? (
            <Link to="/dashboard">
              <span className="inline-block px-8 py-4 rounded-xl bg-white text-brand-700 font-bold text-base hover:bg-slate-100 shadow-xl transition-transform hover:scale-105 active:scale-95">
                Ir para Meus Eventos
              </span>
            </Link>
          ) : (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                to={registerLink('personal')}
                className="w-full sm:w-auto px-8 py-4 rounded-xl bg-white text-brand-700 font-bold text-base hover:bg-slate-100 shadow-xl transition-transform hover:scale-105 active:scale-95"
              >
                Criar álbum grátis
              </Link>
              <Link
                to={registerLink('company')}
                className="w-full sm:w-auto px-8 py-4 rounded-xl border-2 border-white/70 text-white font-bold text-base hover:bg-white/10 transition-colors"
              >
                Criar conta de empresa
              </Link>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
