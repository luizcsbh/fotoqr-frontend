import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  Heart,
  Image,
  Mail,
  MessageCircleHeart,
  Music2,
  QrCode,
  ScanLine,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  TicketCheck,
  Users,
} from 'lucide-react';
import { AdSenseAd, adSlots } from '../components/AdSenseAd';
import { Button } from '../components/UI/Button';
import { useAuth } from '../hooks/useAuth';

const photos = [
  {
    src: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=900&q=85',
    alt: 'Detalhes florais de uma celebração de casamento',
  },
  {
    src: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=500&q=85',
    alt: 'Convidados reunidos em uma festa de casamento',
  },
  {
    src: 'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=500&q=85',
    alt: 'Mesa decorada para uma celebração',
  },
  {
    src: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=500&q=85',
    alt: 'Decoração colorida de uma festa',
  },
  {
    src: 'https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=500&q=85',
    alt: 'Amigos reunidos durante uma celebração',
  },
];

const steps = [
  {
    number: '01',
    icon: QrCode,
    title: 'Crie seu evento',
    description: 'Personalize o álbum, prepare convites e deixe tudo pronto em um só painel.',
  },
  {
    number: '02',
    icon: Smartphone,
    title: 'Compartilhe o QR Code',
    description: 'Coloque o código nas mesas, no convite ou no telão. É só apontar a câmera.',
  },
  {
    number: '03',
    icon: Camera,
    title: 'Viva e reveja',
    description: 'As fotos chegam ao álbum durante a festa. Depois, baixe tudo em um arquivo.',
  },
];

const features = [
  {
    icon: Image,
    title: 'Álbum colaborativo',
    description: 'Reúna as fotos de todos em um só lugar, em alta qualidade e sem depender de grupos de mensagem.',
  },
  {
    icon: TicketCheck,
    title: 'Convites e confirmações',
    description: 'Envie convites digitais, acompanhe confirmações e organize a lista de convidados.',
  },
  {
    icon: ScanLine,
    title: 'Check-in por QR Code',
    description: 'Valide os convites na entrada pelo celular e acompanhe as chegadas em tempo real.',
  },
  {
    icon: ShieldCheck,
    title: 'Você no controle',
    description: 'Revise as fotos antes de publicar e escolha o que aparece no álbum ou no telão.',
  },
  {
    icon: MessageCircleHeart,
    title: 'Recados que ficam',
    description: 'Deixe os convidados escreverem mensagens especiais para guardar junto das lembranças.',
  },
  {
    icon: Music2,
    title: 'A trilha da festa',
    description: 'Receba pedidos de música dos convidados e acompanhe tudo em um painel para o DJ.',
  },
  {
    icon: Star,
    title: 'Pesquisa de satisfação',
    description: 'Configure os serviços para avaliação. Cinco dias após o evento, convidados com presença validada podem avaliar de 1 a 5 estrelas pelo link enviado por e-mail ou WhatsApp.',
  },
];

const faqs = [
  {
    question: 'Meus convidados precisam instalar um aplicativo?',
    answer: 'Não. Eles apontam a câmera para o QR Code e enviam as fotos pelo navegador do celular, sem instalar nada ou criar uma conta.',
  },
  {
    question: 'As fotos perdem qualidade?',
    answer: 'As fotos são otimizadas para até 2048 px no lado maior, em JPEG de alta qualidade. Ficam nítidas no telão e nas redes, e muito melhores do que fotos repassadas por aplicativos de mensagem.',
  },
  {
    question: 'Posso escolher quais fotos aparecem?',
    answer: 'Sim. Você pode revisar, aprovar ou remover fotos pelo painel.',
  },
  {
    question: 'Funciona só para casamentos?',
    answer: 'Não. Você pode usar o FotoQREventos em aniversários, formaturas, festas de família, eventos corporativos e outras celebrações.',
  },
];

export const LandingPage: React.FC = () => {
  const { isAuthenticated, user } = useAuth();
  const createEventPath = isAuthenticated ? '/dashboard/criar-evento' : '/login?mode=register';

  return (
    <div className="overflow-hidden bg-white text-slate-900">
      <section className="relative isolate bg-canvas">
        <div className="pointer-events-none absolute -right-36 -top-32 -z-10 h-[34rem] w-[34rem] rounded-full bg-brand-100/70 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-48 left-0 -z-10 h-96 w-96 rounded-full bg-rose-100/50 blur-3xl" />

        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-12 sm:px-6 sm:pb-24 sm:pt-16 lg:grid-cols-2 lg:gap-10 lg:px-8 lg:pb-28 lg:pt-20">
          <div className="max-w-2xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/80 px-3.5 py-2 text-xs font-bold tracking-wide text-brand-800 shadow-sm">
              <Sparkles className="h-4 w-4 text-brand-600" />
              SUAS MEMÓRIAS, DO JEITO QUE MERECEM
            </div>

            <h1 className="text-[2.7rem] font-black leading-[1.05] tracking-[-0.045em] text-slate-950 sm:text-6xl lg:text-[4.25rem]">
              A festa passa.
              <span className="mt-1 block text-brand-700">As lembranças</span>
              ficam com você.
            </h1>

            <p className="mt-6 max-w-xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
              Reúna as fotos de todo mundo em um álbum colaborativo. Um QR Code conecta seus convidados às memórias do evento — sem aplicativo e sem complicação.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to={createEventPath} className="w-full sm:w-auto">
                <Button
                  size="lg"
                  className="w-full rounded-full px-7 sm:w-auto"
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Criar meu evento
                </Button>
              </Link>
              <a href="#como-funciona" className="w-full sm:w-auto">
                <Button
                  size="lg"
                  variant="secondary"
                  className="w-full rounded-full border-slate-200 bg-white px-7 sm:w-auto"
                  leftIcon={<ArrowDown className="h-4 w-4" />}
                >
                  Veja como funciona
                </Button>
              </a>
            </div>

            <div className="mt-8 flex flex-wrap gap-2 text-xs font-medium text-slate-600 sm:text-sm">
              {['Sem app para convidados', 'Fotos em alta qualidade', 'Você aprova o que aparece'].map((item) => (
                <span key={item} className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/80 px-3 py-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-600" />
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[620px] lg:ml-auto">
            <div className="absolute -left-5 top-12 hidden h-24 w-24 rounded-full border border-brand-200 lg:block" />
            <div className="absolute -right-7 bottom-10 hidden h-36 w-36 rounded-full bg-rose-100/70 lg:block" />

            <div className="relative rounded-[2rem] border border-white bg-white p-3 shadow-[0_30px_90px_-35px_rgba(15,23,42,0.3)] sm:p-5">
              <div className="flex items-center justify-between gap-3 px-1 pb-4 sm:px-2">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                    <Heart className="h-5 w-5 fill-brand-100" />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-slate-900">Casamento Ana & Pedro</p>
                    <p className="mt-0.5 text-xs text-slate-500">Exemplo de álbum compartilhado</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700 sm:text-xs">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
                  Prévia
                </span>
              </div>

              <div className="grid aspect-[1.2] grid-cols-3 grid-rows-2 gap-2 overflow-hidden rounded-2xl bg-slate-100 sm:aspect-[1.55] sm:gap-3">
                {photos.map((photo, index) => (
                  <div key={photo.src} className={`relative overflow-hidden ${index === 0 ? 'col-span-2' : ''}`}>
                    <img
                      src={photo.src}
                      alt={photo.alt}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-[auto_1fr_auto] items-center gap-3 px-1 pt-4 sm:px-2">
                <div className="flex -space-x-2">
                  {photos.slice(0, 3).map((photo, index) => (
                    <img
                      key={photo.src}
                      src={photo.src}
                      alt=""
                      className="h-8 w-8 rounded-full border-2 border-white object-cover"
                      style={{ zIndex: photos.length - index }}
                    />
                  ))}
                </div>
                <p className="min-w-0 text-xs font-semibold leading-5 text-slate-500 sm:text-sm">Fotos compartilhadas pelo grupo</p>
                <div className="rounded-xl bg-brand-50 p-2 text-brand-700">
                  <QrCode className="h-5 w-5" />
                </div>
              </div>
            </div>

            <div className="mt-3 flex w-full items-center gap-3 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-xl sm:p-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-700 text-white">
                <Smartphone className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-extrabold text-slate-900 sm:text-sm">É só apontar a câmera</p>
                <p className="mt-0.5 text-[11px] leading-4 text-slate-500 sm:text-xs">O álbum abre direto no celular.</p>
              </div>
            </div>

          </div>
        </div>

        <div className="border-t border-slate-200/70 bg-white/60">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-2.5 px-4 py-5 sm:gap-3 sm:px-6 lg:px-8">
            <span className="px-2 text-[10px] font-extrabold tracking-[0.16em] text-slate-400 sm:text-xs">
              FEITO PARA CELEBRAR
            </span>
            {['Casamentos', 'Aniversários', 'Formaturas', 'Eventos de equipe', 'Reuniões de família'].map((eventType) => (
              <span key={eventType} className="rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 sm:text-sm">
                {eventType}
              </span>
            ))}
          </div>
        </div>
      </section>

      <AdSenseAd
        slot={adSlots.landing}
        placement="página inicial"
        className="py-6"
        disabled={Boolean(user?.plan?.features?.hideAds)}
      />

      <section id="como-funciona" className="scroll-mt-24 bg-white py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
            <div className="max-w-xl">
              <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-brand-700">Simples para todo mundo</p>
              <h2 className="mt-4 text-3xl font-black tracking-tight text-slate-950 sm:text-5xl">
                Do primeiro clique à última foto.
              </h2>
            </div>
            <p className="max-w-xl text-base leading-7 text-slate-600 lg:justify-self-end">
              Você cuida da festa. O FotoQREventos deixa o caminho livre para os convidados compartilharem cada momento.
            </p>
          </div>

          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {steps.map(({ number, icon: Icon, title, description }) => (
              <article key={number} className="rounded-3xl border border-slate-200 bg-canvas p-7 transition-transform hover:-translate-y-1 sm:p-8">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-black tracking-widest text-brand-700">{number}</span>
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-brand-700 shadow-sm">
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
                <h3 className="mt-8 text-xl font-extrabold text-slate-950">{title}</h3>
                <p className="mt-3 text-sm leading-6 text-slate-600">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-canvas py-20 text-slate-900 sm:py-28">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-20 lg:px-8">
          <div className="max-w-xl">
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-brand-700">Um lugar para cada lembrança</p>
            <h2 className="mt-4 text-3xl font-black leading-tight tracking-tight text-slate-950 sm:text-5xl">
              Chega de fotos perdidas em conversas diferentes.
            </h2>
            <p className="mt-5 text-base leading-7 text-slate-600">
              Os melhores momentos acontecem longe da câmera oficial. Com um álbum colaborativo, cada convidado ajuda a contar a história completa.
            </p>
            <ul className="mt-8 space-y-4">
              {[
                'Envio rápido pelo navegador do celular',
                'Galeria atualizada durante o evento',
                'Fotos em alta qualidade, prontas para baixar',
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm font-medium text-slate-700">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                    <Check className="h-3 w-3" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <Link to={createEventPath} className="mt-9 inline-flex">
              <span className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-800">
                Quero reunir minhas fotos <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          </div>

          <div className="relative mx-auto w-full max-w-lg">
            <div className="absolute -inset-4 rounded-[2rem] bg-brand-400/10 blur-2xl" />
            <div className="relative rounded-[1.75rem] border border-brand-900 bg-[#132b25] p-5 text-white shadow-2xl sm:p-7">
              <div className="flex items-center justify-between border-b border-white/10 pb-5">
                <div>
                  <p className="text-sm font-bold">Álbum do evento</p>
                  <p className="mt-1 text-xs text-slate-400">Uma galeria, muitos olhares</p>
                </div>
                <div className="rounded-xl bg-brand-400/15 p-2.5 text-brand-300">
                  <Camera className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3">
                {photos.map((photo, index) => (
                  <div key={photo.src} className={`relative overflow-hidden rounded-2xl ${index === 0 ? 'col-span-2 h-52 sm:h-64' : 'h-28 sm:h-36'}`}>
                    <img src={photo.src} alt={photo.alt} loading="lazy" className="h-full w-full object-cover" />
                    {index === 0 && (
                      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-black/60 to-transparent p-4">
                        <div>
                          <p className="text-sm font-bold">Os momentos que viraram história</p>
                          <p className="mt-1 text-xs text-white/80">Compartilhados pelos convidados</p>
                        </div>
                        <span className="rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold backdrop-blur">GALERIA</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <div className="mt-5 flex items-center justify-between rounded-2xl bg-white/5 px-4 py-3">
                <span className="text-xs font-medium text-slate-300">Tudo reunido. Do seu jeito.</span>
                <div className="flex -space-x-2">
                  {photos.map((photo) => (
                    <img key={photo.src} src={photo.src} alt="" className="h-7 w-7 rounded-full border-2 border-[#203b34] object-cover" />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="recursos" className="scroll-mt-24 bg-canvas py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-brand-700">Mais do que um álbum</p>
            <h2 className="mt-4 text-3xl font-black tracking-tight text-slate-950 sm:text-5xl">
              Tudo para o seu evento acontecer bem.
            </h2>
            <p className="mt-5 text-base leading-7 text-slate-600">
              Memórias, convidados e equipe: recursos que trabalham juntos para você aproveitar o momento.
            </p>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, description }) => (
              <article key={title} className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg sm:p-7">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-lg font-extrabold text-slate-950">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
              </article>
            ))}
          </div>

          <div className="mt-8 flex flex-col items-center justify-between gap-5 rounded-3xl bg-white p-6 sm:flex-row sm:p-8">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
                <Mail className="h-5 w-5" />
              </div>
              <div>
                <p className="font-bold text-slate-900">Um convite que já começa a contar a história.</p>
                <p className="mt-1 text-sm text-slate-500">Convites digitais com confirmação e QR Code individual.</p>
              </div>
            </div>
            <Link to="/planos" className="inline-flex shrink-0 items-center gap-2 text-sm font-bold text-brand-700 hover:text-brand-800">
              Conheça os planos <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-white py-20 sm:py-28">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:px-8">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-brand-700">Para celebrar junto</p>
            <h2 className="mt-4 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
              Cada pessoa vê a festa de um jeito. Agora você pode guardar todos eles.
            </h2>
            <p className="mt-5 text-base leading-7 text-slate-600">
              De um brinde inesperado à pista cheia: deixe seus convidados registrarem os detalhes que talvez passassem despercebidos.
            </p>
            <Link to={createEventPath} className="mt-7 inline-flex">
              <Button rightIcon={<ArrowRight className="h-4 w-4" />} className="rounded-full px-6">
                Começar gratuitamente
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {photos.map((photo, index) => (
              <div key={photo.src} className={`relative overflow-hidden rounded-3xl ${index === 0 ? 'col-span-2 h-64 sm:h-80' : 'h-36 sm:h-48'}`}>
                <img src={photo.src} alt={photo.alt} loading="lazy" className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/35 to-transparent" />
                {index === 0 && (
                  <div className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full bg-white/90 px-3 py-2 text-xs font-bold text-slate-800 backdrop-blur">
                    <Users className="h-4 w-4 text-brand-700" />
                    Momentos de todo mundo
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="duvidas" className="scroll-mt-24 bg-canvas py-20 sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[0.7fr_1.3fr] lg:px-8">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-brand-700">Pode perguntar</p>
            <h2 className="mt-4 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">Dúvidas frequentes</h2>
            <p className="mt-4 max-w-sm text-sm leading-6 text-slate-600">
              Ainda quer saber mais? Crie seu evento e explore os recursos sem compromisso.
            </p>
          </div>
          <div className="space-y-3">
            {faqs.map(({ question, answer }) => (
              <details key={question} className="group rounded-2xl border border-slate-200 bg-white p-5 open:shadow-sm sm:p-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold text-slate-900">
                  {question}
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700 transition-transform group-open:rotate-45">
                    <span className="text-xl font-normal leading-none">+</span>
                  </span>
                </summary>
                <p className="mt-3 max-w-2xl pr-8 text-sm leading-6 text-slate-600">{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 py-16 sm:px-6 sm:py-24">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-brand-700 px-6 py-14 text-center text-white sm:px-12 sm:py-20">
          <div className="pointer-events-none absolute -left-16 -top-32 h-72 w-72 rounded-full border-[40px] border-white/5" />
          <div className="pointer-events-none absolute -bottom-44 -right-20 h-96 w-96 rounded-full bg-brand-500/50 blur-3xl" />
          <div className="relative mx-auto max-w-3xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
              <Heart className="h-6 w-6 fill-white" />
            </div>
            <h2 className="mt-6 text-3xl font-black tracking-tight sm:text-5xl">
              A próxima grande lembrança começa aqui.
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-brand-50 sm:text-lg">
              Crie seu evento, compartilhe o QR Code e deixe todo mundo fazer parte do álbum.
            </p>
            <Link to={createEventPath} className="mt-8 inline-flex">
              <span className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-extrabold text-brand-800 shadow-lg transition-transform hover:-translate-y-0.5">
                Criar meu evento <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
