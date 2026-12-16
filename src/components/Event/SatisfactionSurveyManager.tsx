import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, MessageSquareText, Plus, Save, Star } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '../UI/Button';
import { Card } from '../UI/Card';
import {
  OwnerSurvey,
  SurveyCriterion,
  satisfactionSurveyService,
} from '../../services/satisfactionSurvey.service';

interface SatisfactionSurveyManagerProps {
  eventId: string | number;
}

export const SatisfactionSurveyManager: React.FC<SatisfactionSurveyManagerProps> = ({ eventId }) => {
  const [survey, setSurvey] = useState<OwnerSurvey | null>(null);
  const [criteria, setCriteria] = useState<SurveyCriterion[]>([]);
  const [newCriterion, setNewCriterion] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const loadSurvey = async () => {
    try {
      setLoading(true);
      setLoadError(false);
      const data = await satisfactionSurveyService.getOwnerSurvey(eventId);
      setSurvey(data);
      setCriteria(data.criteria);
    } catch (error) {
      setLoadError(true);
      toast.error(error instanceof Error ? error.message : 'Erro ao carregar a pesquisa.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSurvey();
  }, [eventId]);

  const save = async () => {
    try {
      setSaving(true);
      const data = await satisfactionSurveyService.updateCriteria(eventId, criteria);
      setSurvey(data);
      setCriteria(data.criteria);
      toast.success('Pesquisa de satisfação salva.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Erro ao salvar a pesquisa.');
    } finally {
      setSaving(false);
    }
  };

  const addCriterion = () => {
    const title = newCriterion.trim();
    if (!title) return;
    if (criteria.some((criterion) => criterion.title.trim().toLocaleLowerCase('pt-BR') === title.toLocaleLowerCase('pt-BR'))) {
      toast.error('Esse serviço já está na pesquisa.');
      return;
    }
    if (criteria.length >= 30) {
      toast.error('A pesquisa pode ter no máximo 30 serviços.');
      return;
    }
    setCriteria((current) => [...current, { title, active: true }]);
    setNewCriterion('');
  };

  const serviceComments = Array.isArray(survey?.results?.serviceComments)
    ? survey.results.serviceComments
    : [];

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-500">Carregando pesquisa de satisfação...</div>;
  }
  if (loadError || !survey) {
    return (
      <Card className="space-y-3 p-6 text-center">
        <p className="text-sm text-slate-600">Não foi possível carregar a pesquisa de satisfação.</p>
        <div><Button variant="outline" onClick={() => void loadSurvey()}>Tentar novamente</Button></div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="space-y-5 p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
              Configure a pesquisa de satisfação
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Escolha os serviços que os convidados poderão avaliar. A pesquisa só será enviada depois de salva,
              cinco dias após o evento, para convidados com check-in confirmado.
            </p>
          </div>
          <Link
            to={`/dashboard/event/${eventId}/pesquisa-preview`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-indigo-200 px-3 py-2 text-sm font-semibold text-indigo-700 transition-colors hover:bg-indigo-50"
          >
            <Eye className="h-4 w-4" />
            Visualizar como convidado
          </Link>
        </div>

        <div
          role="status"
          className={`rounded-xl border p-4 text-sm ${
            survey.configured
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-amber-200 bg-amber-50 text-amber-900'
          }`}
        >
          <strong>{survey.configured ? 'Pesquisa configurada' : 'Configuração necessária antes do envio'}</strong>
          <p className="mt-1">
            {survey.configured
              ? 'Os critérios salvos serão usados nos próximos envios programados.'
              : 'Revise os critérios abaixo e clique em “Salvar pesquisa”. Nenhum convite de avaliação será enviado antes disso.'}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {criteria.map((criterion, index) => (
            <div key={criterion.id ?? `new-${index}`} className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 p-3">
              <input
                type="checkbox"
                checked={criterion.active}
                onChange={(event) =>
                  setCriteria((current) =>
                    current.map((item, itemIndex) => itemIndex === index ? { ...item, active: event.target.checked } : item)
                  )
                }
                aria-label={`Incluir ${criterion.title} na pesquisa`}
                className="h-4 w-4 accent-indigo-600"
              />
              <input
                value={criterion.title}
                maxLength={100}
                onChange={(event) =>
                  setCriteria((current) =>
                    current.map((item, itemIndex) => itemIndex === index ? { ...item, title: event.target.value } : item)
                  )
                }
                aria-label="Nome do serviço"
                className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          ))}
        </div>

        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(event) => {
            event.preventDefault();
            addCriterion();
          }}
        >
          <input
            value={newCriterion}
            maxLength={100}
            onChange={(event) => setNewCriterion(event.target.value)}
            placeholder="Adicionar outro serviço"
            className="min-h-11 flex-1 rounded-xl border border-slate-300 px-4 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
          <Button type="submit" variant="secondary" leftIcon={<Plus className="h-4 w-4" />}>
            Adicionar serviço
          </Button>
        </form>

        <div className="flex justify-end">
          <Button onClick={save} isLoading={saving} leftIcon={<Save className="h-4 w-4" />}>
            Salvar pesquisa
          </Button>
        </div>
      </Card>

      <Card className="space-y-4 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">Resultados recebidos</h3>
            <p className="text-sm text-slate-500">{survey?.results.totalResponses ?? 0} resposta(s)</p>
          </div>
          <MessageSquareText className="h-5 w-5 text-indigo-600" />
        </div>

        {survey.results.deliveryStatuses.length > 0 && (
          <div className="flex flex-wrap gap-2 text-xs">
            {survey.results.deliveryStatuses.map((status) => (
              <span
                key={status.status}
                className={`rounded-full px-3 py-1 font-medium ${
                  status.status === 'failed' ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {status.status === 'sent'
                  ? 'Enviadas'
                  : status.status === 'failed'
                    ? 'Falhas'
                    : status.status === 'pending'
                      ? 'Pendentes'
                      : 'Em processamento'}: {status.count}
              </span>
            ))}
          </div>
        )}

        {survey?.results.totalResponses ? (
          <>
            <div className="divide-y divide-slate-100">
              {survey.results.ratings.filter((item) => item.count > 0).map((item) => (
                <div key={item.criterionId} className="flex items-center justify-between gap-3 py-3">
                  <span className="text-sm font-medium text-slate-700">{item.title}</span>
                  <span className="shrink-0 text-sm font-bold text-slate-800">
                    {item.average.toFixed(1)} / 5 <span className="font-normal text-slate-500">({item.count})</span>
                  </span>
                </div>
              ))}
            </div>
            {survey.results.comments.length > 0 && (
              <div className="space-y-2 border-t border-slate-100 pt-4">
                <h4 className="text-sm font-semibold text-slate-700">Comentários gerais</h4>
                {survey.results.comments.map((item, index) => (
                  <blockquote key={`${item.submittedAt}-${index}`} className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
                    {item.comment}
                  </blockquote>
                ))}
              </div>
            )}
            {serviceComments.length > 0 && (
              <div className="space-y-2 border-t border-slate-100 pt-4">
                <h4 className="text-sm font-semibold text-slate-700">Opiniões por serviço</h4>
                {serviceComments.map((item, index) => (
                  <blockquote
                    key={`${item.criterionId}-${item.submittedAt}-${index}`}
                    className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600"
                  >
                    <strong className="mb-1 block text-slate-800">{item.title}</strong>
                    {item.comment}
                  </blockquote>
                ))}
              </div>
            )}
          </>
        ) : (
          <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
            As avaliações aparecerão aqui após os convidados responderem.
          </p>
        )}
      </Card>
    </div>
  );
};
