import React, { FormEvent, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, FlaskConical, XCircle } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { BillingConfig, billingService, PaymentMethod, SimulatedPayment } from '../../services/billing.service';
import { errorMessage, formatCents, PAYMENT_METHOD_LABELS } from '../../utils/billing';
import { Button } from '../UI/Button';
import { Modal } from '../UI/Modal';
import { InvoiceDownloads } from './InvoiceDownloads';

interface CheckoutModalProps {
  plan: { slug: string; name: string; priceCents: number };
  cards: BillingConfig['cards'];
  onClose: () => void;
}

const METHODS: PaymentMethod[] = ['pix', 'card', 'boleto'];
const TEST_CUSTOMER = { name: 'Cliente de Teste', document: '529.982.247-25' };

const fieldClass =
  'mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-brand-500';

/** Mounted only while open, so every checkout starts from a clean form. */
export const CheckoutModal: React.FC<CheckoutModalProps> = ({ plan, cards, onClose }) => {
  const { refreshUser } = useAuth();
  const queryClient = useQueryClient();
  const [method, setMethod] = useState<PaymentMethod>('pix');
  const [cardToken, setCardToken] = useState(cards[0]?.token ?? '');
  const [customerName, setCustomerName] = useState('');
  const [customerDocument, setCustomerDocument] = useState('');
  const [rejectInvoice, setRejectInvoice] = useState(false);
  const [payment, setPayment] = useState<SimulatedPayment | null>(null);

  const handleResult = async (result: SimulatedPayment) => {
    setPayment(result);
    void queryClient.invalidateQueries({ queryKey: ['billingPayments'] });
    if (result.status === 'paid') {
      await refreshUser();
      void queryClient.invalidateQueries({ queryKey: ['myPlan'] });
      void queryClient.invalidateQueries({ queryKey: ['events'] });
    }
  };

  const checkoutMutation = useMutation({
    mutationFn: () =>
      billingService.checkout({
        planSlug: plan.slug,
        method,
        ...(method === 'card' && { cardToken }),
        customerName,
        customerDocument,
        rejectInvoice,
        // The effects on the account were accepted in the previous step
        acceptPolicy: true,
      }),
    onSuccess: handleResult,
    onError: (error: unknown) => toast.error(errorMessage(error, 'Não foi possível criar a cobrança simulada.')),
  });

  const outcomeMutation = useMutation({
    mutationFn: ({ id, outcome }: { id: number; outcome: 'paid' | 'failed' | 'expired' }) =>
      billingService.simulateOutcome(id, outcome),
    onSuccess: handleResult,
    onError: (error: unknown) => toast.error(errorMessage(error, 'Não foi possível simular o resultado.')),
  });

  const isBusy = checkoutMutation.isPending || outcomeMutation.isPending;
  const close = () => {
    if (!isBusy) onClose();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    checkoutMutation.mutate();
  };

  const renderForm = () => (
    <form id="simulated-checkout" className="space-y-4" onSubmit={submit}>
      <fieldset>
        <legend className="text-sm font-medium text-slate-700">Forma de pagamento</legend>
        <div className="mt-1.5 grid grid-cols-3 gap-2">
          {METHODS.map((item) => (
            <label
              key={item}
              className={`flex h-11 cursor-pointer items-center justify-center rounded-xl border text-sm font-semibold focus-within:ring-2 focus-within:ring-brand-500 ${
                method === item ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-slate-300 text-slate-600'
              }`}
            >
              <input
                type="radio"
                name="method"
                className="sr-only"
                checked={method === item}
                onChange={() => setMethod(item)}
              />
              {PAYMENT_METHOD_LABELS[item]}
            </label>
          ))}
        </div>
      </fieldset>

      {method === 'card' && (
        <label className="block text-sm font-medium text-slate-700">
          Cartão de teste
          <select className={fieldClass} value={cardToken} onChange={(event) => setCardToken(event.target.value)}>
            {cards.map((card) => (
              <option key={card.token} value={card.token}>
                Final {card.last4}: {card.label}
              </option>
            ))}
          </select>
        </label>
      )}

      <label className="block text-sm font-medium text-slate-700">
        Nome na nota
        <input
          className={fieldClass}
          value={customerName}
          onChange={(event) => setCustomerName(event.target.value)}
          minLength={2}
          maxLength={255}
          required
        />
      </label>
      <label className="block text-sm font-medium text-slate-700">
        CPF ou CNPJ
        <input
          className={fieldClass}
          value={customerDocument}
          onChange={(event) => setCustomerDocument(event.target.value)}
          maxLength={18}
          required
        />
      </label>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        onClick={() => {
          setCustomerName(TEST_CUSTOMER.name);
          setCustomerDocument(TEST_CUSTOMER.document);
        }}
      >
        Preencher com dados fictícios
      </Button>

      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          className="h-4 w-4 accent-brand-600"
          checked={rejectInvoice}
          onChange={(event) => setRejectInvoice(event.target.checked)}
        />
        Simular rejeição da nota fiscal
      </label>
    </form>
  );

  const renderPending = (current: SimulatedPayment) => (
    <div className="space-y-4">
      {current.method === 'pix' && current.paymentCode && (
        <div className="flex justify-center">
          <QRCodeSVG value={current.paymentCode} size={168} />
        </div>
      )}
      <p className="break-all rounded-xl bg-slate-50 p-3 font-mono text-xs text-slate-600">{current.paymentCode}</p>
      {current.expiresAt && (
        <p className="text-sm text-slate-600">Vence em {new Date(current.expiresAt).toLocaleString('pt-BR')}.</p>
      )}
      <div>
        <p className="mb-2 text-sm font-medium text-slate-700">O que acontece com esta cobrança?</p>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="success"
            disabled={isBusy}
            onClick={() => outcomeMutation.mutate({ id: current.id, outcome: 'paid' })}
          >
            Simular pagamento
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={isBusy}
            onClick={() => outcomeMutation.mutate({ id: current.id, outcome: 'failed' })}
          >
            Simular recusa
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={isBusy}
            onClick={() => outcomeMutation.mutate({ id: current.id, outcome: 'expired' })}
          >
            Simular vencimento
          </Button>
        </div>
      </div>
    </div>
  );

  const renderPaid = (current: SimulatedPayment) => (
    <div className="space-y-4">
      <p className="flex items-center gap-2 font-bold text-emerald-700">
        <CheckCircle2 className="h-5 w-5 shrink-0" />
        Pagamento aprovado. Plano {current.planName} ativado.
      </p>
      {current.invoice?.status === 'issued' && (
        <>
          <p className="text-sm text-slate-600">
            Nota simulada nº {current.invoice.id} emitida, código {current.invoice.verificationCode}.
          </p>
          <InvoiceDownloads invoiceId={current.invoice.id} />
        </>
      )}
      {current.invoice?.status === 'rejected' && (
        <p className="text-sm text-amber-800">
          {current.invoice.rejectionReason} Você pode reemitir em Pagamentos e notas.
        </p>
      )}
    </div>
  );

  const renderResult = (current: SimulatedPayment) => {
    if (current.status === 'pending') return renderPending(current);
    if (current.status === 'paid') return renderPaid(current);
    return (
      <p className="flex items-center gap-2 font-bold text-red-700">
        <XCircle className="h-5 w-5 shrink-0" />
        {current.failureReason ?? 'Pagamento não concluído.'} O plano não mudou.
      </p>
    );
  };

  const canRetry = payment !== null && ['failed', 'expired'].includes(payment.status);

  return (
    <Modal
      isOpen
      onClose={close}
      title={`Pagamento: ${plan.name}`}
      description={`${formatCents(plan.priceCents)} por mês`}
      footer={
        <>
          <Button size="sm" variant="secondary" onClick={close} disabled={isBusy}>
            {payment ? 'Fechar' : 'Cancelar'}
          </Button>
          {!payment && (
            <Button size="sm" type="submit" form="simulated-checkout" isLoading={isBusy}>
              Gerar cobrança
            </Button>
          )}
          {canRetry && (
            <Button size="sm" onClick={() => setPayment(null)}>
              Tentar de novo
            </Button>
          )}
        </>
      }
    >
      <p className="mb-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
        <FlaskConical className="h-4 w-4 shrink-0" />
        Ambiente de simulação: nada é cobrado e a nota não tem valor fiscal.
      </p>
      {payment ? renderResult(payment) : renderForm()}
    </Modal>
  );
};
