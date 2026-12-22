import React from 'react';
import { BillingConfig } from '../../services/billing.service';
import { CardForm, formatCardNumber, formatExpiry } from '../../utils/cardForm';
import { BILLING_FIELD_CLASS } from '../../utils/billing';
import { Button } from '../UI/Button';

interface CardFieldsProps {
  card: CardForm;
  testCards: BillingConfig['cards'];
  onChange: (card: CardForm) => void;
}

/** autoComplete is off so the browser does not offer the person's real cards. */
export const CardFields: React.FC<CardFieldsProps> = ({ card, testCards, onChange }) => {
  const nextYear = String((new Date().getFullYear() + 1) % 100).padStart(2, '0');

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-slate-50 p-3">
        <p className="text-xs font-medium text-slate-600">Escolha um cartão de teste para preencher os campos:</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {testCards.map((item) => (
            <Button
              key={item.token}
              type="button"
              size="sm"
              variant="secondary"
              onClick={() =>
                onChange({
                  number: formatCardNumber(item.number),
                  holder: 'CLIENTE DE TESTE',
                  expiry: `12/${nextYear}`,
                  cvv: '123',
                })
              }
            >
              {item.label}
            </Button>
          ))}
        </div>
      </div>
      <label className="block text-sm font-medium text-slate-700">
        Número do cartão
        <input
          className={BILLING_FIELD_CLASS}
          value={card.number}
          onChange={(event) => onChange({ ...card, number: formatCardNumber(event.target.value) })}
          inputMode="numeric"
          autoComplete="off"
          required
        />
      </label>
      <label className="block text-sm font-medium text-slate-700">
        Nome impresso no cartão
        <input
          className={BILLING_FIELD_CLASS}
          value={card.holder}
          onChange={(event) => onChange({ ...card, holder: event.target.value })}
          autoComplete="off"
          minLength={2}
          maxLength={60}
          required
        />
      </label>
      <div className="grid grid-cols-2 gap-4">
        <label className="block text-sm font-medium text-slate-700">
          Validade
          <input
            className={BILLING_FIELD_CLASS}
            value={card.expiry}
            onChange={(event) => onChange({ ...card, expiry: formatExpiry(event.target.value) })}
            placeholder="MM/AA"
            inputMode="numeric"
            autoComplete="off"
            required
          />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          CVV
          <input
            className={BILLING_FIELD_CLASS}
            value={card.cvv}
            onChange={(event) => onChange({ ...card, cvv: event.target.value.replace(/\D/g, '').slice(0, 3) })}
            inputMode="numeric"
            autoComplete="off"
            required
          />
        </label>
      </div>
    </div>
  );
};
