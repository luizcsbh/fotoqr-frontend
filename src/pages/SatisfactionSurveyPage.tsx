import React, { useEffect, useState } from 'react';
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
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let active = true;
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

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!survey) return;
    if (survey.criteria.some((criterion) => !ratings[criterion.id])) {
      toast.error('Avalie todos os serviços antes de enviar.');
      return;
    }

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
      toast.error(error instanceof Error ? error.message : 'Não foi possível enviar sua avaliação.');
    } finally {
      setSubmitting(false);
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
                <p className="mt-2 text-sm text-slate-600">Avalie cada serviço de 1 a 5 estrelas.</p>
              </header>

              <form className="space-y-5" onSubmit={submit}>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {survey.criteria.map((criterion) => (
                  <fieldset key={criterion.id} className="rounded-2xl border border-slate-200 p-4">
                    <legend className="px-1 text-sm font-semibold text-slate-800">{criterion.title}</legend>
                    <div className="mt-2 flex items-center gap-1" role="radiogroup" aria-label={`Avaliação de ${criterion.title}`}>
                      {[1, 2, 3, 4, 5].map((rating) => (
                        <button
                          key={rating}
                          type="button"
                          role="radio"
                          aria-checked={ratings[criterion.id] === rating}
                          aria-label={`${rating} ${rating === 1 ? 'estrela' : 'estrelas'}`}
                          onClick={() => setRatings((current) => ({ ...current, [criterion.id]: rating }))}
                          className="rounded-lg p-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                        >
                          <Star
                            className={`h-8 w-8 ${
                              (ratings[criterion.id] ?? 0) >= rating
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-300'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <label className="mt-3 block text-xs font-medium text-slate-600">
                      Opinião sobre este serviço (opcional)
                      <textarea
                        value={serviceComments[criterion.id] ?? ''}
                        onChange={(event) =>
                          setServiceComments((current) => ({ ...current, [criterion.id]: event.target.value }))
                        }
                        maxLength={1000}
                        rows={2}
                        placeholder="Deixe um comentário sobre o serviço."
                        className="mt-1.5 w-full rounded-lg border border-slate-300 p-2.5 text-sm font-normal focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                      />
                    </label>
                  </fieldset>
                  ))}
                </div>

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

                <Button type="submit" isLoading={submitting} className="w-full">
                  Enviar avaliação
                </Button>
              </form>
            </>
          )}
        </Card>
      </div>
    </main>
  );
};
