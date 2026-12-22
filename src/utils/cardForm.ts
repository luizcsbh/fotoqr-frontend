import { BillingConfig } from '../services/billing.service';

export interface CardForm {
  number: string;
  holder: string;
  /** MM/AA */
  expiry: string;
  cvv: string;
}

export const EMPTY_CARD: CardForm = { number: '', holder: '', expiry: '', cvv: '' };

export const formatCardNumber = (value: string): string =>
  value.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ');

export const formatExpiry = (value: string): string => {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
};

function isExpiryValid(expiry: string): boolean {
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(expiry);
  if (!match) return false;
  // The card is valid until the last day of the month
  return new Date(2000 + Number(match[2]), Number(match[1]), 1) > new Date();
}

/**
 * Checks the form in the browser and exchanges it for the token of a test card. What was typed is
 * never sent to the server, and any number that is not a test one is refused.
 */
export function tokenizeTestCard(
  card: CardForm,
  testCards: BillingConfig['testCards']
): { token: string } | { error: string } {
  const testCard = testCards.find((item) => item.number === card.number.replace(/\D/g, ''));
  if (!testCard) return { error: 'Use um dos cartões de teste. Não informe um cartão real.' };
  if (!isExpiryValid(card.expiry)) return { error: 'Informe uma validade futura, no formato MM/AA.' };
  if (!/^\d{3}$/.test(card.cvv)) return { error: 'Informe o CVV com 3 dígitos.' };
  return { token: testCard.token };
}
