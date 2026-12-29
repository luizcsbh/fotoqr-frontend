import React, { FormEvent, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { useGoogleAccount } from '../../hooks/useGoogleAccount';
import { authService } from '../../services/auth.service';
import { errorMessage } from '../../utils/billing';
import { isPasswordValid } from '../../utils/passwordRules';
import { Button } from '../UI/Button';
import { Card } from '../UI/Card';
import { PasswordInput } from '../UI/PasswordInput';
import { PasswordMatchHint, PasswordRequirements } from '../UI/PasswordRequirements';
import { AccountRow } from './AccountLayout';

export const PasswordCard: React.FC = () => {
  const { user } = useAuth();
  const { data: account } = useGoogleAccount();
  const [isEditing, setIsEditing] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const personal = [user?.name ?? '', user?.email ?? ''];
  const isValid = isPasswordValid(newPassword, passwordConfirmation, personal);

  const close = () => {
    setIsEditing(false);
    setCurrentPassword('');
    setNewPassword('');
    setPasswordConfirmation('');
    setError('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isValid) return;
    setError('');
    setIsSaving(true);
    try {
      await authService.changePassword(currentPassword, newPassword);
      close();
      toast.success('Senha alterada. As outras sessões foram encerradas.');
    } catch (saveError) {
      setError(errorMessage(saveError, 'Não foi possível alterar a senha. Tente novamente.'));
    } finally {
      setIsSaving(false);
    }
  };

  const sendCreationLink = async () => {
    if (!user) return;
    setIsSaving(true);
    try {
      await authService.forgotPassword(user.email);
      toast.success(`Pedido enviado. Em instantes, um link para criar a senha chega em ${user.email}.`, { duration: 8000 });
    } catch (sendError) {
      toast.error(errorMessage(sendError, 'Não foi possível pedir o link. Tente novamente.'));
    } finally {
      setIsSaving(false);
    }
  };

  // Account created with Google
  if (account && !account.hasPassword) {
    return (
      <Card padding="none">
        <AccountRow
          label="Senha"
          action={
            <Button size="sm" variant="ghost" onClick={() => void sendCreationLink()} isLoading={isSaving}>
              Criar senha
            </Button>
          }
        >
          Ainda não criada
          <p className="text-xs font-normal text-slate-500">Enviamos um link para o seu e-mail.</p>
        </AccountRow>
      </Card>
    );
  }

  if (!isEditing) {
    return (
      <Card padding="none">
        <AccountRow
          label="Senha"
          action={
            <Button size="sm" variant="ghost" onClick={() => setIsEditing(true)}>
              Alterar senha
            </Button>
          }
        >
          <span aria-label="Senha oculta">••••••••</span>
        </AccountRow>
      </Card>
    );
  }

  return (
    <Card>
      <h3 className="font-bold text-slate-900">Alterar senha</h3>
      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div>
          <label htmlFor="current-password" className="mb-1.5 block text-sm font-semibold text-slate-700">
            Senha atual
          </label>
          <PasswordInput
            id="current-password"
            autoComplete="current-password"
            maxLength={72}
            required
            autoFocus
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
          />
        </div>
        <div>
          <label htmlFor="new-password" className="mb-1.5 block text-sm font-semibold text-slate-700">
            Nova senha
          </label>
          <PasswordInput
            id="new-password"
            autoComplete="new-password"
            maxLength={72}
            required
            aria-describedby="new-password-rules"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
          />
          <PasswordRequirements
            id="new-password-rules"
            className="mt-2"
            password={newPassword}
            confirmation={passwordConfirmation}
            personal={personal}
          />
        </div>
        <div>
          <label htmlFor="password-confirmation" className="mb-1.5 block text-sm font-semibold text-slate-700">
            Confirmar nova senha
          </label>
          <PasswordInput
            id="password-confirmation"
            autoComplete="new-password"
            maxLength={72}
            required
            value={passwordConfirmation}
            onChange={(event) => setPasswordConfirmation(event.target.value)}
          />
          <PasswordMatchHint password={newPassword} confirmation={passwordConfirmation} />
        </div>
        {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
        <div className="flex gap-2">
          <Button type="submit" isLoading={isSaving} disabled={!currentPassword || !isValid}>
            Salvar nova senha
          </Button>
          <Button type="button" variant="ghost" onClick={close}>
            Cancelar
          </Button>
        </div>
      </form>
    </Card>
  );
};
