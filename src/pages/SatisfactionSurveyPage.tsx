import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Star } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '../components/UI/Button';
import { Card } from '../components/UI/Card';
import {
  PublicSurvey,
  satisfactionSurveyService,
} from '../services/satisfactionSurvey.service';

export const SatisfactionSurveyPage: React.FC = () => {
  const { token = '' } = useParams<{ token: string }>();
  const [survey, setSurvey] = useState<PublicSurvey | null>(null);
  const [ratings, setRatings] = useState<Record<number, number>>({});
  const [serviceComments, setServiceComments] = useState<Record<number, string>>({});
  const [comment, setComment] = useState('');
  const [currentPage, setCurrentPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const submissionInProgress = useRef(false);
  const currentCriterion = survey?.criteria[currentPage];
  const isLastPage = survey ? currentPage === survey.criteria.length - 1 : false;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(false);
    setSurvey(null);
    setRatings({});
    setServiceComments({});
    setComment('');
    setCurrentPage(0);
    submissionInProgress.current = false;
    satisfactionSurveyService.getPublicSurvey(token)
      .then((data) => {
        if (active) setSurvey(data);
      })
      .catch(() => {
        if (active) setLoadError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const goToNextPage = () => {
    if (!survey) return;
    const criterion = survey.criteria[currentPage];
    if (!criterion || !ratings[criterion.id]) {
      toast.error('Avalie este serviço antes de continuar.');
      return;
    }
    setCurrentPage((page) => page + 1);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!survey) return;
    if (survey.criteria.some((criterion) => !ratings[criterion.id])) {
      toast.error('Avalie todos os serviços antes de enviar.');
      return;
    }

    if (submissionInProgress.current) return;
    submissionInProgress.current = true;

    try {
      setSubmitting(true);
      await satisfactionSurveyService.submitPublicSurvey(
        token,
        survey.criteria.map((criterion) => ({
          criterionId: criterion.id,
          rating: ratings[criterion.id],
          comment: serviceComments[criterion.id] ?? '',
        })),
        comment
      );
      setSurvey({ ...survey, submitted: true });
    } catch (error) {
      const isConflict =
        typeof error === 'object' &&
        error !== null &&
        'status' in error &&
        error.status === 409;
      if (isConflict) {
        try {
          const latestSurvey = await satisfactionSurveyService.getPublicSurvey(token);
          setSurvey(latestSurvey);
          if (latestSurvey.submitted) return;
        } catch {
          toast.error('Não foi possível confirmar o envio. Recarregue a página para verificar o status.');
          return;
        }
      }

      const errorMessage =
        error instanceof Error
          ? error.message
          : typeof error === 'object' && error !== null && 'message' in error && typeof error.message === 'string'
            ? error.message
            : 'Não foi possível enviar sua avaliação.';
      toast.error(errorMessage);
    } finally {
      setSubmitting(false);
      submissionInProgress.current = false;
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <Card className="space-y-6 p-6 sm:p-9">
          {loading ? (
            <p className="py-12 text-center text-sm text-slate-500">Carregando pesquisa...</p>
          ) : loadError || !survey ? (
            <div className="py-8 text-center">
              <h1 className="text-xl font-bold text-slate-900">Pesquisa indisponível</h1>
              <p className="mt-2 text-sm text-slate-600">Este link não existe ou não está mais ativo.</p>
            </div>
          ) : survey.submitted ? (
            <div className="py-8 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100">
                <Star className="h-7 w-7 fill-emerald-600 text-emerald-600" />
              </div>
              <h1 className="text-xl font-bold text-slate-900">Obrigado pela sua avaliação!</h1>
              <p className="mt-2 text-sm text-slate-600">Sua opinião ajuda a melhorar os serviços dos próximos eventos.</p>
            </div>
          ) : (
            <>
              <header>
                <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Pesquisa de satisfação</p>
                <h1 className="mt-2 text-2xl font-extrabold text-slate-900">{survey.eventTitle}</h1>
                <p className="mt-2 text-sm text-slate-600">
                  Avalie cada serviço de 1 a 5 estrelas. Você precisa avaliar para avançar.
                </p>
              </header>

              {survey.criteria.length === 0 ? (
                <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
                  Esta pesquisa ainda não tem serviços para avaliar.
                </p>
              ) : (
                <>
                  <div>
                    <div className="mb-2 flex items-center justify-between text-sm font-semibold text-slate-700">
                      <span>
                        Página {currentPage + 1} de {survey.criteria.length}
                      </span>
                      <span>{Math.round(((currentPage + 1) / survey.criteria.length) * 100)}%</span>
                    </div>
                    <div
                      className="h-2 overflow-hidden rounded-full bg-slate-200"
                      role="progressbar"
                      aria-label="Progresso da pesquisa"
                      aria-valuemin={1}
                      aria-valuemax={survey.criteria.length}
                      aria-valuenow={currentPage + 1}
                    >
                      <div
                        className="h-full rounded-full bg-indigo-600 transition-all"
                        style={{ width: `${((currentPage + 1) / survey.criteria.length) * 100}%` }}
                      />
                    </div>
                  </div>

                  {currentCriterion && (
                    <form className="space-y-5" onSubmit={submit}>
                      <fieldset className="rounded-2xl border border-slate-200 p-5 sm:p-6">
                        <legend className="px-1 text-lg font-bold text-slate-900">
                          {currentCriterion.title}
                        </legend>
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
                              aria-checked={ratings[currentCriterion.id] === rating}
                              aria-label={`${rating} ${rating === 1 ? 'estrela' : 'estrelas'}`}
                              onClick={() =>
                                setRatings((current) => ({ ...current, [currentCriterion.id]: rating }))
                              }
                              className="rounded-lg p-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                            >
                              <Star
                                className={`h-9 w-9 ${
                                  (ratings[currentCriterion.id] ?? 0) >= rating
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
                            value={serviceComments[currentCriterion.id] ?? ''}
                            onChange={(event) =>
                              setServiceComments((current) => ({
                                ...current,
                                [currentCriterion.id]: event.target.value,
                              }))
                            }
                            maxLength={1000}
                            rows={3}
                            placeholder="Deixe um comentário sobre o serviço."
                            className="mt-2 w-full rounded-lg border border-slate-300 p-3 text-sm font-normal focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                          />
                        </label>
                      </fieldset>

                      {isLastPage && (
                        <label className="block text-sm font-semibold text-slate-800">
                          Comentário geral (opcional)
                          <textarea
                            value={comment}
                            onChange={(event) => setComment(event.target.value)}
                            maxLength={2000}
                            rows={4}
                            placeholder="Conte o que mais gostou ou o que pode melhorar."
                            className="mt-2 w-full rounded-xl border border-slate-300 p-3 font-normal focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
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
                            type="submit"
                            isLoading={submitting}
                            disabled={!ratings[currentCriterion.id]}
                            className="flex-1"
                          >
                            Enviar avaliação
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            onClick={goToNextPage}
                            disabled={!ratings[currentCriterion.id]}
                            className="flex-1"
                          >
                            Próximo serviço
                          </Button>
                        )}
                      </div>
                    </form>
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
