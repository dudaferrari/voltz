import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { ArrowLeft, FolderHeart, KeyRound, Mail, MailCheck } from 'lucide-react';
import { Button, Field, LoadingScreen, TextInput } from '../../components/ui';
import { getErrorMessage } from '../../lib/errors';
import { supabase } from '../../lib/supabase';
import { useAuth } from './AuthProvider';
import './auth.css';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CODE_LENGTH = 6;
const RESEND_SECONDS = 60;

/** Lê erros que o Supabase devolve na URL quando um link antigo expirou ou é inválido */
function readLinkError(): string | null {
  const params = new URLSearchParams(window.location.hash.slice(1) || window.location.search.slice(1));
  const code = params.get('error_code');
  if (!params.get('error') && !code) return null;
  if (code === 'otp_expired') return 'Esse link expirou ou já foi usado. Peça um código novo abaixo.';
  return params.get('error_description')?.replace(/\+/g, ' ') ?? 'Não foi possível entrar com esse link.';
}

/**
 * Login sem senha em duas etapas: e-mail -> código de 6 dígitos.
 * O código é digitado no próprio app, então funciona também no atalho da tela inicial do celular,
 * que não compartilha a sessão com o navegador onde um link de e-mail abriria.
 */
export function LoginPage() {
  const { session, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(readLinkError);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  useEffect(() => {
    if (step === 'code') codeRef.current?.focus();
  }, [step]);

  if (loading) return <LoadingScreen />;
  if (session) return <Navigate to="/" replace />;

  function validEmail(): string | null {
    const value = email.trim().toLowerCase();
    if (!EMAIL_RE.test(value)) {
      setError('Digite um e-mail válido.');
      return null;
    }
    return value;
  }

  async function sendCode(target: string) {
    setSending(true);
    setError(null);
    const { error: err } = await supabase.auth.signInWithOtp({
      email: target,
      options: { emailRedirectTo: window.location.origin },
    });
    setSending(false);
    if (err) {
      setError(getErrorMessage(err));
      return;
    }
    setEmail(target);
    setCode('');
    setCodeSent(true);
    setStep('code');
    setCooldown(RESEND_SECONDS);
  }

  async function verify(token: string) {
    setVerifying(true);
    setError(null);
    const { error: err } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token, type: 'email' });
    setVerifying(false);
    if (err) {
      setError(getErrorMessage(err));
      setCode('');
      codeRef.current?.focus();
    }
    // Em caso de sucesso, o AuthProvider recebe a sessão e esta tela redireciona sozinha
  }

  function onSubmitEmail(e: FormEvent) {
    e.preventDefault();
    const value = validEmail();
    if (value) void sendCode(value);
  }

  function onHaveCode() {
    const value = validEmail();
    if (!value) return;
    setEmail(value);
    setError(null);
    setCodeSent(false);
    setStep('code');
  }

  function onCodeChange(value: string) {
    const digits = value.replace(/\D/g, '').slice(0, CODE_LENGTH);
    setCode(digits);
    setError(null);
    if (digits.length === CODE_LENGTH && !verifying) void verify(digits);
  }

  function onSubmitCode(e: FormEvent) {
    e.preventDefault();
    if (code.length !== CODE_LENGTH) {
      setError(`O código tem ${CODE_LENGTH} números.`);
      return;
    }
    void verify(code);
  }

  return (
    <main className="auth-page">
      <div className="auth-card animate-in">
        <div className="auth-logo">
          <FolderHeart size={30} />
        </div>

        {step === 'code' ? (
          <>
            <div className="auth-sent-icon">
              <MailCheck size={28} />
            </div>
            <h1>Digite o código</h1>
            <p className="auth-text">
              {codeSent ? 'Enviamos um código' : 'Use o código mais recente enviado'} para <strong>{email}</strong>.
              Digite os {CODE_LENGTH} números aqui para entrar.
            </p>
            <form onSubmit={onSubmitCode} className="auth-form" noValidate>
              <Field label="Código" error={error}>
                {(id, describedBy) => (
                  <TextInput
                    id={id}
                    ref={codeRef}
                    className="code-input"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder={'0'.repeat(CODE_LENGTH)}
                    maxLength={CODE_LENGTH}
                    value={code}
                    disabled={verifying}
                    onChange={(e) => onCodeChange(e.target.value)}
                    aria-describedby={describedBy}
                    aria-invalid={Boolean(error)}
                  />
                )}
              </Field>
              <Button type="submit" block loading={verifying} icon={<KeyRound size={18} />}>
                Entrar
              </Button>
            </form>
            <Button
              variant="secondary"
              block
              loading={sending}
              disabled={cooldown > 0 || verifying}
              onClick={() => sendCode(email.trim().toLowerCase())}
            >
              {cooldown > 0 ? `Enviar novo código em ${cooldown}s` : 'Enviar novo código'}
            </Button>
            <Button
              variant="ghost"
              block
              icon={<ArrowLeft size={18} />}
              onClick={() => {
                setStep('email');
                setError(null);
              }}
            >
              Usar outro e-mail
            </Button>
          </>
        ) : (
          <>
            <h1>Seu organizador</h1>
            <p className="auth-text">
              Sem senha: digite seu e-mail e enviaremos um código de acesso. Você só precisa fazer isso uma vez por
              aparelho.
            </p>
            <form onSubmit={onSubmitEmail} className="auth-form" noValidate>
              <Field label="E-mail" error={error}>
                {(id, describedBy) => (
                  <TextInput
                    id={id}
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="voce@email.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setError(null);
                    }}
                    aria-describedby={describedBy}
                    aria-invalid={Boolean(error)}
                  />
                )}
              </Field>
              <Button type="submit" block loading={sending} icon={<Mail size={18} />}>
                Enviar código
              </Button>
            </form>
            <Button variant="ghost" block onClick={onHaveCode} disabled={sending}>
              Já tenho um código
            </Button>
          </>
        )}
      </div>
    </main>
  );
}
