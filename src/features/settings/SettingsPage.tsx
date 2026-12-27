import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, Download, LogOut } from 'lucide-react';
import { Button, Field, TextInput } from '../../components/ui';
import { getErrorMessage } from '../../lib/errors';
import { toast } from '../../lib/toast';
import { useAuth, useCurrentUser } from '../auth/AuthProvider';
import { useProfile, useUpdateDisplayName } from '../auth/useProfile';
import { exportBackup } from '../backup/exportBackup';
import '../tasks/tasks.css';
import './settings.css';

const MAX_NAME = 60;

export function SettingsPage() {
  const user = useCurrentUser();
  const { signOut } = useAuth();
  const profile = useProfile();
  const updateName = useUpdateDisplayName();
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (profile.data) setName(profile.data.display_name);
  }, [profile.data]);

  function onSaveName(e: FormEvent) {
    e.preventDefault();
    const value = name.trim();
    if (!value) return setNameError('Digite seu nome.');
    if (value.length > MAX_NAME) return setNameError(`Use no máximo ${MAX_NAME} caracteres.`);
    updateName.mutate(value, { onSuccess: () => toast('Nome salvo', 'success') });
  }

  async function onExport() {
    setExporting(true);
    try {
      await exportBackup(user.id);
      toast('Backup baixado', 'success');
    } catch (err) {
      toast(getErrorMessage(err), 'error');
    } finally {
      setExporting(false);
    }
  }

  async function onSignOut() {
    setSigningOut(true);
    try {
      await signOut();
    } catch (err) {
      toast(getErrorMessage(err), 'error');
      setSigningOut(false);
    }
  }

  const unchanged = name.trim() === (profile.data?.display_name ?? '');

  return (
    <main className="page settings-page">
      <nav className="folder-nav">
        <Link to="/" className="back-link">
          <ChevronLeft size={20} /> Pastas
        </Link>
      </nav>
      <h1 className="settings-title">Configurações</h1>

      <section className="settings-card animate-in">
        <h2>Perfil</h2>
        <form onSubmit={onSaveName} className="settings-form" noValidate>
          <Field label="Como quer ser chamado(a)" error={nameError}>
            {(id, describedBy) => (
              <TextInput
                id={id}
                value={name}
                maxLength={MAX_NAME}
                placeholder="Seu nome"
                disabled={profile.isPending}
                aria-describedby={describedBy}
                onChange={(e) => {
                  setName(e.target.value);
                  setNameError(null);
                }}
              />
            )}
          </Field>
          <Button type="submit" loading={updateName.isPending} disabled={unchanged || profile.isPending}>
            Salvar
          </Button>
        </form>
        <p className="settings-muted">Conectado como {user.email}</p>
      </section>

      <section className="settings-card animate-in" style={{ ['--i' as string]: 1 }}>
        <h2>Backup</h2>
        <p className="settings-muted">Baixe todas as suas pastas, tarefas e checklists em um arquivo JSON.</p>
        <Button variant="secondary" icon={<Download size={18} />} loading={exporting} onClick={onExport}>
          Exportar dados
        </Button>
      </section>

      <section className="settings-card animate-in" style={{ ['--i' as string]: 2 }}>
        <h2>Sessão</h2>
        <p className="settings-muted">Ao sair, você precisará de um novo link por e-mail para entrar neste aparelho.</p>
        <Button variant="ghost" icon={<LogOut size={18} />} loading={signingOut} onClick={onSignOut}>
          Sair da conta
        </Button>
      </section>
    </main>
  );
}
