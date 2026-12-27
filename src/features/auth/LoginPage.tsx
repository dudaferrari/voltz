import { useEffect, useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { ArrowLeft, FolderHeart, Mail, MailCheck } from 'lucide-react';
import { Button, Field, LoadingScreen, TextInput } from '../../components/ui';
import { getErrorMessage } from '../../lib/errors';
import { supabase } from '../../lib/supabase';
import { useAuth } from './AuthProvider';
import './auth.css';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESEND_SECONDS = 60;

/** Lê erros que o Supabase devolve na URL quando o link expirou ou é inválido */
function readLinkError(): string | null {
  const params = new URLSearchParams(window.location.hash.slice(1) || window.location.search.slice(1));
  const code = params.get('error_code');
  if (!params.get('error') && !code) return null;
  if (code === 'otp_expired') return 'Esse link expirou ou já foi usado. Peça um novo abaixo.';
  return params.get('error_description')?.replace(/\+/g, ' ') ?? 'Não foi possível entrar com esse link.';
}

export function LoginPage() {
  const { session, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(readLinkError);
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  if (loading) return <LoadingScreen />;
  if (session) return <Navigate to="/" replace />;

  async function sendLink(target: string) {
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
    setSentTo(target);
    setCooldown(RESEND_SECONDS);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const value = email.trim().toLowerCase();
    if (!EMAIL_RE.test(value)) {
      setError('Digite um e-mail válido.');
      return;
    }
    void sendLink(value);
  }

  return (
    <main className="auth-page">
      <div className="auth-card animate-in">
        <div className="auth-logo">
          <FolderHeart size={30} />
        </div>

        {sentTo ? (
          <>
            <div className="auth-sent-icon">
              <MailCheck size={28} />
            </div>
            <h1>Confira seu e-mail</h1>
            <p className="auth-text">
              Enviamos um link de acesso para <strong>{sentTo}</strong>. Abra o e-mail neste aparelho e toque no link para
              entrar.
            </p>
            {error && (
              <p className="field-error" role="alert">
                {error}
              </p>
            )}
            <Button variant="secondary" block loading={sending} disabled={cooldown > 0} onClick={() => sendLink(sentTo)}>
              {cooldown > 0 ? `Reenviar em ${cooldown}s` : 'Reenviar link'}
            </Button>
            <Button variant="ghost" block icon={<ArrowLeft size={18} />} onClick={() => setSentTo(null)}>
              Usar outro e-mail
            </Button>
          </>
        ) : (
          <>
            <h1>Seu organizador</h1>
            <p className="auth-text">Sem senha: digite seu e-mail e enviaremos um link de acesso. Você só precisa fazer isso uma vez por aparelho.</p>
            <form onSubmit={onSubmit} className="auth-form" noValidate>
              <Field label="E-mail" error={error}>
                {(id, describedBy) => (
                  <TextInput
                    id={id}
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="voce@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    aria-describedby={describedBy}
                    aria-invalid={Boolean(error)}
                  />
                )}
              </Field>
              <Button type="submit" block loading={sending} icon={<Mail size={18} />}>
                Enviar link de acesso
              </Button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
