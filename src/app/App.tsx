import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '../components/ui';
import { isSupabaseConfigured } from '../lib/supabase';
import { AuthProvider } from '../features/auth/AuthProvider';
import { LoginPage } from '../features/auth/LoginPage';
import { HomePage } from '../features/folders/HomePage';
import { FolderPage } from '../features/tasks/FolderPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { ProtectedLayout } from './ProtectedLayout';
import { SetupScreen } from './SetupScreen';
import { queryClient } from './queryClient';

export function App() {
  if (!isSupabaseConfigured) return <SetupScreen />;

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/entrar" element={<LoginPage />} />
            <Route element={<ProtectedLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/pastas/:folderId" element={<FolderPage />} />
              <Route path="/configuracoes" element={<SettingsPage />} />
              {/* Futuras áreas (metas, relatórios, planejamento) entram aqui */}
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  );
}
