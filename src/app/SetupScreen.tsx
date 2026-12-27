import { Settings2 } from 'lucide-react';
import '../features/auth/auth.css';

/** Exibida enquanto as variáveis do Supabase não foram configuradas */
export function SetupScreen() {
  return (
    <main className="auth-page">
      <div className="auth-card animate-in" style={{ textAlign: 'left' }}>
        <div className="auth-logo">
          <Settings2 size={28} />
        </div>
        <h1 style={{ textAlign: 'center' }}>Falta conectar o banco</h1>
        <p className="auth-text">
          Crie o arquivo <code>.env.local</code> na raiz do projeto (copie de <code>.env.example</code>) com a URL e a
          anon key do seu projeto Supabase e reinicie o <code>npm run dev</code>.
        </p>
        <p className="auth-text">O passo a passo completo está no README.md.</p>
      </div>
    </main>
  );
}
