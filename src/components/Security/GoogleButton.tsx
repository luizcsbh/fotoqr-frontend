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
  text: 'signin_with' | 'signup_with' | 'continue_with';
  onCredential: (credential: string) => void;
}

/** Official Google button. Gives back the signed credential, which the server checks. */
export const GoogleButton: React.FC<GoogleButtonProps> = ({ clientId, text, onCredential }) => {
  const container = useRef<HTMLDivElement>(null);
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
          text,
          locale: 'pt-BR',
          // Limits accepted by Google
          width: Math.min(400, Math.max(200, Math.floor(container.current.clientWidth))),
        });
      })
      .catch(() => {
        if (isCurrent) setHasFailed(true);
      });
    return () => {
      isCurrent = false;
    };
  }, [clientId, text]);

  if (hasFailed) {
    return (
      <p className="text-center text-xs text-slate-500" role="status">
        Não foi possível carregar o botão do Google. Verifique se um bloqueador do navegador o impediu e recarregue a página.
      </p>
    );
  }
  return <div ref={container} className="flex min-h-11 w-full justify-center" />;
};
