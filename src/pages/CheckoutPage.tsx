import React, { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ArrowLeft, CheckCircle2, FlaskConical, XCircle } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CardFields } from '../components/Billing/CardFields';
import { InvoiceDownloads } from '../components/Billing/InvoiceDownloads';
import { Button } from '../components/UI/Button';
import { Card } from '../components/UI/Card';
import { formatFileSize } from '../components/Upload/PhotoPreview';
import { useAuth } from '../hooks/useAuth';
import { BillingConfig, billingService, PaymentMethod, SimulatedPayment } from '../services/billing.service';
import { PlanMigrationPreview, planService } from '../services/plan.service';
import { PlanDefinition } from '../types';
import { BILLING_FIELD_CLASS, errorMessage, formatCents, PAYMENT_METHOD_LABELS } from '../utils/billing';
import { EMPTY_CARD, tokenizeTestCard } from '../utils/cardForm';

const METHODS: PaymentMethod[] = ['card', 'pix', 'boleto'];
const TEST_CUSTOMER = { name: 'Cliente de Teste', document: '529.982.247-25' };

interface CheckoutProps {
  plan: PlanDefinition;
  preview: PlanMigrationPreview;
  testCards: BillingConfig['cards'];
}

const Checkout: React.FC<CheckoutProps> = ({ plan, preview, testCards }) => {
  const { refreshUser } = useAuth();
  const queryClient = useQueryClient();
  const [method, setMethod] = useState<PaymentMethod>('card');
  const [card, setCard] = useState(EMPTY_CARD);
  const [customerName, setCustomerName] = useState('');
  const [customerDocument, setCustomerDocument] = useState('');
  const [rejectInvoice, setRejectInvoice] = useState(false);
  const [acceptPolicy, setAcceptPolicy] = useState(false);
  const [formError, setFormError] = useState('');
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
    mutationFn: (cardToken: string | undefined) =>
      billingService.checkout({
        planSlug: plan.slug,
        method,
        cardToken,
        customerName,
        customerDocument,
        rejectInvoice,
        acceptPolicy,
      }),
    onSuccess: handleResult,
    onError: (error: unknown) => setFormError(errorMessage(error, 'Não foi possível criar a cobrança simulada.')),
  });

  const outcomeMutation = useMutation({
    mutationFn: ({ id, outcome }: { id: number; outcome: 'paid' | 'failed' | 'expired' }) =>
      billingService.simulateOutcome(id, outcome),
    onSuccess: handleResult,
    onError: (error: unknown) => toast.error(errorMessage(error, 'Não foi possível simular o resultado.')),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setFormError('');
    if (method !== 'card') {
      checkoutMutation.mutate(undefined);
      return;
    }
    const result = tokenizeTestCard(card, testCards);
    if ('error' in result) setFormError(result.error);
    else checkoutMutation.mutate(result.token);
  };

  const renderForm = () => (
    <form className="space-y-6" onSubmit={submit}>
      <fieldset>
        <legend className="font-bold text-slate-900">Forma de pagamento</legend>
        <div className="mt-3 grid grid-cols-3 gap-2">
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
                onChange={() => {
                  setMethod(item);
                  setFormError('');
                }}
              />
              {PAYMENT_METHOD_LABELS[item]}
            </label>
          ))}
        </div>
      </fieldset>

      {method === 'card' ? (
        <CardFields card={card} testCards={testCards} onChange={setCard} />
      ) : (
        <p className="text-sm text-slate-600">
          O código do {PAYMENT_METHOD_LABELS[method]} aparece depois que você gerar a cobrança.
        </p>
      )}

      <fieldset className="space-y-4">
        <legend className="font-bold text-slate-900">Dados para a nota fiscal</legend>
        <label className="block text-sm font-medium text-slate-700">
          Nome ou razão social
          <input
            className={BILLING_FIELD_CLASS}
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
            className={BILLING_FIELD_CLASS}
            value={customerDocument}
            onChange={(event) => setCustomerDocument(event.target.value)}
            maxLength={18}
            required
          />
        </label>
        <Button
          type="button"
          size="sm"
          variant="secondary"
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
      </fieldset>

      {preview.warnings.length > 0 && (
        <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="flex items-center gap-2 font-bold">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            O que muda na sua conta
          </p>
          <ul className="list-disc space-y-1 pl-5">
            {preview.warnings.map((warning) => (
              <li key={warning.code}>{warning.message}</li>
            ))}
          </ul>
          <label className="flex items-center gap-2 font-medium">
            <input
              type="checkbox"
              className="h-4 w-4 accent-brand-600"
              checked={acceptPolicy}
              onChange={(event) => setAcceptPolicy(event.target.checked)}
              required
            />
            Entendi e quero continuar
          </label>
        </div>
      )}

      {formError && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {formError}
        </p>
      )}
      <Button type="submit" className="w-full" isLoading={checkoutMutation.isPending}>
        {method === 'card' ? `Pagar ${formatCents(plan.priceCents)}` : `Gerar ${PAYMENT_METHOD_LABELS[method]}`}
      </Button>
    </form>
  );

  const renderPending = (current: SimulatedPayment) => {
    const simulate = (outcome: 'paid' | 'failed' | 'expired') => outcomeMutation.mutate({ id: current.id, outcome });
    return (
      <div className="space-y-4">
        <h2 className="font-bold text-slate-900">Aguardando pagamento por {PAYMENT_METHOD_LABELS[current.method]}</h2>
        {current.method === 'pix' && current.paymentCode && <QRCodeSVG value={current.paymentCode} size={168} />}
        <p className="break-all rounded-xl bg-slate-50 p-3 font-mono text-xs text-slate-600">{current.paymentCode}</p>
        {current.expiresAt && (
          <p className="text-sm text-slate-600">Vence em {new Date(current.expiresAt).toLocaleString('pt-BR')}.</p>
        )}
        <p className="text-sm font-medium text-slate-700">O que acontece com esta cobrança?</p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="success" disabled={outcomeMutation.isPending} onClick={() => simulate('paid')}>
            Simular pagamento
          </Button>
          <Button size="sm" variant="secondary" disabled={outcomeMutation.isPending} onClick={() => simulate('failed')}>
            Simular recusa
          </Button>
          <Button size="sm" variant="secondary" disabled={outcomeMutation.isPending} onClick={() => simulate('expired')}>
            Simular vencimento
          </Button>
        </div>
      </div>
    );
  };

  const renderPaid = (current: SimulatedPayment) => (
    <div className="space-y-4">
      <h2 className="flex items-center gap-2 font-bold text-emerald-700">
        <CheckCircle2 className="h-5 w-5 shrink-0" />
        Pagamento aprovado. Plano {current.planName} ativado.
      </h2>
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
      <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
        <Link to="/dashboard">
          <Button size="sm">Ir para meus eventos</Button>
        </Link>
        <Link to="/dashboard/cobrancas">
          <Button size="sm" variant="outline">
            Ver pagamentos e notas
          </Button>
        </Link>
      </div>
    </div>
  );

  const renderFailed = (current: SimulatedPayment) => (
    <div className="space-y-4">
      <h2 className="flex items-center gap-2 font-bold text-red-700">
        <XCircle className="h-5 w-5 shrink-0" />
        {current.failureReason ?? 'Pagamento não concluído.'}
      </h2>
      <p className="text-sm text-slate-600">Seu plano não mudou.</p>
      <Button size="sm" onClick={() => setPayment(null)}>
        Tentar de novo
      </Button>
    </div>
  );

  const renderStep = () => {
    if (!payment) return renderForm();
    if (payment.status === 'pending') return renderPending(payment);
    return payment.status === 'paid' ? renderPaid(payment) : renderFailed(payment);
  };

  return (
    <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_280px]">
      <Card className="md:order-last">
        <h2 className="text-sm font-medium text-slate-500">Plano escolhido</h2>
        <p className="mt-1 text-lg font-extrabold text-slate-900">{plan.name}</p>
        <p className="mt-1 text-slate-700">
          <strong className="text-2xl font-extrabold text-slate-900">{formatCents(plan.priceCents)}</strong> por mês
        </p>
        <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-4 text-sm text-slate-600">
          <li>{formatFileSize(plan.storageLimitBytes)} de armazenamento</li>
          <li>{plan.maxActiveEvents === null ? 'Eventos ilimitados' : `Até ${plan.maxActiveEvents} evento(s) ativo(s)`}</li>
          <li>{plan.maxMembers === null ? 'Equipe ilimitada' : `${plan.maxMembers} usuário(s)`}</li>
        </ul>
      </Card>
      <Card>{renderStep()}</Card>
    </div>
  );
};

export const CheckoutPage: React.FC = () => {
  const { planSlug = '' } = useParams();
  const configQuery = useQuery({ queryKey: ['billingConfig'], queryFn: billingService.getConfig });
  const plansQuery = useQuery({ queryKey: ['plans'], queryFn: planService.listPlans });
  const plan = plansQuery.data?.find((item) => item.slug === planSlug);
  const isPayable = configQuery.data?.simulatorEnabled === true && plan !== undefined && plan.priceCents > 0;
  const previewQuery = useQuery({
    queryKey: ['planPreview', planSlug],
    queryFn: () => planService.previewMigration(planSlug),
    enabled: isPayable,
    // Read once when the page opens: it must describe the account before the payment
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const renderContent = () => {
    if (configQuery.isLoading || plansQuery.isLoading || previewQuery.isLoading) {
      return <p className="p-8 text-center text-sm text-slate-500">Carregando...</p>;
    }
    const error = configQuery.error ?? plansQuery.error ?? previewQuery.error;
    if (error) {
      return <Card className="text-sm text-slate-600">{errorMessage(error, 'Não foi possível abrir o pagamento.')}</Card>;
    }
    if (!isPayable || !configQuery.data || !previewQuery.data) {
      return <Card className="text-sm text-slate-600">Este plano não está disponível para pagamento.</Card>;
    }
    if (!previewQuery.data.allowed) {
      return (
        <Card className="space-y-2 text-sm text-red-700">
          {previewQuery.data.blockers.map((blocker) => (
            <p key={blocker.code}>{blocker.message}</p>
          ))}
        </Card>
      );
    }
    // The key starts a clean form when the address changes to another plan
    return <Checkout key={plan.slug} plan={plan} preview={previewQuery.data} testCards={configQuery.data.cards} />;
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <header>
        <Link to="/planos" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
          <ArrowLeft className="h-4 w-4" />
          Escolher outro plano
        </Link>
        <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">Dados de pagamento</h1>
        {configQuery.data?.simulatorEnabled && (
          <p className="mt-2 flex items-center gap-2 text-sm text-amber-800">
            <FlaskConical className="h-4 w-4 shrink-0" />
            Simulação: nada é cobrado e a nota não tem valor fiscal. Não informe um cartão real.
          </p>
        )}
      </header>
      {renderContent()}
    </div>
  );
};
