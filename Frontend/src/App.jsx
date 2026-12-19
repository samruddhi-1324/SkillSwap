<<<<<<< HEAD
import { useEffect, useState } from 'react';
=======
>>>>>>> origin/master
import { AppProvider, useApp } from './context/AppContext';
import { Topbar } from './components/layout/Topbar';
import { ToastContainer } from './components/common/Toast';
import { AuthFlow } from './pages/auth/AuthFlow';
import { DiscoveryPage } from './pages/discovery/DiscoveryPage';
import { LearningPage } from './pages/learning/LearningPage';
import { SessionsPage } from './pages/sessions/SessionsPage';
import { SkillsPage } from './pages/skills/SkillsPage';
import { ProgressPage } from './pages/progress/ProgressPage';
import { ProfilePage } from './pages/profile/ProfilePage';
import { AdminPage } from './pages/admin/AdminPage';
<<<<<<< HEAD
import { AdminLogin } from './pages/admin/AdminLogin';

function isAdminPath() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  return path === '/admin' || path.startsWith('/admin/');
}

function SkillSwapShell() {
  const { isAuthenticated, activePage, currentUser, toasts, dismissToast } = useApp();
  const [adminRoute, setAdminRoute] = useState(isAdminPath);

  useEffect(() => {
    const onPopState = () => setAdminRoute(isAdminPath());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  if (adminRoute) {
    if (!isAuthenticated || currentUser.role !== 'admin') {
      return (
        <>
          <AdminLogin />
          <ToastContainer toasts={toasts} onDismiss={dismissToast} />
        </>
      );
    }

    return (
      <div className="admin-shell">
        <Topbar />
        <AdminPage />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>
    );
  }
=======

function SkillSwapShell() {
  const { isAuthenticated, activePage, currentUser, toasts, dismissToast } = useApp();
>>>>>>> origin/master

  if (!isAuthenticated) {
    return (
      <>
        <AuthFlow />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

<<<<<<< HEAD
=======
  if (activePage === 'admin' && currentUser.role === 'admin') {
    return (
      <div className="admin-shell">
        <Topbar />
        <AdminPage />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>
    );
  }

>>>>>>> origin/master
  const renderPage = () => {
    switch (activePage) {
      case 'discovery':
        return <DiscoveryPage />;
      case 'learning':
        return <LearningPage />;
      case 'sessions':
        return <SessionsPage />;
      case 'skills':
        return <SkillsPage />;
      case 'progress':
        return <ProgressPage />;
      case 'profile':
        return <ProfilePage />;
      default:
        return <DiscoveryPage />;
    }
  };

  return (
    <div className="member-shell">
      <Topbar />
      <main className="page-container">{renderPage()}</main>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <SkillSwapShell />
    </AppProvider>
  );
}
