import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, MailX } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '../components/UI/Button';
import { Card } from '../components/UI/Card';
import { planService } from '../services/plan.service';

export const MarketingUnsubscribePage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const contactId = Number(searchParams.get('contato'));
  const token = searchParams.get('token') ?? '';
  const [submitting, setSubmitting] = useState(false);
  const [unsubscribed, setUnsubscribed] = useState(false);

  const unsubscribe = async () => {
    try {
      setSubmitting(true);
      await planService.unsubscribeMarketingContact(contactId, token);
      setUnsubscribed(true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Não foi possível cancelar a inscrição.');
    } finally {
      setSubmitting(false);
    }
  };

  const validLink = Number.isSafeInteger(contactId) && contactId > 0 && /^[a-f0-9]{64}$/i.test(token);

  return (
    <main className="flex min-h-[65vh] items-center justify-center px-4 py-12">
      <Card className="w-full max-w-lg space-y-4 p-7 text-center">
        {unsubscribed ? (
          <>
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
            <h1 className="text-xl font-bold text-slate-900">Inscrição cancelada</h1>
            <p className="text-sm text-slate-600">Este contato não receberá novas campanhas desta organização.</p>
          </>
        ) : (
          <>
            <MailX className="mx-auto h-12 w-12 text-indigo-600" />
            <h1 className="text-xl font-bold text-slate-900">Cancelar recebimento de campanhas</h1>
            <p className="text-sm text-slate-600">Confirme para parar de receber campanhas por e-mail desta organização.</p>
            <Button onClick={unsubscribe} isLoading={submitting} disabled={!validLink}>
              Cancelar inscrição
            </Button>
            {!validLink && <p className="text-xs text-rose-600">Este link de cancelamento é inválido.</p>}
          </>
        )}
        <Link to="/" className="inline-block text-sm font-medium text-indigo-600 hover:text-indigo-800">Voltar ao início</Link>
      </Card>
    </main>
  );
};
