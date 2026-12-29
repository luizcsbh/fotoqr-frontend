import React, { useEffect, useRef, useState } from 'react';

interface GoogleIdentity {
  initialize: (options: { client_id: string; callback: (response: { credential?: string }) => void }) => void;
  renderButton: (parent: HTMLElement, options: Record<string, string | number>) => void;
}

declare global {
  interface Window {
    google?: { accounts?: { id?: GoogleIdentity } };
  }
}

const SCRIPT_URL = 'https://accounts.google.com/gsi/client?hl=pt-BR';
const LOGO_URL = 'https://developers.google.com/identity/images/g-logo.png';

let loading: Promise<GoogleIdentity> | null = null;
let initializedFor: string | null = null;
/** Google keeps a single callback for the page: it goes to the button on screen. */
let currentHandler: ((credential: string) => void) | null = null;

function loadGoogle(): Promise<GoogleIdentity> {
  loading ??= new Promise<GoogleIdentity>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => {
      const identity = window.google?.accounts?.id;
      if (identity) resolve(identity);
      else reject(new Error('Google indisponível'));
    };
    script.onerror = () => {
      script.remove();
      reject(new Error('Google indisponível'));
    };
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    loading = null; // the next button tries again
    throw error;
  });
  return loading;
}

export interface GoogleButtonProps {
  clientId: string;
  label: string;
  onCredential: (credential: string) => void;
}

/**
 * Gives back the credential signed by Google, which the server checks. Google writes the text of its
 * own button and changes it to "Continuar como..." for people it recognizes, so ours, which always
 * says the same, is what is seen; Google's lies over it, invisible, and receives the click.
 */
export const GoogleButton: React.FC<GoogleButtonProps> = ({ clientId, label, onCredential }) => {
  const container = useRef<HTMLDivElement>(null);
  const [isReady, setIsReady] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    currentHandler = onCredential;
    return () => {
      if (currentHandler === onCredential) currentHandler = null;
    };
  }, [onCredential]);

  useEffect(() => {
    let isCurrent = true;
    loadGoogle()
      .then((google) => {
        if (!isCurrent || !container.current) return;
        if (initializedFor !== clientId) {
          google.initialize({
            client_id: clientId,
            callback: ({ credential }) => {
              if (credential) currentHandler?.(credential);
            },
          });
          initializedFor = clientId;
        }
        container.current.replaceChildren();
        google.renderButton(container.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'signin_with',
          locale: 'pt-BR',
          // Limits accepted by Google
          width: Math.min(400, Math.max(200, Math.floor(container.current.clientWidth))),
        });
        setIsReady(true);
      })
      .catch(() => {
        if (isCurrent) setHasFailed(true);
      });
    return () => {
      isCurrent = false;
    };
  }, [clientId]);

  if (hasFailed) {
    return (
      <p className="text-center text-xs text-slate-500" role="status">
        Não foi possível carregar o botão do Google. Verifique se um bloqueador do navegador o impediu e recarregue a página.
      </p>
    );
  }
  return (
    <div
      className={`relative mx-auto h-11 w-full max-w-[400px] overflow-hidden rounded-xl border border-slate-300 bg-white transition-colors focus-within:ring-2 focus-within:ring-brand-500 hover:bg-slate-50 ${
        isReady ? '' : 'opacity-60'
      }`}
    >
      <div aria-hidden="true" className="flex h-full items-center justify-center gap-3 px-4 text-sm font-semibold text-slate-800">
        <img src={LOGO_URL} alt="" width={20} height={20} className="h-5 w-5 object-contain" />
        {label}
      </div>
      {/* Google's button is 40px high: stretched so that the whole of ours can be clicked */}
      <div ref={container} className="absolute inset-0 flex scale-y-125 items-center justify-center opacity-[0.01]" />
    </div>
  );
};
