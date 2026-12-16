import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Eye, Star } from 'lucide-react';
import { Button } from '../components/UI/Button';
import { Card } from '../components/UI/Card';
import { eventService } from '../services/event.service';
import { satisfactionSurveyService } from '../services/satisfactionSurvey.service';

export const SatisfactionSurveyPreviewPage: React.FC = () => {
  const { eventId = '' } = useParams<{ eventId: string }>();
  const [currentPage, setCurrentPage] = useState(0);
  const [ratings, setRatings] = useState<Record<number, number>>({});
  const [previewCompleted, setPreviewCompleted] = useState(false);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['satisfaction-survey-preview', eventId],
    queryFn: async () => {
      const [event, survey] = await Promise.all([
        eventService.getEventById(eventId),
        satisfactionSurveyService.getOwnerSurvey(eventId),
      ]);
      return {
        eventTitle: event.title,
        criteria: survey.criteria.filter((criterion) => criterion.active),
      };
    },
    enabled: Boolean(eventId),
  });
  const currentCriterion = data?.criteria[currentPage];
  const isLastPage = data ? currentPage === data.criteria.length - 1 : false;

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <Card className="space-y-6 p-6 sm:p-9">
          <div className="flex items-start gap-3 rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-900">
            <Eye className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <strong>Prévia da pesquisa</strong>
              <p className="mt-1">
                Visualização interativa da configuração salva. As respostas desta prévia não serão enviadas.
              </p>
            </div>
          </div>

          {isLoading ? (
            <p className="py-12 text-center text-sm text-slate-500">Carregando prévia...</p>
          ) : isError || !data ? (
            <div className="space-y-3 py-8 text-center">
              <p className="text-sm text-slate-600">Não foi possível carregar a pesquisa deste evento.</p>
              <Button variant="outline" onClick={() => void refetch()}>Tentar novamente</Button>
            </div>
          ) : (
            <>
              <header>
                <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Pesquisa de satisfação</p>
                <h1 className="mt-2 text-2xl font-extrabold text-slate-900">{data.eventTitle}</h1>
                <p className="mt-2 text-sm text-slate-600">Avalie cada serviço de 1 a 5 estrelas.</p>
              </header>

              {previewCompleted ? (
                <div className="py-8 text-center">
                  <Star className="mx-auto mb-4 h-10 w-10 fill-emerald-500 text-emerald-500" />
                  <h2 className="text-xl font-bold text-slate-900">Fim da prévia</h2>
                  <p className="mt-2 text-sm text-slate-600">Nenhuma resposta foi enviada ou salva.</p>
                </div>
              ) : data.criteria.length === 0 ? (
                <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
                  Não há serviços ativos para exibir. Volte à configuração e ative pelo menos um serviço.
                </p>
              ) : (
                <>
                  <div>
                    <div className="mb-2 flex items-center justify-between text-sm font-semibold text-slate-700">
                      <span>
                        Página {currentPage + 1} de {data.criteria.length}
                      </span>
                      <span>{Math.round(((currentPage + 1) / data.criteria.length) * 100)}%</span>
                    </div>
                    <div
                      className="h-2 overflow-hidden rounded-full bg-slate-200"
                      role="progressbar"
                      aria-label="Progresso da pesquisa"
                      aria-valuemin={1}
                      aria-valuemax={data.criteria.length}
                      aria-valuenow={currentPage + 1}
                    >
                      <div
                        className="h-full rounded-full bg-indigo-600 transition-all"
                        style={{ width: `${((currentPage + 1) / data.criteria.length) * 100}%` }}
                      />
                    </div>
                  </div>

                  {currentCriterion && (
                    <>
                      <fieldset className="rounded-2xl border border-slate-200 p-5 sm:p-6">
                        <legend className="px-1 text-lg font-bold text-slate-900">{currentCriterion.title}</legend>
                        <p className="mt-1 text-sm text-slate-600">Como você avalia este serviço?</p>
                        <div
                          className="mt-4 flex items-center gap-2"
                          role="radiogroup"
                          aria-label={`Avaliação de ${currentCriterion.title}`}
                        >
                          {[1, 2, 3, 4, 5].map((rating) => (
                            <button
                              key={rating}
                              type="button"
                              role="radio"
                              aria-checked={ratings[currentPage] === rating}
                              aria-label={`${rating} ${rating === 1 ? 'estrela' : 'estrelas'}`}
                              onClick={() => setRatings((current) => ({ ...current, [currentPage]: rating }))}
                              className="rounded-lg p-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                            >
                              <Star
                                className={`h-9 w-9 ${
                                  (ratings[currentPage] ?? 0) >= rating
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'text-slate-300'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                        <label className="mt-5 block text-sm font-medium text-slate-700">
                          Opinião sobre este serviço (opcional)
                          <textarea
                            disabled
                            rows={3}
                            placeholder="Deixe um comentário sobre o serviço."
                            className="mt-2 w-full rounded-lg border border-slate-300 bg-slate-50 p-3 text-sm font-normal"
                          />
                        </label>
                      </fieldset>

                      {isLastPage && (
                        <label className="block text-sm font-semibold text-slate-800">
                          Comentário geral (opcional)
                          <textarea
                            disabled
                            rows={4}
                            placeholder="Conte o que mais gostou ou o que pode melhorar."
                            className="mt-2 w-full rounded-xl border border-slate-300 bg-slate-50 p-3 font-normal"
                          />
                        </label>
                      )}

                      <div className="flex gap-3">
                        {currentPage > 0 && (
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setCurrentPage((page) => page - 1)}
                            className="flex-1"
                          >
                            Voltar
                          </Button>
                        )}
                        {isLastPage ? (
                          <Button
                            type="button"
                            disabled={!ratings[currentPage]}
                            onClick={() => setPreviewCompleted(true)}
                            className="flex-1"
                          >
                            Enviar avaliação (prévia)
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            disabled={!ratings[currentPage]}
                            onClick={() => setCurrentPage((page) => page + 1)}
                            className="flex-1"
                          >
                            Próximo serviço
                          </Button>
                        )}
                      </div>
                    </>
                  )}
                </>
              )}
            </>
          )}
        </Card>
      </div>
    </main>
  );
};
