import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Card } from '../components/UI/Card';
import { Button } from '../components/UI/Button';
import { Badge } from '../components/UI/Badge';
import {
  Calendar,
  MapPin,
  FileDown,
  Share2,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  Download,
  Copy,
  LayoutTemplate,
  ExternalLink,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { invitationService } from '../services/invitation.service';
import { PublicInvitation } from '../types';
import { resolveInvitationLook } from '../utils/invitationTemplates';
import { buildGoogleMapsSearchUrl, isValidMapsUrl } from '../utils/maps';

export const PublicInvitationPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<PublicInvitation | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [savingMarketingConsent, setSavingMarketingConsent] = useState(false);

  useEffect(() => {
    const fetchInvite = async () => {
      if (!token) return;
      try {
        setLoading(true);
        const res = await invitationService.getPublicInvitation(token);
        setData(res);
        setMarketingConsent(res.marketingConsent);
      } catch (err: any) {
        toast.error('Convite não encontrado ou cancelado.');
      } finally {
        setLoading(false);
      }
    };

    fetchInvite();
  }, [token]);

  const saveMarketingConsent = async () => {
    if (!token || !data?.canOptIntoMarketing) return;
    try {
      setSavingMarketingConsent(true);
      const saved = await invitationService.setPublicMarketingConsent(token, marketingConsent);
      setMarketingConsent(saved);
      setData((current) => current ? { ...current, marketingConsent: saved } : current);
      toast.success(saved ? 'Consentimento registrado.' : 'Preferência de e-mail atualizada.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Não foi possível salvar sua preferência.');
    } finally {
      setSavingMarketingConsent(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!data || !token) return;
    try {
      setDownloading(true);
      // The guest is not logged in: download by the link token (download by id is admin-only)
      await invitationService.downloadPublicPdf(
        token,
        `convite-${data.guest.name.toLowerCase().replace(/\s+/g, '-')}.pdf`
      );
      toast.success('Download do convite em PDF iniciado!');
    } catch {
      toast.error('Erro ao baixar o convite em PDF.');
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadQrCode = () => {
    if (!data?.invitation.qrCodeUrl) return;
    try {
      const link = document.createElement('a');
      link.href = data.invitation.qrCodeUrl;
      link.download = `qrcode-${data.guest.name.toLowerCase().replace(/\s+/g, '-')}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success('Download do QR Code concluído!');
    } catch {
      toast.error('Erro ao baixar a imagem do QR Code.');
    }
  };

  // Same code the QR carries: the gate staff can type it in the scanner when the camera fails
  const handleCopyToken = async () => {
    if (!data?.invitation.entryCode) return;
    try {
      await navigator.clipboard.writeText(data.invitation.entryCode);
      toast.success('Código do convite copiado!');
    } catch {
      toast.error('Não foi possível copiar o código.');
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Convite: ${data?.event.title}`,
          text: `Olá ${data?.guest.name}, aqui está seu convite individual para ${data?.event.title}!`,
          url: window.location.href,
        });
      } catch {
        // Share cancelled
      }
    } else {
      try {
        await navigator.clipboard.writeText(window.location.href);
        toast.success('Link do convite copiado para a área de transferência!');
      } catch {
        toast.error('Não foi possível copiar o link. Copie-o da barra de endereços.');
      }
    }
  };

  const handleAddToCalendar = () => {
    if (!data?.event.startAt) {
      toast.error('A data do evento não está disponível para adicionar à agenda.');
      return;
    }

    const startDate = new Date(data.event.startAt);
    if (Number.isNaN(startDate.getTime())) {
      toast.error('A data do evento é inválida.');
      return;
    }

    const suppliedEndDate = data.event.endAt ? new Date(data.event.endAt) : null;
    const endDate =
      suppliedEndDate && !Number.isNaN(suppliedEndDate.getTime()) && suppliedEndDate > startDate
        ? suppliedEndDate
        : new Date(startDate.getTime() + 2 * 60 * 60 * 1000);
    const formatDate = (date: Date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    const escapeText = (value: string) =>
      value.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
    const calendarLines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//FotoQREventos//Convite Digital//PT-BR',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:${data.invitation.id}-${data.event.uuid}@fotoqreventos`,
      `DTSTAMP:${formatDate(new Date())}`,
      `DTSTART:${formatDate(startDate)}`,
      `DTEND:${formatDate(endDate)}`,
      `SUMMARY:${escapeText(data.event.title)}`,
      `DESCRIPTION:${escapeText(
        `Convite individual de ${data.guest.name}. Apresente o QR Code na entrada.\n${
          data.event.locationMapsUrl ? `Mapa: ${data.event.locationMapsUrl}\n` : ''
        }${window.location.href}`
      )}`,
      ...(data.event.location ? [`LOCATION:${escapeText(data.event.location)}`] : []),
      `URL:${window.location.href}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ];
    const calendarFile = new Blob([calendarLines.join('\r\n')], {
      type: 'text/calendar;charset=utf-8',
    });
    const downloadUrl = URL.createObjectURL(calendarFile);
    const link = document.createElement('a');
    const fileName = data.event.title
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'evento';
    link.href = downloadUrl;
    link.download = `${fileName}.ics`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 60_000);
    toast.success('Arquivo da agenda baixado. Abra-o para salvar o evento.');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
        <div className="text-slate-600 text-sm font-medium">Carregando seu convite digital...</div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
        <Card className="max-w-md p-8 text-center bg-white space-y-4 shadow-xl">
          <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
          <h2 className="text-xl font-bold text-slate-800">Convite Não Encontrado</h2>
          <p className="text-sm text-slate-600">
            Este convite pode ter sido cancelado, reemitido ou o link está incorreto. Entre em contato com a organização do evento.
          </p>
        </Card>
      </div>
    );
  }

  const { invitation, guest, event } = data;
  // Ready-made template (logo, background, colors) unless the owner uploaded their own images
  const look = resolveInvitationLook({
    templateId: event.invitationTemplate,
    coverImage: event.coverImage,
    backgroundImage: event.backgroundImage,
  });
  const backgroundLayer = look.backgroundCss;
  const coverImage = look.logoSrc;
  const isUsed = invitation.usedEntries >= invitation.maxEntries;
  const isCancelled = invitation.status === 'cancelled';

  // Format date similar to example: "28 de nov de 2026 às 21:00"
  const formattedEventDate = event.startAt
    ? new Date(event.startAt).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  // Parse location into multiple lines if present
  const locationLines = event.location
    ? event.location.split('\n').filter(Boolean)
    : [];

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 sm:p-6 py-12 relative"
      style={{
        // A template background is designed to be seen; an uploaded photo is softened behind the card
        background: backgroundLayer
          ? look.isTemplateBackground
            ? backgroundLayer
            : `linear-gradient(rgba(251, 250, 247, 0.92), rgba(251, 250, 247, 0.96)), ${backgroundLayer}`
          : '#fbfaf7',
        backgroundAttachment: backgroundLayer ? 'fixed' : undefined,
      }}
    >
      <div className="w-full max-w-lg space-y-6 relative z-10">
        {/* Main Card with Official Layout (Inspired by AssessoriaVIP/Chromos example) */}
        <div className={`bg-white rounded-[32px] shadow-2xl p-8 sm:p-12 text-center border border-slate-100 space-y-6 ${look.fontClass}`}>
          {/* Top Logo / Circular Emblem if provided */}
          {coverImage ? (
            <div className="max-w-[130px] mx-auto rounded-full overflow-hidden">
              <img
                src={coverImage}
                alt={event.title}
                className="w-full h-auto object-contain mx-auto max-h-32"
              />
            </div>
          ) : (
            <div className="w-20 h-20 mx-auto rounded-full bg-amber-50/80 border border-amber-200/90 flex flex-col items-center justify-center text-[10px] text-amber-800 font-serif p-1">
              <span className="italic text-[11px] font-medium">Vamos celebrar!</span>
              <span className="font-bold uppercase tracking-wider text-[8px] mt-0.5 opacity-80">CONVITE OFICIAL</span>
            </div>
          )}

          {/* Event Title in distinctive Cyan / Blue */}
          <div>
            {look.tagline && (
              <p className="text-sm font-semibold text-slate-500 mb-1">{look.tagline}</p>
            )}
            <h1
              className="text-3xl sm:text-4xl sm:leading-10 font-extrabold tracking-tight leading-tight"
              style={{ color: look.titleColor }}
            >
              {event.title}
            </h1>
            {event.category && (
              <p className="text-xs uppercase tracking-wider text-slate-400 font-bold mt-1">
                {event.category}
              </p>
            )}
          </div>

          {/* Date, Ceremony, Reception & Address */}
          <div className="space-y-2 text-sm sm:text-base text-slate-700 font-medium inline-block text-left pt-1">
            {formattedEventDate && (
              <p className="flex items-center gap-2.5">
                <Calendar className="w-5 h-5 shrink-0" style={{ color: look.accentColor }} />
                <span>{formattedEventDate}</span>
              </p>
            )}

            {locationLines.length > 0 ? (
              <div className="space-y-1.5">
                {locationLines.map((line, idx) => {
                  const lineHref =
                    locationLines.length === 1 && event.locationMapsUrl && isValidMapsUrl(event.locationMapsUrl)
                      ? event.locationMapsUrl
                      : buildGoogleMapsSearchUrl(line);

                  return (
                    <a
                      key={idx}
                      href={lineHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Abrir endereço no Google Maps"
                      className="flex items-center gap-2.5 group underline decoration-slate-300 underline-offset-4 hover:decoration-current transition-colors"
                    >
                      <MapPin className="w-5 h-5 shrink-0" style={{ color: look.accentColor }} />
                      <span className="group-hover:opacity-80">{line}</span>
                      <ExternalLink
                        className="w-3.5 h-3.5 shrink-0 opacity-65 group-hover:opacity-100"
                        style={{ color: look.accentColor }}
                      />
                    </a>
                  );
                })}
                {locationLines.length > 1 && event.locationMapsUrl && isValidMapsUrl(event.locationMapsUrl) && (
                  <a
                    href={event.locationMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold underline underline-offset-2 pt-0.5"
                    style={{ color: look.accentColor }}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Abrir localização principal no Google Maps</span>
                  </a>
                )}
              </div>
            ) : event.location ? (
              <a
                href={
                  event.locationMapsUrl && isValidMapsUrl(event.locationMapsUrl)
                    ? event.locationMapsUrl
                    : buildGoogleMapsSearchUrl(event.location)
                }
                target="_blank"
                rel="noopener noreferrer"
                title="Abrir endereço no Google Maps"
                className="flex items-center gap-2.5 group underline decoration-slate-300 underline-offset-4 hover:decoration-current transition-colors"
              >
                <MapPin className="w-5 h-5 shrink-0" style={{ color: look.accentColor }} />
                <span className="group-hover:opacity-80">{event.location}</span>
                <ExternalLink
                  className="w-3.5 h-3.5 shrink-0 opacity-65 group-hover:opacity-100"
                  style={{ color: look.accentColor }}
                />
              </a>
            ) : event.locationMapsUrl && isValidMapsUrl(event.locationMapsUrl) ? (
              <a
                href={event.locationMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 underline underline-offset-4"
                style={{ color: look.accentColor }}
              >
                <MapPin className="w-5 h-5 shrink-0" />
                <span>Ver localização no Google Maps</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            ) : null}
          </div>

          {/* Personalized Invitation Message with Guest Name highlighted */}
          <div className="border-t border-slate-100 pt-5">
            <p className="text-sm sm:text-base sm:leading-6 text-slate-600 leading-relaxed">
              Aqui está o QR Code do convite{' '}
              <strong className="font-bold" style={{ color: look.accentColor }}>{guest.name}</strong>,
              <br className="hidden sm:inline" /> que deve ser apresentado na recepção do evento.
            </p>
            {guest.category && guest.category !== 'Geral' && (
              <div className="mt-2">
                <Badge variant={guest.category === 'VIP' ? 'warning' : 'info'}>
                  {guest.category}
                </Badge>
              </div>
            )}
          </div>

          {/* QR Code Presentation */}
          <div className="pt-2">
            {isCancelled ? (
              <div className="p-6 bg-rose-50 rounded-2xl border border-rose-200 text-rose-700 space-y-2">
                <AlertCircle className="w-8 h-8 mx-auto" />
                <p className="font-bold text-sm">Convite Cancelado</p>
                <p className="text-xs">Este convite foi revogado pela organização.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {isUsed ? (
                  <div className="p-6 bg-slate-100 rounded-2xl border border-slate-200 text-slate-700 space-y-2">
                    <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                    <p className="font-bold text-sm">Convite Já Utilizado</p>
                    <p className="text-xs">Entrada registrada na portaria do evento.</p>
                  </div>
                ) : (
                  <div className="inline-block p-4 bg-white rounded-2xl border-2 border-slate-900 shadow-md">
                    <img
                      src={invitation.qrCodeUrl}
                      alt="QR Code do Convite"
                      className="w-56 h-56 sm:w-64 sm:h-64 mx-auto object-contain"
                    />
                  </div>
                )}
                <div className="max-w-sm mx-auto rounded-2xl border-2 border-indigo-200 bg-indigo-50 p-4 shadow-sm">
                  <p className="text-xs uppercase tracking-wider text-indigo-800 font-bold">
                    Código curto para digitar na portaria
                  </p>
                  {invitation.entryCode ? (
                    <>
                      <div className="flex items-center justify-center gap-3 mt-2">
                        <code className="text-2xl sm:text-3xl font-extrabold tracking-[0.2em] text-slate-900 font-mono select-all break-all">
                          {invitation.entryCode}
                        </code>
                        <button
                          type="button"
                          onClick={handleCopyToken}
                          className="inline-flex items-center gap-1.5 text-xs font-bold min-h-10 px-3 py-1 shrink-0 text-indigo-800 bg-white border border-indigo-200 hover:bg-indigo-100 rounded-lg transition-colors"
                          title="Copiar código"
                          aria-label="Copiar código do convite"
                        >
                          <Copy className="w-4 h-4" />
                          <span>Copiar</span>
                        </button>
                      </div>
                      <p className="text-xs text-indigo-900 mt-2">
                        {isUsed
                          ? 'Este código já foi validado na portaria.'
                          : 'São 8 caracteres. Use se o QR Code não puder ser lido.'}
                      </p>
                    </>
                  ) : (
                    <p className="text-sm text-rose-700 font-medium mt-2">
                      Código indisponível. Entre em contato com a organização do evento.
                    </p>
                  )}
                </div>
                {!isUsed && (
                  <p className="text-xs text-slate-500 font-medium">
                    Entradas permitidas: <strong>{invitation.maxEntries}</strong>
                  </p>
                )}
              </div>
            )}
          </div>

          {data.canOptIntoMarketing && (
            <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left">
              <p className="text-sm font-bold text-slate-800">Mala direta da organização</p>
              <p className="mt-1 text-xs leading-5 text-slate-600">
                Autorize o envio de novidades e convites futuros por e-mail. A adesão é opcional e pode ser cancelada a qualquer momento.
              </p>
              <label className="mt-3 flex items-start gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={marketingConsent}
                  onChange={(event) => setMarketingConsent(event.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-indigo-600"
                />
                <span>Quero receber campanhas e novidades por e-mail.</span>
              </label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={saveMarketingConsent}
                isLoading={savingMarketingConsent}
                className="mt-3"
              >
                Salvar preferência
              </Button>
            </section>
          )}

          {/* Action Buttons */}
          <div className="space-y-3 pt-3">
            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={handleDownloadQrCode}
              disabled={isCancelled || isUsed}
              className="w-full flex items-center justify-center gap-2 shadow-md text-white rounded-xl hover:brightness-110"
              style={{ backgroundColor: look.buttonColor }}
              leftIcon={<Download className="w-5 h-5" />}
            >
              Baixar Imagem do QR Code
            </Button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={handleShare}
                className="w-full min-w-0 whitespace-normal flex items-center justify-center gap-2 rounded-xl border-slate-200"
                leftIcon={<Share2 className="w-4 h-4" style={{ color: look.buttonColor }} />}
              >
                Compartilhar
              </Button>

              <Button
                type="button"
                variant="secondary"
                size="md"
                disabled={downloading}
                onClick={handleDownloadPdf}
                className="w-full min-w-0 whitespace-normal flex items-center justify-center gap-2 rounded-xl"
                leftIcon={<FileDown className="w-4 h-4 text-slate-700" />}
              >
                Baixar PDF
              </Button>

              <Button
                type="button"
                variant="outline"
                size="md"
                disabled={!event.startAt}
                onClick={handleAddToCalendar}
                className="w-full min-w-0 whitespace-normal flex items-center justify-center gap-2 rounded-xl border-slate-200"
                leftIcon={<Calendar className="w-4 h-4" style={{ color: look.buttonColor }} />}
              >
                Adicionar à agenda
              </Button>

              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => window.open(`/placa/${token}`, '_blank')}
                className="w-full min-w-0 whitespace-normal flex items-center justify-center gap-2 rounded-xl border-slate-200"
                leftIcon={<LayoutTemplate className="w-4 h-4" style={{ color: look.buttonColor }} />}
              >
                Placa de Mesa
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
