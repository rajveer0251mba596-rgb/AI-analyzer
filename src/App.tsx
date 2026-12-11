import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthPages } from './pages/AuthPages';
import type { AuthMode } from './pages/AuthPages';
import { DashboardLayout } from './pages/DashboardLayout';
import { LandingPage } from './pages/LandingPage';

type AppRoute = 'landing' | 'login' | 'register' | 'forgot' | 'dashboard';

function AppRouter() {
  const { user, authReady } = useAuth();
  const [route, setRoute] = useState<AppRoute>('landing');

  // Protected route guard: redirect unauthenticated users attempting to view dashboard to login
  useEffect(() => {
    if (!authReady) return;
    if (!user && route === 'dashboard') {
      setRoute('login');
    }
  }, [authReady, user, route]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3 text-slate-600">
        <Loader2 className="w-7 h-7 text-blue-900 animate-spin" />
        <p className="text-xs font-medium">Initializing DataMind AI workspace...</p>
      </div>
    );
  }

  if (route === 'dashboard') {
    if (!user) {
      return (
        <AuthPages
          mode="login"
          onChangeMode={(m: AuthMode) => setRoute(m)}
          onBackHome={() => setRoute('landing')}
          onAuthSuccess={() => setRoute('dashboard')}
        />
      );
    }
    return (
      <DashboardLayout
        onBackToLanding={() => setRoute('landing')}
        onLoggedOut={() => setRoute('login')}
      />
    );
  }

  if (route === 'login' || route === 'register' || route === 'forgot') {
    if (user) {
      return (
        <DashboardLayout
          onBackToLanding={() => setRoute('landing')}
          onLoggedOut={() => setRoute('login')}
        />
      );
    }
    return (
      <AuthPages
        mode={route}
        onChangeMode={(m: AuthMode) => setRoute(m)}
        onBackHome={() => setRoute('landing')}
        onAuthSuccess={() => setRoute('dashboard')}
      />
    );
  }

  return (
    <LandingPage
      isAuthenticated={Boolean(user)}
      onNavigate={(target) => {
        if (target === 'dashboard' && !user) {
          setRoute('login');
        } else {
          setRoute(target);
        }
      }}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppRouter />
      </AuthProvider>
    </ErrorBoundary>
  );
}
