// SPDX-License-Identifier: AGPL-3.0-only

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider, App as AntApp, Spin } from 'antd';
import ruRU from 'antd/locale/ru_RU';
import kkKZ from 'antd/locale/kk_KZ';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import keycloak from './auth/keycloak';
import { useLangStore } from './stores/langStore';

// Create QueryClient instance
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});

// Pages
import ProfilePage from './pages/ProfilePage';
import UserProfilePage from './pages/UserProfilePage';
import ProjectsPage from './pages/ProjectsPage';
import ProjectDetailsPage from './pages/ProjectDetailsPage';
import ProjectMembersPage from './pages/ProjectMembersPage';
import CompaniesPage from './pages/CompaniesPage';
import CompanyDetailsPage from './pages/CompanyDetailsPage';
import CompanyMembersPage from './pages/CompanyMembersPage';
import AccessDeniedPage from './pages/AccessDeniedPage';
import SprintListPage from './pages/SprintListPage';
import SprintDetailsPage from './pages/SprintDetailsPage';
import StatisticsDashboard from './pages/StatisticsDashboard';
import OnboardingPage from './pages/OnboardingPage';

// Components
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import { ErrorBoundary } from './components/ErrorBoundary';

// Loading component
function LoadingPage() {
  const { t } = useTranslation();
  const [isProcessing, setIsProcessing] = useState(true);

  useEffect(() => {
    console.log('LoadingPage: Current URL:', window.location.href);
    console.log('LoadingPage: keycloak.authenticated:', keycloak.authenticated);

    // Check if we're handling callback from Keycloak (URL has code/state params)
    const urlParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.substring(1));
    const hasAuthParams = urlParams.has('code') || urlParams.has('state') ||
                          hashParams.has('code') || hashParams.has('state');

    console.log('LoadingPage: hasAuthParams:', hasAuthParams);

    if (hasAuthParams) {
      // We're processing callback - wait for initAuth to complete
      console.log('LoadingPage: Processing Keycloak callback...');
      // Give initAuth time to process the callback
      setTimeout(() => {
        console.log('LoadingPage: After timeout, keycloak.authenticated:', keycloak.authenticated);
        if (keycloak.authenticated) {
          console.log('LoadingPage: Redirecting to /projects');
          window.location.href = '/projects';
        } else {
          console.log('LoadingPage: Still not authenticated after callback');
          setIsProcessing(false);
        }
      }, 1000);
    } else if (keycloak.authenticated) {
      // Already authenticated, redirect immediately
      console.log('LoadingPage: Already authenticated, redirecting to /projects');
      window.location.href = '/projects';
    } else {
      // Not authenticated and no callback - redirect to login
      console.log('LoadingPage: Not authenticated, redirecting to Keycloak login...');
      keycloak.login();
    }
  }, []);

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', flexDirection: 'column', gap: '20px' }}>
      <Spin size="large" />
      <div>{isProcessing ? t('loading.processingLogin') : t('loading.redirectingLogin')}</div>
    </div>
  );
}

function App() {
  const lang = useLangStore((s) => s.lang);
  const antdLocale = lang === 'kk' ? kkKZ : ruRU;
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ConfigProvider
          locale={antdLocale}
          theme={{
            token: {
              colorPrimary: '#667eea',
            },
          }}
        >
          <AntApp>
            <BrowserRouter>
              <Routes>
              {/* Public Routes */}
              <Route path="/access-denied" element={<AccessDeniedPage />} />

              {/* Onboarding — optional company creation flow */}
              <Route
                path="/onboarding"
                element={
                  <ProtectedRoute>
                    <OnboardingPage />
                  </ProtectedRoute>
                }
              />

              {/* Protected Routes */}
              <Route
                element={
                  <ProtectedRoute>
                    <Layout />
                  </ProtectedRoute>
                }
              >
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/users/:userId/profile" element={<UserProfilePage />} />
                <Route path="/companies" element={<CompaniesPage />} />
                <Route path="/companies/:companyId" element={<CompanyDetailsPage />} />
                <Route path="/companies/:companyId/members" element={<CompanyMembersPage />} />
                <Route path="/projects" element={<ProjectsPage />} />
                <Route path="/projects/:projectCode" element={<ProjectDetailsPage />} />
                <Route path="/projects/:projectCode/members" element={<ProjectMembersPage />} />
                <Route path="/projects/:projectId/sprints" element={<SprintListPage />} />
                <Route path="/projects/:projectId/statistics" element={<StatisticsDashboard />} />
                <Route path="/sprints/:sprintId" element={<SprintDetailsPage />} />
              </Route>

              {/* Root route - handle auth and redirect */}
              <Route path="/" element={<LoadingPage />} />

              {/* Catch-all route - redirect any unknown route to root */}
              <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
          </AntApp>
        </ConfigProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
