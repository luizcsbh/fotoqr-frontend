import React from 'react';
import { CreditCard, UserRound } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';

const SECTIONS = [
  { to: '/conta', label: 'Conta', icon: UserRound },
  { to: '/conta/assinatura', label: 'Assinatura', icon: CreditCard },
];

/** "Minha conta": side menu on large screens, tabs on small ones. */
export const AccountLayout: React.FC = () => (
  <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
    <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">Minha conta</h1>
    <div className="mt-6 grid items-start gap-6 md:grid-cols-[200px_minmax(0,1fr)] md:gap-10">
      <nav
        aria-label="Minha conta"
        className="flex border-b border-slate-200 md:sticky md:top-24 md:flex-col md:gap-1 md:border-b-0"
      >
        {SECTIONS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end
            className={({ isActive }) =>
              `-mb-px flex flex-1 items-center justify-center gap-2.5 border-b-2 px-4 py-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-brand-500 md:mb-0 md:flex-none md:justify-start md:rounded-xl md:border-b-0 md:py-2.5 ${
                isActive
                  ? 'border-brand-600 font-bold text-slate-900 md:bg-slate-100'
                  : 'border-transparent font-medium text-slate-600 hover:text-slate-900'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="min-w-0 space-y-8">
        <Outlet />
      </div>
    </div>
  </div>
);

/** Titled block of the account pages. */
export const AccountSection: React.FC<{ title: string; description?: string; children: React.ReactNode }> = ({
  title,
  description,
  children,
}) => (
  <section>
    <h2 className="text-lg font-extrabold text-slate-900">{title}</h2>
    {description && <p className="mt-1 text-sm text-slate-600">{description}</p>}
    <div className="mt-3">{children}</div>
  </section>
);

/** Line of a card: label, value and, optionally, what can be done with it. */
export const AccountRow: React.FC<{ label: string; action?: React.ReactNode; children: React.ReactNode }> = ({ label, action, children }) => (
  <div className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6">
    <div className="min-w-0">
      <p className="text-xs text-slate-500">{label}</p>
      <div className="mt-0.5 break-words text-sm font-semibold text-slate-900">{children}</div>
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
);
