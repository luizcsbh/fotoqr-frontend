import { isObviousPassword } from './commonPasswords';

export interface PasswordRule {
  id: string;
  label: string;
  met: boolean;
}

/**
 * Same rules the backend enforces when a password is created, changed or reset.
 * `personal`: the person's name and e-mail, which make a password easy to guess.
 */
export function getPasswordRules(password: string, confirmation: string, personal: string[] = []): PasswordRule[] {
  return [
    { id: 'length', label: 'No mínimo 8 caracteres', met: password.length >= 8 },
    { id: 'upper', label: 'Pelo menos uma letra maiúscula (A-Z)', met: /[A-Z]/.test(password) },
    { id: 'lower', label: 'Pelo menos uma letra minúscula (a-z)', met: /[a-z]/.test(password) },
    { id: 'number', label: 'Pelo menos um número (0-9)', met: /[0-9]/.test(password) },
    { id: 'special', label: 'Pelo menos um caractere especial (ex.: ! @ # $ %)', met: /[^A-Za-z0-9]/.test(password) },
    {
      id: 'obvious',
      label: 'Não ser fácil de adivinhar (ex.: Senha123!, seu nome, sequências)',
      met: password.length >= 8 && !isObviousPassword(password, personal),
    },
    { id: 'match', label: 'As duas senhas são iguais', met: password.length > 0 && password === confirmation },
  ];
}

export function isPasswordValid(password: string, confirmation: string, personal: string[] = []): boolean {
  return getPasswordRules(password, confirmation, personal).every((rule) => rule.met);
}
