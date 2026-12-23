import React from 'react';
import { useAuth } from '../../hooks/useAuth';
import { TwoFactorSettings } from './TwoFactorSettings';

/** Shown in place of any page to a super admin who has not turned on two-step verification yet. */
export const TwoFactorRequired: React.FC = () => {
  const { refreshUser } = useAuth();
  return (
    <div className="min-h-[calc(100vh-8rem)] bg-canvas px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-2xl">
        <header className="mb-6">
          <h1 className="text-2xl font-black tracking-tight text-slate-900">Proteja sua conta para continuar</h1>
          <p className="mt-1 text-sm text-slate-500">
            Contas de super admin acessam os dados de todos os clientes, por isso exigem verificação em duas etapas.
          </p>
        </header>
        <TwoFactorSettings onActivated={() => void refreshUser()} />
      </div>
    </div>
  );
};
