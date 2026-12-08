import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Image as ImageIcon, ArrowRight, ToggleLeft, ToggleRight, QrCode, Maximize2, Download, Copy, Check, ExternalLink, Tv, Sparkles, Pencil } from 'lucide-react';
import { Event } from '../../types';
import { Card } from '../UI/Card';
import { Badge } from '../UI/Badge';
import { Button } from '../UI/Button';
import { Modal } from '../UI/Modal';
import { EditEventModal } from './EditEventModal';
import { QRCodeCanvas } from 'qrcode.react';
import { getShareableEventUrl, getPresentationUrl } from '../../utils/url';
import { getFotoQrImageSettings } from '../../utils/qrLogo';
import { loadQRCustomization, EVENT_THEMES } from '../../utils/qrThemes';
import toast from 'react-hot-toast';

/** Shared look of the four card actions: same height, full cell width, icon left + label. */
const FOOTER_ACTION =
  'inline-flex h-10 w-full min-w-0 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors focus:outline-hidden focus:ring-2 focus:ring-brand-500 disabled:opacity-60';

interface EventCardProps {
  event: Event;
  onToggleActive?: (id: string, currentStatus: boolean) => void;
  isToggling?: boolean;
  canUseManualPhotoReview?: boolean;
  canUseMessageWall?: boolean;
}

export const EventCard: React.FC<EventCardProps> = ({
  event,
  onToggleActive,
  isToggling = false,
  canUseManualPhotoReview = false,
  canUseMessageWall = false,
}) => {
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  // Generates mobile-friendly URL using LAN IP when on localhost
  const publicUrl = getShareableEventUrl(event.uuid);
  const manageUrl = `/dashboard/event/${event.id || event.uuid}`;

  // Custom QR style if configured
  const customConfig = React.useMemo(() => {
    return loadQRCustomization(event.uuid, event.title);
  }, [event.uuid, event.title]);

  const activeTheme = EVENT_THEMES[customConfig.eventType] || EVENT_THEMES.casamento;

  const qrImageSettings = React.useMemo(() => {
    if (customConfig.iconChoice === 'none') return undefined;
    if (customConfig.iconChoice === 'fotoqr') return getFotoQrImageSettings(280);
    return {
      src: activeTheme.iconSvg,
      height: 52,
      width: 52,
      excavate: true,
    };
  }, [customConfig.iconChoice, activeTheme]);

  const formattedDate = (() => {
    const rawStart = event.start_date || event.event_date;
    if (!rawStart) return 'Data a definir';
    try {
      const dStart = new Date(rawStart.includes('T') ? rawStart : rawStart + 'T00:00:00');
      if (isNaN(dStart.getTime())) return 'Data a definir';

      const datePart = dStart.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });

      const hasStartTime = rawStart.includes('T') && !rawStart.endsWith('T00:00:00.000Z') && !rawStart.endsWith('T00:00:00');
      const timeStart = hasStartTime ? dStart.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : null;

      if (event.end_date) {
        const dEnd = new Date(event.end_date);
        if (!isNaN(dEnd.getTime())) {
          const timeEnd = dEnd.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
          if (timeStart) {
            return `${datePart} • ${timeStart} às ${timeEnd}`;
          }
        }
      }

      return timeStart ? `${datePart} • ${timeStart}` : datePart;
    } catch {
      return 'Data a definir';
    }
  })();

  const storageLabels: Record<string, string> = {
    local: 'Servidor Local',
    fallback: 'Armazenamento local',
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      toast.success('Link copiado!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Erro ao copiar link.');
    }
  };

  const handleDownload = () => {
    const canvas = document.getElementById(`qr-canvas-${event.uuid}`) as HTMLCanvasElement;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.download = `fotoqr-${event.title.toLowerCase().replace(/[^a-z0-9]/gi, '_')}.png`;
    a.href = url;
    a.click();
    toast.success('QR Code baixado!');
  };

  return (
    <>
      <Card hoverable className="flex flex-col justify-between overflow-hidden relative group">
        <div>
          {/* Top Header */}
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                <Badge variant={event.is_active ? 'success' : 'neutral'} dot={event.is_active}>
                  {event.is_active ? 'Recebendo Fotos' : 'Pausado'}
                </Badge>
                <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                  {storageLabels[event.storage_mode] || event.storage_mode}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <Link
                  to={manageUrl}
                  className="block group-hover:text-brand-600 transition-colors flex-1 min-w-0"
                >
                  <h3 className="font-bold text-slate-900 text-lg leading-tight truncate">
                    {event.title}
                  </h3>
                </Link>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsEditModalOpen(true);
                  }}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-brand-600 hover:bg-brand-50 transition-colors shrink-0"
                  title="Editar evento (mantendo o mesmo QR Code)"
                  aria-label="Editar evento"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Clickable QR thumbnail with hover zoom overlay */}
            <button
              type="button"
              onClick={() => setIsQRModalOpen(true)}
              className="relative inline-flex shrink-0 flex-col items-center gap-1 rounded-xl border border-slate-200/80 bg-white p-1.5 text-[11px] font-semibold text-slate-600 transition-all hover:border-brand-500 hover:shadow-md group/qr focus:outline-hidden focus:ring-2 focus:ring-brand-500"
              title="Clique para ampliar o QR Code"
            >
              <QRCodeCanvas
                value={publicUrl}
                size={64}
                level="H"
                imageSettings={getFotoQrImageSettings(64)}
              />
              <span className="inline-flex items-center gap-1">
                <Maximize2 className="h-3 w-3" />
                Ampliar
              </span>
            </button>
          </div>

          {/* Description if present */}
          {event.description && (
            <p className="text-xs text-slate-500 line-clamp-2 mb-4 leading-relaxed">
              {event.description}
            </p>
          )}

          {/* Owner attribution (visible when viewing all events as Super Admin) */}
          {(event.owner_name || event.owner_email) && (
            <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-3 truncate bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-100">
              <span className="font-medium text-slate-600">Criado por:</span>
              <span className="truncate font-semibold text-slate-800" title={event.owner_email || undefined}>
                {event.owner_name || event.owner_email}
              </span>
            </div>
          )}

          {/* Stats Row */}
          <div className="grid grid-cols-2 gap-2 py-3 border-y border-slate-100 text-xs text-slate-600 mb-4">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{formattedDate}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-brand-600 shrink-0" />
              <span className="font-semibold text-slate-800">
                {event.photo_count || 0} {event.photo_count === 1 ? 'foto' : 'fotos'}
              </span>
            </div>
          </div>
        </div>

        {/* Footer Actions: equal-width cells, same height and gap; they never leave the card */}
        <div className="grid grid-cols-2 gap-2">
          {onToggleActive && (
            <button
              type="button"
              onClick={() => onToggleActive(event.id, event.is_active)}
              disabled={isToggling}
              className={`${FOOTER_ACTION} ${
                event.is_active
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  : 'border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
              title={event.is_active ? 'Pausar recebimento de fotos' : 'Reativar recebimento de fotos'}
            >
              {event.is_active ? (
                <ToggleRight className="h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <ToggleLeft className="h-4 w-4 shrink-0 text-slate-400" />
              )}
              <span className="truncate">{event.is_active ? 'Ativo' : 'Pausado'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsQRModalOpen(true)}
            className={`${FOOTER_ACTION} border-slate-300 bg-white text-slate-700 hover:bg-slate-50`}
          >
            <QrCode className="h-4 w-4 shrink-0 text-brand-600" />
            <span className="truncate">QR Code</span>
          </button>

          <a
            href={getPresentationUrl(event.uuid)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${FOOTER_ACTION} border-slate-200 bg-white text-slate-700 hover:bg-slate-50`}
            title="Abrir Modo Apresentação para retroprojetor"
          >
            <Tv className="h-4 w-4 shrink-0 text-slate-600" />
            <span className="truncate">Telão</span>
          </a>

          <Link
            to={manageUrl}
            className={`${FOOTER_ACTION} border-brand-600 bg-brand-600 text-white hover:bg-brand-700 ${onToggleActive ? '' : 'col-span-2'}`}
            title="Gerenciar evento, fotos e links de acesso"
          >
            <ArrowRight className="h-4 w-4 shrink-0" />
            <span className="truncate">Gerenciar</span>
          </Link>
        </div>
      </Card>

      {/* Large QR Code Modal */}
      <Modal
        isOpen={isQRModalOpen}
        onClose={() => setIsQRModalOpen(false)}
        title={event.title}
        description="Aponte a câmera do celular para este QR Code para enviar fotos direto ao álbum."
        maxWidth="md"
      >
        <div className="flex flex-col items-center text-center py-2">
          {/* Prominent High-Contrast QR Code */}
          <div
            className="p-6 rounded-3xl border-4 shadow-xl inline-block mb-4"
            style={{
              backgroundColor: customConfig.bgColor || '#ffffff',
              borderColor: customConfig.fgColor ? `${customConfig.fgColor}25` : '#f1f5f9',
            }}
          >
            <QRCodeCanvas
              id={`qr-canvas-${event.uuid}`}
              value={publicUrl}
              size={280}
              fgColor={customConfig.fgColor || '#000000'}
              bgColor={customConfig.bgColor || '#ffffff'}
              level="H"
              includeMargin={false}
              imageSettings={qrImageSettings}
            />
          </div>

          {/* Wi-Fi & URL notice */}
          <div className="w-full bg-slate-50 border border-slate-200/80 rounded-2xl p-3 mb-4 text-left">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Link do Álbum para Celular:
              </span>
              <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                Pronto para escanear
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                id={`modal-public-url-${event.uuid}`}
                name={`modal_public_url_${event.uuid}`}
                type="text"
                readOnly
                value={publicUrl}
                className="h-11 w-full bg-white border border-slate-200 rounded-lg px-2.5 text-sm text-slate-800 font-mono select-all focus:outline-hidden"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-xs font-semibold shrink-0 transition-colors flex items-center gap-1"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copiado' : 'Copiar'}</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-500 mt-2">
              💡 <strong>Dica de rede local:</strong> Para o celular abrir a página com sucesso, verifique se o aparelho está conectado na <strong>mesma rede Wi-Fi</strong> deste computador.
            </p>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-2 w-full justify-center">
            <Link to={`/dashboard/evento/${event.uuid}/qrcode`} className="inline-flex">
              <Button
                variant="secondary"
                size="sm"
                className="from-brand-50 to-emerald-50 border-brand-200 text-brand-900"
                leftIcon={<Sparkles className="w-4 h-4 text-brand-600" />}
              >
                Personalizar Cores & Temas
              </Button>
            </Link>
            <Button
              variant="primary"
              size="sm"
              onClick={handleDownload}
              leftIcon={<Download className="w-4 h-4" />}
            >
              Baixar QR Code (PNG)
            </Button>
            <a
              href={publicUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex"
            >
              <Button
                variant="outline"
                size="sm"
                leftIcon={<ExternalLink className="w-4 h-4" />}
              >
                Abrir no Navegador
              </Button>
            </a>
          </div>
        </div>
      </Modal>

      {/* Edit Event Modal */}
      <EditEventModal
        event={event}
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        canUseManualPhotoReview={canUseManualPhotoReview}
        canUseMessageWall={canUseMessageWall}
      />
    </>
  );
};
