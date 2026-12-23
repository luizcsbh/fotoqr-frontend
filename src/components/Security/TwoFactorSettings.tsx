import React, { FormEvent, useCallback, useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { ShieldCheck } from 'lucide-react';
import { Card } from '../UI/Card';
import { Button } from '../UI/Button';
import { PasswordInput } from '../UI/PasswordInput';
import { TwoFactorSetup, TwoFactorStatus, twoFactorService } from '../../services/twoFactor.service';
import { CodeInput } from './CodeInput';
import { RecoveryCodes } from './RecoveryCodes';

function getErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'message' in error && typeof error.message === 'string') {
    return error.message;
  }
  return 'Não foi possível concluir. Tente novamente.';
}

type Step = 'idle' | 'password' | 'scan' | 'codes' | 'disable' | 'regenerate';

/** Turns two-step verification on or off and manages the recovery codes. */
export const TwoFactorSettings: React.FC<{ onActivated?: () => void }> = ({ onActivated }) => {
  const [status, setStatus] = useState<TwoFactorStatus | null>(null);
  const [step, setStep] = useState<Step>('idle');
  const [setup, setSetup] = useState<TwoFactorSetup | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadStatus = useCallback(async () => {
    try {
      setStatus(await twoFactorService.getStatus());
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const goTo = (next: Step) => {
    setStep(next);
    setPassword('');
    setCode('');
    setError('');
    setMessage('');
  };

  const submit = (action: () => Promise<void>) => async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      await action();
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePassword = submit(async () => {
    setSetup(await twoFactorService.startSetup(password));
    goTo('scan');
  });

  const handleEnable = submit(async () => {
    setRecoveryCodes(await twoFactorService.enable(code));
    setSetup(null);
    goTo('codes');
  });

  const handleDisable = submit(async () => {
    await twoFactorService.disable(password, code);
    await loadStatus();
    goTo('idle');
    setMessage('Verificação em duas etapas desativada.');
  });

  const handleRegenerate = submit(async () => {
    setRecoveryCodes(await twoFactorService.regenerateRecoveryCodes(password, code));
    goTo('codes');
  });

  const handleCodesSaved = async () => {
    setRecoveryCodes([]);
    await loadStatus();
    goTo('idle');
    onActivated?.();
  };

  const passwordField = (
    <div>
      <label htmlFor="two-factor-password" className="mb-1.5 block text-sm font-semibold text-slate-700">
        Sua senha
      </label>
      <PasswordInput
        id="two-factor-password"
        autoComplete="current-password"
        maxLength={72}
        required
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
    </div>
  );
  const cancelButton = (
    <Button type="button" variant="ghost" onClick={() => goTo('idle')}>
      Cancelar
    </Button>
  );

  return (
    <Card padding="lg">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <ShieldCheck className="h-5 w-5 text-brand-600" />
        <h2 className="text-lg font-bold text-slate-900">Verificação em duas etapas</h2>
        {status?.enabled && (
          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">Ativada</span>
        )}
      </div>

      {step === 'idle' && status && !status.enabled && (
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Além da senha, o login pede um código gerado por um aplicativo no seu celular, como Google Authenticator ou
            Microsoft Authenticator. Assim, ninguém entra só com a sua senha.
          </p>
          <Button type="button" onClick={() => goTo('password')} leftIcon={<ShieldCheck className="h-4 w-4" />}>
            Ativar
          </Button>
        </div>
      )}

      {step === 'idle' && status?.enabled && (
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            {status.recoveryCodesLeft === 1
              ? 'Resta 1 código de recuperação.'
              : `Restam ${status.recoveryCodesLeft} códigos de recuperação.`}{' '}
            {status.recoveryCodesLeft <= 3 && 'Gere novos antes que acabem.'}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" onClick={() => goTo('regenerate')}>
              Gerar novos códigos
            </Button>
            {!status.required && (
              <Button type="button" variant="ghost" onClick={() => goTo('disable')}>
                Desativar
              </Button>
            )}
          </div>
          {status.required && (
            <p className="text-xs text-slate-500">Obrigatória para contas de super admin; não pode ser desativada.</p>
          )}
        </div>
      )}

      {step === 'password' && (
        <form onSubmit={handlePassword} className="space-y-4">
          <p className="text-sm text-slate-600">Confirme sua senha para começar.</p>
          {passwordField}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" isLoading={isSubmitting}>
              Continuar
            </Button>
            {cancelButton}
          </div>
        </form>
      )}

      {step === 'scan' && setup && (
        <form onSubmit={handleEnable} className="space-y-5">
          <div>
            <h3 className="text-sm font-bold text-slate-900">1. Leia o QR Code com o aplicativo autenticador</h3>
            <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="w-fit rounded-xl border border-slate-200 bg-white p-3">
                <QRCodeSVG value={setup.otpauthUrl} size={168} level="M" />
              </div>
              <div className="min-w-0 text-sm text-slate-600">
                <p>Não consegue ler? Digite esta chave no aplicativo:</p>
                <p className="mt-2 break-all rounded-lg bg-slate-100 px-3 py-2 font-mono text-sm text-slate-900">
                  {setup.secret.match(/.{1,4}/g)?.join(' ')}
                </p>
              </div>
            </div>
          </div>
          <div>
            <h3 className="mb-3 text-sm font-bold text-slate-900">2. Digite o código que apareceu no aplicativo</h3>
            <CodeInput id="two-factor-code" label="Código de 6 dígitos" value={code} onChange={setCode} autoFocus />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" isLoading={isSubmitting}>
              Ativar verificação
            </Button>
            {cancelButton}
          </div>
        </form>
      )}

      {step === 'codes' && <RecoveryCodes codes={recoveryCodes} onDone={() => void handleCodesSaved()} />}

      {(step === 'disable' || step === 'regenerate') && (
        <form onSubmit={step === 'disable' ? handleDisable : handleRegenerate} className="space-y-4">
          <p className="text-sm text-slate-600">
            {step === 'disable'
              ? 'Depois disso, a senha sozinha volta a abrir sua conta.'
              : 'Os códigos de recuperação atuais deixam de funcionar.'}
          </p>
          {passwordField}
          <CodeInput
            id="two-factor-confirm-code"
            label="Código do aplicativo ou de recuperação"
            value={code}
            onChange={setCode}
            allowRecoveryCode
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant={step === 'disable' ? 'danger' : 'primary'} isLoading={isSubmitting}>
              {step === 'disable' ? 'Desativar verificação' : 'Gerar novos códigos'}
            </Button>
            {cancelButton}
          </div>
        </form>
      )}

      {error && <p className="mt-4 text-sm text-red-700" role="alert">{error}</p>}
      {message && <p className="mt-4 text-sm text-emerald-700" role="status">{message}</p>}
    </Card>
  );
};
