import React, { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { Camera, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { authService } from '../../services/auth.service';
import { errorMessage } from '../../utils/billing';
import { Button } from '../UI/Button';
import { Card } from '../UI/Card';
import { AccountRow } from './AccountLayout';

const SAVE_ERROR = 'Não foi possível salvar as alterações. Tente novamente.';

/** Photo, name and e-mail. The name opens for editing in place. */
export const ProfileCard: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [selectedAvatar, setSelectedAvatar] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  useEffect(() => {
    setAvatarLoadError(false);
  }, [user?.avatar_url]);

  useEffect(() => {
    if (!selectedAvatar) {
      setAvatarPreview('');
      return;
    }
    const previewUrl = URL.createObjectURL(selectedAvatar);
    setAvatarPreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [selectedAvatar]);

  const handleNameSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setIsSaving(true);
    try {
      await authService.updateProfile(name);
      await refreshUser();
      setIsEditing(false);
      toast.success('Nome atualizado.');
    } catch (saveError) {
      setError(errorMessage(saveError, SAVE_ERROR));
    } finally {
      setIsSaving(false);
    }
  };

  const handleAvatarChange = (event: ChangeEvent<HTMLInputElement>) => {
    setAvatarError('');
    const file = event.target.files?.[0] ?? null;
    event.target.value = '';
    if (file && !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setAvatarError('Escolha uma imagem JPG, PNG ou WEBP.');
      return;
    }
    if (file && file.size > 5 * 1024 * 1024) {
      setAvatarError('A imagem deve ter no máximo 5MB.');
      return;
    }
    setSelectedAvatar(file);
  };

  const handleAvatarUpload = async () => {
    if (!selectedAvatar) return;
    setAvatarError('');
    setIsUploadingAvatar(true);
    try {
      await authService.updateAvatar(selectedAvatar);
      setSelectedAvatar(null);
      await refreshUser();
      toast.success('Foto atualizada.');
    } catch (uploadError) {
      setAvatarError(errorMessage(uploadError, SAVE_ERROR));
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const displayedAvatar = avatarPreview || (!avatarLoadError ? user?.avatar_url : '');
  const isAvatarUnavailable = Boolean(user?.avatar_url && avatarLoadError && !avatarPreview);

  return (
    <Card padding="none" className="divide-y divide-slate-100">
      <div className="flex items-center gap-4 px-5 py-5 sm:px-6">
        {displayedAvatar ? (
          <img
            src={displayedAvatar}
            alt={`Foto de perfil de ${user?.name || 'usuário'}`}
            className="h-16 w-16 shrink-0 rounded-full border-2 border-slate-200 object-cover"
            onError={() => {
              if (!avatarPreview) setAvatarLoadError(true);
            }}
          />
        ) : (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
            <Camera className="h-7 w-7" />
          </div>
        )}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-700 transition-colors focus-within:ring-2 focus-within:ring-brand-500 hover:bg-slate-50">
              <Upload className="h-4 w-4" />
              {isAvatarUnavailable ? 'Recuperar foto' : 'Escolher foto'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarChange}
                className="sr-only"
                aria-label="Escolher foto do perfil"
              />
            </label>
            {selectedAvatar && (
              <Button type="button" size="sm" onClick={handleAvatarUpload} isLoading={isUploadingAvatar}>
                Enviar foto
              </Button>
            )}
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            {isAvatarUnavailable ? 'A foto atual não está disponível. Selecione a imagem novamente.' : 'JPG, PNG ou WEBP; máximo de 5MB.'}
          </p>
          {avatarError && <p className="mt-1.5 text-sm text-red-700" role="alert">{avatarError}</p>}
        </div>
      </div>

      {isEditing ? (
        <form onSubmit={handleNameSubmit} className="px-5 py-4 sm:px-6">
          <label htmlFor="profile-name" className="block text-xs text-slate-500">
            Nome completo
          </label>
          <input
            id="profile-name"
            type="text"
            autoComplete="name"
            minLength={2}
            maxLength={255}
            required
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-brand-500"
          />
          {error && <p className="mt-2 text-sm text-red-700" role="alert">{error}</p>}
          <div className="mt-3 flex gap-2">
            <Button type="submit" size="sm" isLoading={isSaving}>
              Salvar
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setIsEditing(false)}>
              Cancelar
            </Button>
          </div>
        </form>
      ) : (
        <AccountRow
          label="Nome completo"
          action={
            <Button
              size="sm"
              variant="ghost"
              aria-label="Editar nome"
              onClick={() => {
                setName(user?.name ?? '');
                setError('');
                setIsEditing(true);
              }}
            >
              Editar
            </Button>
          }
        >
          {user?.name}
        </AccountRow>
      )}

      <AccountRow label="E-mail">
        {user?.email}
        <p className="text-xs font-normal text-slate-500">O e-mail da conta não pode ser alterado.</p>
      </AccountRow>

      {user?.accountType === 'company' && user.organization && <AccountRow label="Empresa">{user.organization.name}</AccountRow>}
    </Card>
  );
};
