import React, { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Camera,
  CheckCircle2,
  Mail,
  QrCode,
  UserRound,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';
import { useGoogleClientId } from '../hooks/useGoogleAccount';
import { authService } from '../services/auth.service';
import { billingService } from '../services/billing.service';
import { googleAuthService, readCredentialEmail } from '../services/googleAuth.service';
import { LoginChallenge, loginPinService } from '../services/loginPin.service';
import { planService } from '../services/plan.service';
import { twoFactorService } from '../services/twoFactor.service';
import { AccountType, PlanDefinition } from '../types';
import { Card } from '../components/UI/Card';
import { Button } from '../components/UI/Button';
import { PasswordInput } from '../components/UI/PasswordInput';
import { CodeInput } from '../components/Security/CodeInput';
import { GoogleButton } from '../components/Security/GoogleButton';
import { PasswordMatchHint, PasswordRequirements } from '../components/UI/PasswordRequirements';
import { formatPlanPrice } from '../utils/billing';
import { isPasswordValid } from '../utils/passwordRules';

function getErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const { message } = error;
    if (typeof message === 'string') return message;
  }
  return 'Não foi possível concluir seu acesso. Tente novamente.';
}

export const LoginPage: React.FC = () => {
  const { isAuthenticated, refreshUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const isRegistering = searchParams.get('mode') === 'register';
  const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname || '/dashboard';
  // Set by the sign-up, which may lead to the payment instead of the page that asked for the login
  const destination = useRef<string | null>(null);
  const requestedPlanSlug = searchParams.get('plan') ?? '';
  const [name, setName] = useState('');
  const [accountType, setAccountType] = useState<AccountType>('personal');
  const [planSlug, setPlanSlug] = useState(requestedPlanSlug);
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [error, setError] = useState('');
  // Why the Google button led to another tab
  const [notice, setNotice] = useState('');
  // Google account chosen by someone who already has a password: linked right after they log in with it
  const pendingGoogle = useRef<{ credential: string; email: string; password: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Second step: code of the authenticator app or, in a suspicious login, PIN sent by e-mail
  const [challenge, setChallenge] = useState<LoginChallenge | null>(null);
  const [resendWait, setResendWait] = useState(0);
  const [code, setCode] = useState('');
  const [useRecoveryCode, setUseRecoveryCode] = useState(false);
  const { data: googleClientId } = useGoogleClientId();
  const { data: plans, isLoading: isLoadingPlans, isError: isPlansError } = useQuery({
    queryKey: ['plans'],
    queryFn: () => planService.listPlans(),
    enabled: isRegistering,
  });
  const { data: billingConfig, isLoading: isLoadingBilling } = useQuery({
    queryKey: ['billingConfig'],
    queryFn: billingService.getConfig,
    enabled: isRegistering,
  });
  const isPaymentEnabled = (billingConfig?.methods.length ?? 0) > 0;
  const registerablePlans = (plans ?? []).filter((plan) => plan.slug !== 'company_enterprise');
  const selectedPlan = registerablePlans.find((plan) => plan.slug === planSlug);
  const isPaidPlan = (selectedPlan?.priceCents ?? 0) > 0;
  const accountPlans = registerablePlans.filter((plan) => plan.segment === accountType);

  useEffect(() => {
    setPlanSlug(requestedPlanSlug);
    const requestedPlan = plans?.find((plan) => plan.slug === requestedPlanSlug && plan.slug !== 'company_enterprise');
    if (requestedPlan) setAccountType(requestedPlan.segment);
  }, [requestedPlanSlug, plans]);

  useEffect(() => {
    if (isAuthenticated) {
      navigate(destination.current ?? from, { replace: true });
    }
  }, [isAuthenticated, navigate, from]);

  const openSecondStep = useCallback((next: LoginChallenge) => {
    setChallenge(next);
    setResendWait(next.kind === 'pin' ? 60 : 0);
  }, []);

  const enterApp = useCallback(async () => {
    await refreshUser();
    navigate(destination.current ?? from, { replace: true });
  }, [refreshUser, navigate, from]);

  // A paid plan is only activated by its payment: the account starts on the initial plan
  const chooseSignupDestination = useCallback(() => {
    if (isPaidPlan && isPaymentEnabled) destination.current = `/planos/${planSlug}/pagamento`;
    else if (from.endsWith('/pagamento')) destination.current = '/dashboard';
  }, [isPaidPlan, isPaymentEnabled, planSlug, from]);

  const openTab = useCallback(
    (mode: 'register' | 'login') => {
      setSearchParams({ ...Object.fromEntries(searchParams), mode });
      setError('');
      setNotice('');
    },
    [searchParams, setSearchParams]
  );

  const handleGoogle = useCallback(
    async (credential: string) => {
      setError('');
      setNotice('');
      setIsSubmitting(true);
      try {
        const secondStep = await googleAuthService.signIn(
          credential,
          isRegistering
            ? { accountType, companyName: companyName.trim() || undefined, planSlug: isPaidPlan ? undefined : planSlug }
            : undefined
        );
        if (isRegistering) chooseSignupDestination();
        if (secondStep) {
          openSecondStep(secondStep);
          return;
        }
        await enterApp();
      } catch (googleError) {
        const { code: reason } = googleError as { code?: string };
        if (reason === 'GOOGLE_LINK_REQUIRED') {
          const googleEmail = readCredentialEmail(credential);
          pendingGoogle.current = { credential, email: googleEmail, password: '' };
          openTab('login');
          setEmail(googleEmail);
          setPassword('');
          setNotice(getErrorMessage(googleError));
        } else if (reason === 'GOOGLE_ACCOUNT_NOT_FOUND') {
          openTab('register');
          setNotice(getErrorMessage(googleError));
        } else {
          setError(getErrorMessage(googleError));
        }
      } finally {
        setIsSubmitting(false);
      }
    },
    [isRegistering, accountType, companyName, isPaidPlan, planSlug, chooseSignupDestination, enterApp, openTab, openSecondStep]
  );

  /** Runs once the password login is complete. A failure here never undoes the login. */
  const linkPendingGoogle = async () => {
    const pending = pendingGoogle.current;
    pendingGoogle.current = null;
    if (!pending?.password || pending.email !== email.trim().toLowerCase()) return;
    try {
      await googleAuthService.link(pending.password, pending.credential);
      toast.success('Conta Google vinculada. Da próxima vez, é só usar o Google.');
    } catch (linkError) {
      toast.error(`Você entrou, mas o Google não foi vinculado: ${getErrorMessage(linkError)}`, { duration: 8000 });
    }
  };

  useEffect(() => {
    if (resendWait <= 0) return;
    const timer = setTimeout(() => setResendWait((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendWait]);

  const handleResend = async () => {
    if (!challenge) return;
    setError('');
    setCode('');
    setIsSubmitting(true);
    try {
      openSecondStep({ ...challenge, token: await loginPinService.resend(challenge.token) });
      toast.success('Enviamos um novo código. O anterior não vale mais.');
    } catch (resendError) {
      setError(getErrorMessage(resendError));
    } finally {
      setIsSubmitting(false);
    }
  };

  const leaveSecondStep = () => {
    setChallenge(null);
    setCode('');
    setUseRecoveryCode(false);
  };

  const handleCodeSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!challenge) return;
    setError('');
    setIsSubmitting(true);
    try {
      if (challenge.kind === 'pin') await loginPinService.complete(challenge.token, code);
      else await twoFactorService.completeLogin(challenge.token, code);
      await linkPendingGoogle();
      await enterApp();
    } catch (submitError) {
      setError(getErrorMessage(submitError));
      setCode('');
      // The first step expired or was cancelled: ask for the password again
      if ((submitError as { status?: number }).status === 401) leaveSecondStep();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    if (isRegistering && !isPasswordValid(password, passwordConfirmation, [name, email])) {
      setError('A senha ainda não atende a todos os requisitos.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (isRegistering) {
        if (!selectedPlan) {
          setError('Escolha um plano para continuar.');
          return;
        }
        await authService.register(name, email, password, accountType, companyName, isPaidPlan ? undefined : planSlug);
        chooseSignupDestination();
      } else {
        const secondStep = await authService.login(email, password);
        if (pendingGoogle.current) pendingGoogle.current.password = password;
        if (secondStep) {
          openSecondStep(secondStep);
          setPassword('');
          return;
        }
        await linkPendingGoogle();
      }
      await enterApp();
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-8rem)] bg-canvas flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 mb-5 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar ao início</span>
        </Link>

        <Card padding="lg" className="shadow-xl shadow-slate-900/5 border-slate-200/80">
          <div className="text-center mb-7">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-brand-600 to-emerald-400 flex items-center justify-center text-white mx-auto mb-4 shadow-lg shadow-brand-500/25">
              <div className="relative">
                <Camera className="w-7 h-7" />
                <QrCode className="w-3.5 h-3.5 absolute -bottom-1 -right-1 bg-brand-700 rounded-sm p-0.5" />
              </div>
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              {challenge ? 'Confirme que é você' : isRegistering ? 'Crie sua conta' : 'Bem-vindo de volta'}
            </h1>
            <p className="mt-2 text-sm text-slate-500 leading-relaxed">
              {challenge?.kind === 'pin'
                ? `Este acesso é diferente do habitual. Enviamos um código de 6 números para ${challenge.email ?? 'o seu e-mail'}. Ele vale por 10 minutos.`
                : challenge
                ? useRecoveryCode
                  ? 'Digite um dos códigos de recuperação que você guardou.'
                  : 'Digite o código de 6 dígitos do seu aplicativo autenticador.'
                : isRegistering
                ? 'Cadastre-se para criar álbuns e compartilhar as fotos dos seus eventos.'
                : 'Entre para acessar seus eventos e álbuns.'}
            </p>
          </div>

          {challenge && (
            <form onSubmit={handleCodeSubmit} className="space-y-4">
              <CodeInput
                key={useRecoveryCode ? 'recovery' : 'app'}
                id="login-code"
                label={useRecoveryCode ? 'Código de recuperação' : challenge.kind === 'pin' ? 'Código recebido por e-mail' : 'Código de verificação'}
                value={code}
                onChange={setCode}
                allowRecoveryCode={useRecoveryCode}
                autoFocus
              />
              {error && (
                <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700" role="alert">
                  {error}
                </p>
              )}
              <Button type="submit" className="w-full" size="lg" isLoading={isSubmitting}>
                Entrar
              </Button>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                {challenge.kind === 'pin' ? (
                <button
                  type="button"
                  disabled={resendWait > 0 || isSubmitting}
                  onClick={() => void handleResend()}
                  className="text-brand-600 transition-colors hover:text-brand-800 disabled:text-slate-500"
                >
                  {resendWait > 0 ? `Reenviar código em ${resendWait}s` : 'Reenviar código'}
                </button>
                ) : (
                <button
                  type="button"
                  onClick={() => {
                    setUseRecoveryCode((value) => !value);
                    setCode('');
                    setError('');
                  }}
                  className="text-brand-600 hover:text-brand-800 transition-colors"
                >
                  {useRecoveryCode ? 'Usar o aplicativo autenticador' : 'Perdi o celular: usar código de recuperação'}
                </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    leaveSecondStep();
                    setError('');
                  }}
                  className="text-slate-500 hover:text-slate-800 transition-colors"
                >
                  Voltar
                </button>
              </div>
            </form>
          )}

          {!challenge && (
          <>
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 mb-6" role="tablist" aria-label="Acesso à conta">
            <button
              type="button"
              role="tab"
              aria-selected={isRegistering}
              onClick={() => openTab('register')}
              className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                isRegistering ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Criar conta
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!isRegistering}
              onClick={() => openTab('login')}
              className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                !isRegistering ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Entrar
            </button>
          </div>

          {notice && (
            <p className="mb-4 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-3 text-sm text-sky-900" role="status">
              {notice}
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegistering && (
              <>
                <div>
                  <span className="block text-sm font-semibold text-slate-700 mb-2">
                    Como você vai usar o FotoQR?
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setAccountType('personal');
                        if (selectedPlan?.segment !== 'personal') setPlanSlug('');
                      }}
                      className={`text-left p-3 rounded-xl border-2 transition-all ${
                        accountType === 'personal'
                          ? 'border-brand-600 bg-brand-50/60 shadow-xs'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-bold text-xs text-slate-900">
                        <Camera className="w-4 h-4 text-brand-600 shrink-0" />
                        <span>Uso Pessoal</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                        Quero apenas criar um álbum QR e compartilhar fotos da minha festa.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAccountType('company');
                        if (selectedPlan?.segment !== 'company') setPlanSlug('');
                      }}
                      className={`text-left p-3 rounded-xl border-2 transition-all ${
                        accountType === 'company'
                          ? 'border-indigo-600 bg-indigo-50/60 shadow-xs'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 font-bold text-xs text-slate-900">
                        <span className="inline-flex items-center gap-1.5">
                          <Building2 className="w-4 h-4 text-indigo-600 shrink-0" />
                          Empresa de Eventos
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                        Cerimonial, produtora ou casa de festas: convites, portaria, equipe e maior cota.
                      </p>
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="plan" className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Escolha seu plano
                  </label>
                  {isLoadingPlans ? (
                    <div className="h-11 rounded-xl border border-slate-200 bg-slate-50 animate-pulse" />
                  ) : isPlansError ? (
                    <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-800" role="alert">
                      Não foi possível carregar os planos. Atualize a página para tentar novamente.
                    </p>
                  ) : registerablePlans.length === 0 ? (
                    <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-800" role="alert">
                      Nenhum plano está disponível para cadastro no momento.
                    </p>
                  ) : (
                    <select
                      id="plan"
                      name="plan"
                      required
                      value={planSlug}
                      onChange={(event) => {
                        const nextPlan = registerablePlans.find((plan) => plan.slug === event.target.value);
                        setPlanSlug(event.target.value);
                        if (nextPlan) setAccountType(nextPlan.segment);
                      }}
                      className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-brand-500"
                    >
                      <option value="">Selecione um plano</option>
                      {accountPlans.map((plan) => (
                        <option key={plan.slug} value={plan.slug}>
                          {plan.name} — {formatPlanPrice(plan)}
                        </option>
                      ))}
                    </select>
                  )}
                  {selectedPlan && (
                    <div className="mt-2 rounded-xl border border-brand-100 bg-brand-50/60 px-3.5 py-3">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-bold text-slate-900">{selectedPlan.name}</span>
                        <span className="shrink-0 text-sm font-extrabold text-brand-800">{formatPlanPrice(selectedPlan)}</span>
                      </div>
                      {selectedPlan.description && (
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">{selectedPlan.description}</p>
                      )}
                      {isPaidPlan && (
                        <p className="mt-2 border-t border-brand-100 pt-2 text-xs font-medium leading-relaxed text-slate-700">
                          {isPaymentEnabled ? 'O pagamento é a próxima etapa. Até lá, sua conta fica com ' : 'Sua conta começa com '}
                          {selectedPlan.segment === 'company'
                            ? '14 dias de teste do plano Empresa Pro.'
                            : 'o plano pessoal gratuito.'}
                          {!isPaymentEnabled && ' Nada é cobrado no cadastro.'}
                        </p>
                      )}
                    </div>
                  )}
                  <Link
                    to="/planos"
                    className="mt-2 inline-flex text-xs font-semibold text-brand-700 hover:text-brand-800"
                  >
                    Comparar todos os planos e recursos
                  </Link>
                </div>

                <div>
                  <label htmlFor="name" className="block text-sm font-semibold text-slate-700 mb-1.5">
                    {accountType === 'company' ? 'Seu nome (responsável)' : 'Nome'}
                  </label>
                  <div className="relative">
                    <UserRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      id="name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      required
                      minLength={2}
                      maxLength={255}
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      placeholder="Seu nome"
                      className="h-11 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                </div>

                {accountType === 'company' && (
                  <div>
                    <label htmlFor="companyName" className="block text-sm font-semibold text-slate-700 mb-1.5">
                      Nome da empresa ou marca <span className="text-xs font-normal text-slate-400">(opcional)</span>
                    </label>
                    <div className="relative">
                      <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        id="companyName"
                        name="companyName"
                        type="text"
                        maxLength={255}
                        value={companyName}
                        onChange={(event) => setCompanyName(event.target.value)}
                        placeholder="Ex.: Studio Luz Eventos"
                        className="h-11 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>
                )}
              </>
            )}

            <div>
              <label htmlFor="email" className="block text-sm font-semibold text-slate-700 mb-1.5">
                E-mail
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={255}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="voce@exemplo.com"
                  className="h-11 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-semibold text-slate-700 mb-1.5">
                Senha
              </label>
              <PasswordInput
                id="password"
                name="password"
                autoComplete={isRegistering ? 'new-password' : 'current-password'}
                required
                maxLength={72}
                aria-describedby={isRegistering ? 'register-password-rules' : undefined}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={isRegistering ? 'Crie uma senha' : 'Sua senha'}
              />
              {isRegistering && (
                <PasswordRequirements
                  id="register-password-rules"
                  className="mt-2"
                  password={password}
                  confirmation={passwordConfirmation}
                  personal={[name, email]}
                />
              )}
            </div>

            {!isRegistering && (
              <div className="text-right">
                <Link
                  to="/esqueci-a-senha"
                  className="text-xs font-semibold text-brand-600 hover:text-brand-800 transition-colors"
                >
                  Esqueceu sua senha?
                </Link>
              </div>
            )}

            {isRegistering && (
              <div>
                <label htmlFor="password-confirmation" className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Confirme sua senha
                </label>
                <PasswordInput
                  id="password-confirmation"
                  name="password-confirmation"
                  autoComplete="new-password"
                  required
                  maxLength={72}
                  value={passwordConfirmation}
                  onChange={(event) => setPasswordConfirmation(event.target.value)}
                  placeholder="Digite a senha novamente"
                />
                <PasswordMatchHint password={password} confirmation={passwordConfirmation} />
              </div>
            )}

            {error && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700" role="alert">
                {error}
              </p>
            )}

            <Button
              type="submit"
              className="w-full"
              size="lg"
              isLoading={isSubmitting}
              disabled={isRegistering && (
                !isPasswordValid(password, passwordConfirmation, [name, email]) ||
                !selectedPlan ||
                isLoadingPlans ||
                isLoadingBilling ||
                isPlansError
              )}
            >
              {!isRegistering ? 'Entrar' : isPaidPlan && isPaymentEnabled ? 'Criar conta e pagar' : 'Criar minha conta'}
            </Button>
          </form>

          {googleClientId && (
            <div className="mt-5">
              <div className="mb-4 flex items-center gap-3 text-xs text-slate-500">
                <span className="h-px flex-1 bg-slate-200" />
                ou
                <span className="h-px flex-1 bg-slate-200" />
              </div>
              {isRegistering && (!selectedPlan || isLoadingBilling) ? (
                <p className="text-center text-sm text-slate-500">Escolha um plano para criar a conta com o Google.</p>
              ) : (
                <GoogleButton
                  key={isRegistering ? 'register' : 'login'}
                  clientId={googleClientId}
                  label={isRegistering ? 'Criar conta com o Google' : 'Entrar com o Google'}
                  onCredential={handleGoogle}
                />
              )}
            </div>
          )}

          <div className="mt-6 rounded-2xl border border-emerald-200/70 bg-emerald-50/80 p-4 text-xs text-emerald-900">
            <div className="flex items-center gap-2 font-bold text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Vai enviar fotos como convidado?</span>
            </div>
            <p className="mt-2 pl-6 leading-relaxed text-emerald-800/90">
              Convidados não precisam criar conta. Basta escanear o QR Code do evento para enviar fotos.
            </p>
          </div>
          </>
          )}
        </Card>

        <p className="mt-4 text-center text-xs text-slate-400">
          Autenticação protegida e senha armazenada de forma segura.
        </p>
      </div>
    </div>
  );
};
