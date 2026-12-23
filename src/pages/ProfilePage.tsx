import React from 'react';
import { AccountSection } from '../components/Account/AccountLayout';
import { PasswordCard } from '../components/Account/PasswordCard';
import { ProfileCard } from '../components/Account/ProfileCard';
import { SubscriptionCard } from '../components/Account/SubscriptionCard';
import { TwoFactorSettings } from '../components/Security/TwoFactorSettings';

/** /conta — personal data, summary of the subscription and security. */
export const ProfilePage: React.FC = () => (
  <>
    <AccountSection title="Informações da conta">
      <ProfileCard />
    </AccountSection>
    <AccountSection title="Minha assinatura">
      <SubscriptionCard />
    </AccountSection>
    <AccountSection title="Segurança">
      <div className="space-y-4">
        <PasswordCard />
        <TwoFactorSettings />
      </div>
    </AccountSection>
  </>
);
