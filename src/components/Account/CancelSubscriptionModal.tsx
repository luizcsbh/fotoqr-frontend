import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useRefreshSubscription } from '../../hooks/useSubscription';
import { billingService, Subscription } from '../../services/billing.service';
import { errorMessage, formatDay } from '../../utils/billing';
import { Button } from '../UI/Button';
import { Modal } from '../UI/Modal';

const MAX_REASON_LENGTH = 500;

export const CancelSubscriptionModal: React.FC<{ subscription: Subscription; onClose: () => void }> = ({ subscription, onClose }) => {
  const [reason, setReason] = useState('');
  const refresh = useRefreshSubscription();
  const { plan, currentPeriodEnd } = subscription;

  const cancelMutation = useMutation({
    mutationFn: () => billingService.cancelSubscription(reason),
    onSuccess: async () => {
      await refresh();
      onClose();
      toast.success(currentPeriodEnd ? `Assinatura cancelada. Seu acesso continua até ${formatDay(currentPeriodEnd)}.` : 'Assinatura cancelada.');
    },
  });

  return (
    <Modal isOpen onClose={() => !cancelMutation.isPending && onClose()} title={`Cancelar o plano ${plan.name}?`} maxWidth="lg">
      <ul className="space-y-3 text-sm text-slate-700">
        <li>
          {currentPeriodEnd ? (
            <>
              Seu acesso ao {plan.name} continua até <strong className="text-slate-900">{formatDay(currentPeriodEnd)}</strong>. Até lá, você pode
              desfazer o cancelamento.
            </>
          ) : (
            <>
              Seu plano não tem data de fim: o acesso ao {plan.name} termina <strong className="text-slate-900">agora</strong>, e isso não pode ser
              desfeito por aqui.
            </>
          )}
        </li>
        <li>Nenhuma cobrança será feita depois do cancelamento.</li>
        <li>
          Depois disso, a conta usa os limites do plano gratuito. Suas fotos, eventos e o histórico de pagamentos não são apagados pelo
          cancelamento.
        </li>
      </ul>

      <label htmlFor="cancel-reason" className="mt-5 block text-sm font-semibold text-slate-700">
        Por que você está cancelando? <span className="text-xs font-normal text-slate-500">(opcional)</span>
      </label>
      <textarea
        id="cancel-reason"
        rows={3}
        maxLength={MAX_REASON_LENGTH}
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-brand-500"
      />

      {cancelMutation.error && (
        <p className="mt-3 text-sm text-red-700" role="alert">
          {errorMessage(cancelMutation.error, 'Não foi possível cancelar. Tente novamente.')}
        </p>
      )}
      <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" autoFocus disabled={cancelMutation.isPending} onClick={onClose}>
          Manter minha assinatura
        </Button>
        <Button variant="danger" isLoading={cancelMutation.isPending} onClick={() => cancelMutation.mutate()}>
          Confirmar cancelamento
        </Button>
      </div>
    </Modal>
  );
};
