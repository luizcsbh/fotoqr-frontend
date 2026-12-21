import React, { useState, useEffect } from 'react';
import { Card } from '../UI/Card';
import { Button } from '../UI/Button';
import { Modal } from '../UI/Modal';
import { Badge } from '../UI/Badge';
import { EmptyState } from '../UI/EmptyState';
import { Pagination } from '../UI/Pagination';
import {
  Users,
  UserPlus,
  Upload,
  Search,
  Trash2,
  Mail,
  Phone,
  QrCode,
  FileSpreadsheet,
  Save,
  Download,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAlert } from '../../hooks/useAlert';
import { invitationService } from '../../services/invitation.service';
import { Guest, GuestCategory } from '../../types';

interface GuestManagerProps {
  eventId: string | number;
  onInvitationsUpdated?: () => void;
}

const CATEGORIES: GuestCategory[] = ['VIP', 'Convidado', 'Equipe', 'Imprensa', 'Organizador', 'Personalizado'];

export const GuestManager: React.FC<GuestManagerProps> = ({ eventId, onInvitationsUpdated }) => {
  const { showConfirm } = useAlert();
  const [guests, setGuests] = useState<Guest[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  
  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [downloadingTemplate, setDownloadingTemplate] = useState<'xlsx' | 'csv' | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState<GuestCategory>('Convidado');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchGuests = async (targetPage = page, targetLimit = limit, targetSearch = appliedSearch) => {
    try {
      setLoading(true);
      const res = await invitationService.listGuests(eventId, {
        search: targetSearch || undefined,
        category: categoryFilter || undefined,
        page: targetPage,
        limit: targetLimit,
      });
      setGuests(res.data || []);
      setTotal(res.pagination?.total ?? 0);
      setTotalPages(Math.max(1, res.pagination?.totalPages ?? 1));
    } catch (err: any) {
      toast.error('Erro ao carregar lista de convidados.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchGuests(page, limit, appliedSearch);
  }, [eventId, categoryFilter, page, limit, appliedSearch]);

  useEffect(() => {
    const trimmed = search.trim();
    const timer = setTimeout(() => {
      if (trimmed !== appliedSearch) {
        setPage(1);
        setAppliedSearch(trimmed);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [search, appliedSearch]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = search.trim();
    if (page !== 1) {
      setPage(1);
    }
    setAppliedSearch(trimmed);
  };

  const handleAddGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Informe o nome do convidado.');
      return;
    }

    try {
      setSubmitting(true);
      const guest = await invitationService.createGuest(eventId, {
        name,
        email: email || undefined,
        phone: phone || undefined,
        category,
        notes: notes || undefined,
      });

      toast.success(`Convidado "${guest.name}" adicionado!`);
      setShowAddModal(false);
      setName('');
      setEmail('');
      setPhone('');
      setNotes('');
      if (page !== 1) setPage(1);
      else void fetchGuests(1, limit, appliedSearch);
      if (onInvitationsUpdated) onInvitationsUpdated();
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao cadastrar convidado.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importFile) {
      toast.error('Selecione uma planilha CSV ou XLSX.');
      return;
    }

    try {
      setImporting(true);
      const res = await invitationService.importGuests(eventId, importFile);
      toast.success(
        `Importação concluída: ${res.imported} adicionados, ${res.duplicates} duplicados ignorados.`
      );
      setShowImportModal(false);
      setImportFile(null);
      if (page !== 1) setPage(1);
      else void fetchGuests(1, limit, appliedSearch);
      if (onInvitationsUpdated) onInvitationsUpdated();
    } catch (err: any) {
      toast.error(err?.message || 'Erro na importação de convidados.');
    } finally {
      setImporting(false);
    }
  };

  const handleDownloadTemplate = async (format: 'xlsx' | 'csv') => {
    try {
      setDownloadingTemplate(format);
      await invitationService.downloadGuestImportTemplate(format);
      toast.success(`Planilha modelo (.${format}) baixada!`);
    } catch (err: any) {
      toast.error(err?.message || 'Não foi possível baixar a planilha modelo.');
    } finally {
      setDownloadingTemplate(null);
    }
  };

  const handleDelete = async (guestId: number, guestName: string) => {
    const confirmed = await showConfirm({
      title: 'Remover Convidado',
      message: `Tem certeza que deseja remover ${guestName}? O convite vinculado também será cancelado.`,
      variant: 'danger',
      confirmText: 'Sim, remover',
      cancelText: 'Cancelar',
    });
    if (!confirmed) return;

    try {
      await invitationService.deleteGuest(eventId, guestId);
      toast.success('Convidado removido.');
      const nextPage = guests.length <= 1 && page > 1 ? page - 1 : page;
      if (nextPage !== page) setPage(nextPage);
      else void fetchGuests(nextPage, limit, appliedSearch);
      if (onInvitationsUpdated) onInvitationsUpdated();
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao remover convidado.');
    }
  };

  const handleGenerateInvite = async (guestId: number) => {
    try {
      const invite = await invitationService.generateInvitation(eventId, guestId);
      toast.success('Convite com QR Code gerado!');
      // The event end already passed: the gate would refuse this invitation as expired
      if (invite?.warning) toast(invite.warning, { icon: '⚠️', duration: 8000 });
      void fetchGuests(page, limit, appliedSearch);
      if (onInvitationsUpdated) onInvitationsUpdated();
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao gerar convite.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Action Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-xl shadow-xs border border-slate-100">
        <form onSubmit={handleSearchSubmit} className="flex gap-2 w-full sm:w-auto flex-1 max-w-md">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Buscar por nome, email ou telefone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-11 w-full text-sm rounded-lg border border-slate-300 pl-9 pr-3 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          </div>
          <Button type="submit" variant="secondary" size="sm">
            Buscar
          </Button>
        </form>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="h-11 text-sm rounded-lg border border-slate-300 px-3 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">Todas as Categorias</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select
            aria-label="Itens por página"
            value={limit}
            onChange={(e) => {
              setLimit(Number(e.target.value));
              setPage(1);
            }}
            className="h-11 text-sm rounded-lg border border-slate-300 px-3 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
          >
            <option value={15}>15 por página</option>
            <option value={25}>25 por página</option>
            <option value={50}>50 por página</option>
          </select>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowImportModal(true)}
            className="flex items-center gap-1.5"
            leftIcon={<FileSpreadsheet className="w-4 h-4 text-emerald-600" />}
          >
            Importar Planilha
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5"
            leftIcon={<UserPlus className="w-4 h-4" />}
          >
            Adicionar Convidado
          </Button>
        </div>
      </div>

      {/* Guest Table */}
      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-500 text-sm">Carregando convidados...</div>
        ) : guests.length === 0 ? (
          <EmptyState
            icon={<Users className="w-8 h-8" />}
            title="Nenhum convidado cadastrado"
            description="Cadastre convidados individualmente ou importe uma planilha CSV/XLSX."
            actionText="Adicionar Primeiro Convidado"
            onAction={() => setShowAddModal(true)}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-slate-700 uppercase font-semibold text-xs border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Nome</th>
                  <th className="py-3 px-4">Contato</th>
                  <th className="py-3 px-4">Categoria</th>
                  <th className="py-3 px-4">Convite</th>
                  <th className="py-3 px-4">Observações</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {guests.map((guest) => {
                  const hasInvite = Boolean(guest.hasInvitation || guest.invitationStatus);
                  const inviteStatus = guest.invitationStatus;

                  return (
                    <tr key={guest.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-semibold text-slate-800">
                        {guest.name}
                      </td>
                      <td className="py-3.5 px-4 space-y-0.5">
                        {guest.email && (
                          <div className="flex items-center gap-1.5 text-xs text-slate-600">
                            <Mail className="w-3.5 h-3.5 text-slate-400" />
                            {guest.email}
                          </div>
                        )}
                        {guest.phone && (
                          <div className="flex items-center gap-1.5 text-xs text-slate-600">
                            <Phone className="w-3.5 h-3.5 text-slate-400" />
                            {guest.phone}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge variant={guest.category === 'VIP' ? 'warning' : 'info'}>
                          {guest.category}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4">
                        {hasInvite ? (
                          inviteStatus === 'used' ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              Utilizado
                            </span>
                          ) : inviteStatus === 'sent' ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                              <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                              Convite enviado
                            </span>
                          ) : inviteStatus === 'expired' ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                              <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                              Gerado (expirado)
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              Convite gerado
                            </span>
                          )
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-500">
                            Não gerado
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-500 max-w-xs truncate">
                        {guest.notes || '-'}
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-2">
                        <button
                          title={hasInvite ? 'Regerar Convite QR Code' : 'Gerar Convite QR Code'}
                          onClick={() => handleGenerateInvite(guest.id)}
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold min-h-9 px-3 py-1 rounded-md transition-colors ${
                            hasInvite
                              ? 'text-emerald-700 bg-emerald-50/70 hover:bg-emerald-100'
                              : 'text-indigo-600 hover:bg-indigo-50'
                          }`}
                        >
                          <QrCode className="w-4 h-4" />
                          <span>{hasInvite ? 'Reemitir' : 'Gerar Convite'}</span>
                        </button>
                        <button
                          title="Remover Convidado"
                          onClick={() => handleDelete(guest.id, guest.name)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold min-h-9 px-3 py-1 text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>Remover</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {!loading && total > 0 && (
        <Pagination
          page={page}
          totalPages={totalPages}
          total={total}
          itemLabel="convidado(s)"
          onPageChange={(nextPage) => setPage(nextPage)}
        />
      )}

      {/* Modal Add Guest */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Novo Convidado"
      >
        <form onSubmit={handleAddGuest} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Nome Completo *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Maria Silva"
              className="h-11 w-full text-sm rounded-lg border border-slate-300 p-2.5 focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                E-mail (para envio)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="maria@exemplo.com"
                className="h-11 w-full text-sm rounded-lg border border-slate-300 p-2.5 focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                WhatsApp / Telefone
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(11) 98765-4321"
                className="h-11 w-full text-sm rounded-lg border border-slate-300 p-2.5 focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Categoria
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as GuestCategory)}
              className="h-11 w-full text-sm rounded-lg border border-slate-300 p-2.5 focus:ring-2 focus:ring-indigo-500"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Observações
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Mesa reservada, restrição alimentar, etc."
              className="w-full text-sm rounded-lg border border-slate-300 p-2.5 focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setShowAddModal(false)}>Cancelar</Button>
            <Button
              type="submit"
              variant="success"
              disabled={submitting}
              isLoading={submitting}
              leftIcon={<Save className="w-4 h-4 text-white" />}
            >
              Salvar Convidado
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Import Spreadsheet */}
      <Modal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        title="Importar Lista de Convidados (CSV ou XLSX)"
      >
        <form onSubmit={handleImport} className="space-y-4">
          <p className="text-sm text-slate-600">
            Envie sua planilha com as colunas <strong>Nome</strong>, <strong>Email</strong>, <strong>Telefone</strong>, <strong>Categoria</strong> e <strong>Observações</strong>. O sistema identifica e ignora duplicidades automaticamente.
          </p>

          <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/50 p-3.5 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-indigo-900">
              <FileSpreadsheet className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>Não tem uma planilha pronta? Baixe o modelo de exemplo:</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleDownloadTemplate('xlsx')}
                isLoading={downloadingTemplate === 'xlsx'}
                disabled={downloadingTemplate !== null}
                leftIcon={<Download className="w-3.5 h-3.5 text-indigo-600" />}
                className="bg-white border-indigo-200 text-indigo-700 hover:bg-indigo-50"
              >
                Baixar modelo (.xlsx)
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleDownloadTemplate('csv')}
                isLoading={downloadingTemplate === 'csv'}
                disabled={downloadingTemplate !== null}
                leftIcon={<Download className="w-3.5 h-3.5 text-slate-600" />}
                className="bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
              >
                Baixar modelo (.csv)
              </Button>
            </div>
          </div>

          <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center hover:border-indigo-500 transition-colors">
            <input
              type="file"
              accept=".csv, .xlsx, .xls"
              onChange={(e) => setImportFile(e.target.files?.[0] || null)}
              className="hidden"
              id="file-upload-input"
            />
            <label htmlFor="file-upload-input" className="cursor-pointer space-y-2 block">
              <Upload className="w-8 h-8 text-indigo-600 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">
                {importFile ? importFile.name : 'Clique para selecionar o arquivo (.csv ou .xlsx)'}
              </p>
              <p className="text-xs text-slate-400">Até 15MB</p>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setShowImportModal(false)}>Cancelar</Button>
            <Button type="submit" disabled={!importFile || importing}>
              {importing ? 'Processando Planilha...' : 'Iniciar Importação'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

