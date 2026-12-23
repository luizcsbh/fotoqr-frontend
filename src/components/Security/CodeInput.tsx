import React from 'react';

interface CodeInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Also accepts a recovery code (letters and dashes). */
  allowRecoveryCode?: boolean;
  autoFocus?: boolean;
}

export const CodeInput: React.FC<CodeInputProps> = ({ id, label, value, onChange, allowRecoveryCode, autoFocus }) => (
  <div>
    <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-slate-700">
      {label}
    </label>
    <input
      id={id}
      type="text"
      inputMode={allowRecoveryCode ? 'text' : 'numeric'}
      autoComplete="one-time-code"
      autoCapitalize="characters"
      spellCheck={false}
      required
      autoFocus={autoFocus}
      maxLength={allowRecoveryCode ? 24 : 7}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={allowRecoveryCode ? 'XXXX-XXXX-XXXX-XXXX' : '000000'}
      className="h-11 w-full rounded-xl border border-slate-300 bg-white px-4 font-mono text-base tracking-widest text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-brand-500"
    />
  </div>
);
