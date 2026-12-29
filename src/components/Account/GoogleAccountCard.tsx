import React, { FormEvent, useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { GOOGLE_ACCOUNT_KEY, useGoogleAccount, useGoogleClientId } from '../../hooks/useGoogleAccount';
import { googleAuthService } from '../../services/googleAuth.service';
import { errorMessage } from '../../utils/billing';
import { GoogleButton } from '../Security/GoogleButton';
import { Button } from '../UI/Button';
import { Card } from '../UI/Card';
import { PasswordInput } from '../UI/PasswordInput';
import { AccountRow } from './AccountLayout';

/** Links and unlinks the Google account used to log in. */
export const GoogleAccountCard: React.FC = () => {
  const queryClient = useQueryClient();
  const { data: clientId } = useGoogleClientId();
  const { data: account } = useGoogleAccount();
  const [isEditing, setIsEditing] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const close = () => {
    setIsEditing(false);
    setPassword('');
    setError('');
  };

  const save = useCallback(
    async (action: () => Promise<void>, success: string) => {
      setError('');
      setIsSaving(true);
      try {
        await action();
        await queryClient.invalidateQueries({ queryKey: GOOGLE_ACCOUNT_KEY });
        setIsEditing(false);
        setPassword('');
        toast.success(success);
      } catch (saveError) {
        setError(errorMessage(saveError, 'Não foi possível salvar. Tente novamente.'));
      } finally {
        setIsSaving(false);
      }
    },
    [queryClient]
  );

  const handleCredential = useCallback(
    (credential: string) => void save(() => googleAuthService.link(password, credential), 'Conta Google vinculada.'),
    [save, password]
  );

  const handleUnlink = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void save(() => googleAuthService.unlink(password), 'Conta Google desvinculada. As outras sessões foram encerradas.');
  };

  // Once linked it can always be unlinked, even if the server turned Google sign-in off
  if (!account || (!account.linked && !clientId)) return null;

  if (!isEditing) {
    return (
      <Card padding="none">
        <AccountRow
          label="Conta Google"
          action={
            <Button size="sm" variant="ghost" onClick={() => setIsEditing(true)}>
              {account.linked ? 'Desvincular' : 'Vincular'}
            </Button>
          }
        >
          {account.linked ? account.email : 'Não vinculada'}
        </AccountRow>
      </Card>
    );
  }

  const cancelButton = (
    <Button type="button" variant="ghost" onClick={close}>
      {account.hasPassword ? 'Cancelar' : 'Entendi'}
    </Button>
  );

  return (
    <Card>
      <h3 className="font-bold text-slate-900">{account.linked ? 'Desvincular conta Google' : 'Vincular conta Google'}</h3>
      {!account.hasPassword ? (
        <div className="mt-2 space-y-4">
          <p className="text-sm text-slate-600">
            Hoje você só entra com o Google. Crie uma senha primeiro, em “Senha”, para não perder o acesso à sua conta.
          </p>
          {cancelButton}
        </div>
      ) : (
        <form onSubmit={account.linked ? handleUnlink : (event) => event.preventDefault()} className="mt-2 space-y-4">
          <p className="text-sm text-slate-600">
            {account.linked
              ? `Depois disso, você entra só com e-mail e senha. ${account.email} deixa de abrir esta conta.`
              : 'Confirme sua senha e escolha a conta Google. Depois disso, ela também abre a sua conta.'}
          </p>
          <div>
            <label htmlFor="google-password" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Sua senha
            </label>
            <PasswordInput
              id="google-password"
              autoComplete="current-password"
              maxLength={72}
              required
              autoFocus
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>
          {!account.linked && clientId && password && (
            <GoogleButton clientId={clientId} label="Continuar com o Google" onCredential={handleCredential} />
          )}
          {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
          <div className="flex gap-2">
            {account.linked && (
              <Button type="submit" variant="danger" isLoading={isSaving} disabled={!password}>
                Desvincular
              </Button>
            )}
            {cancelButton}
          </div>
        </form>
      )}
    </Card>
  );
};
