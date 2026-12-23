import { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { AgentsProvider } from './components/agents-provider';
import { AppLayout } from './components/app-layout';
import { ErrorNotice } from './components/error-notice';
import { usePolled } from './hooks/use-polled';
import { ActivityPage } from './pages/activity-page';
import { AgentsPage } from './pages/agents-page';
import { FilesPage } from './pages/files-page';
import { InboxPage } from './pages/inbox-page';
import { SignInPage } from './pages/sign-in-page';
import { SIGNED_OUT_EVENT } from './services/http.client';
import { fetchSession } from './services/session.service';

export function App() {
  const { data: session, error, reload } = usePolled(fetchSession);

  useEffect(() => {
    const check = () => void reload();
    window.addEventListener(SIGNED_OUT_EVENT, check);
    return () => window.removeEventListener(SIGNED_OUT_EVENT, check);
  }, [reload]);

  if (!session) {
    return error ? (
      <main className="page">
        <ErrorNotice message={error} onRetry={() => void reload()} />
      </main>
    ) : null;
  }
  if (!session.login) return <SignInPage canSignIn={session.canSignIn} />;

  return (
    <Routes>
      <Route
        element={
          <AgentsProvider>
            <AppLayout login={session.login} onSignedOut={() => void reload()} />
          </AgentsProvider>
        }
      >
        <Route index element={<InboxPage />} />
        <Route path="threads/:threadId" element={<InboxPage />} />
        <Route path="agents" element={<AgentsPage />} />
        <Route path="files" element={<FilesPage />} />
        <Route path="activity" element={<ActivityPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
