import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AuthView } from './components/AuthView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './components/LandingPage';
import { DashboardShell } from './components/dashboard/DashboardShell';
import { AuthProvider, useAuth } from './context/AuthContext';

function AppRoutes() {
  const { user, authReady } = useAuth();
  const [authMode, setAuthMode] = useState<'landing' | 'login' | 'register'>('landing');

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0B1221] text-slate-200 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-7 h-7 text-blue-500 animate-spin" />
        <p className="text-xs text-slate-400">Initializing Businesslytics workspace...</p>
      </div>
    );
  }

  // Protected route gate: authenticated users always land on the dashboard workspace
  if (user) {
    return <DashboardShell />;
  }

  if (authMode === 'login' || authMode === 'register') {
    return <AuthView initialMode={authMode} onBack={() => setAuthMode('landing')} />;
  }

  return <LandingPage onOpenAuth={(mode) => setAuthMode(mode)} />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </ErrorBoundary>
  );
}
