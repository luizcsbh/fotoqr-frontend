import React, { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { Button } from '../UI/Button';

/** Recovery codes right after they are created: the only moment they can be seen. */
export const RecoveryCodes: React.FC<{ codes: string[]; onDone: () => void }> = ({ codes, onDone }) => {
  const [isCopied, setIsCopied] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(codes.join('\n'));
      setIsCopied(true);
    } catch {
      // Clipboard blocked by the browser: the codes are on screen and can be downloaded
      setIsCopied(false);
    }
  };

  const download = () => {
    const text = `Códigos de recuperação do FotoQR\nCada código funciona uma única vez.\n\n${codes.join('\n')}\n`;
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'fotoqr-codigos-de-recuperacao.txt';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-bold text-slate-900">Guarde seus códigos de recuperação</h3>
        <p className="mt-1 text-sm text-slate-600">
          Use um deles para entrar se perder o celular. Cada código funciona uma única vez, e esta lista não será
          mostrada de novo.
        </p>
      </div>
      <ul className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-sm text-slate-900 sm:grid-cols-2">
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="secondary"
          onClick={copy}
          leftIcon={isCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        >
          {isCopied ? 'Copiados' : 'Copiar'}
        </Button>
        <Button type="button" variant="secondary" onClick={download} leftIcon={<Download className="h-4 w-4" />}>
          Baixar arquivo
        </Button>
      </div>
      <label className="flex cursor-pointer items-start gap-2.5 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={isSaved}
          onChange={(event) => setIsSaved(event.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-brand-600"
        />
        <span>Já guardei os códigos em um lugar seguro, fora do celular.</span>
      </label>
      <Button type="button" onClick={onDone} disabled={!isSaved}>
        Concluir
      </Button>
    </div>
  );
};
