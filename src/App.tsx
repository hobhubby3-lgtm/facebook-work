import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { AppShell } from './components/layout/AppShell';
import { ToastContainer } from './components/ui/Toast';
import { AuthViews } from './pages/auth/AuthViews';
import { PublicHomePage } from './pages/public/PublicHomePage';
import { MemberDashboard } from './pages/member/MemberDashboard';
import { DailyReportPage } from './pages/member/DailyReportPage';
import { PreviousReportsPage } from './pages/member/PreviousReportsPage';
import { DownloadsPage } from './pages/member/DownloadsPage';
import { PortfolioPage } from './pages/member/PortfolioPage';
import { MyPerformancePage } from './pages/member/MyPerformancePage';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminReportsPage } from './pages/admin/AdminReportsPage';
import { ReportReviewPage } from './pages/admin/ReportReviewPage';
import { TeamMembersPage } from './pages/admin/TeamMembersPage';
import { MemberDetailsPage } from './pages/admin/MemberDetailsPage';
import { TargetsPage } from './pages/admin/TargetsPage';
import { AnalyticsPage } from './pages/admin/AnalyticsPage';
import { LeaderboardPage } from './pages/admin/LeaderboardPage';
import { PortfolioManagementPage } from './pages/admin/PortfolioManagementPage';
import { ExportsPage } from './pages/admin/ExportsPage';
import { FacebookIntegrationPage } from './pages/admin/FacebookIntegrationPage';
import { SettingsPage } from './pages/admin/SettingsPage';
import { AuditLogPage } from './pages/admin/AuditLogPage';
import { ReportDetailsPage } from './pages/shared/ReportDetailsPage';
import { ReportPreviewPage } from './pages/shared/ReportPreviewPage';
import { NotificationsPage } from './pages/shared/NotificationsPage';
import { ProfileSettingsPage } from './pages/shared/ProfileSettingsPage';

function WorkspaceRouter() {
  const { currentUser, route, authLoading } = useApp();

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#2563EB] text-white flex items-center justify-center font-display font-extrabold text-sm">
            IF
          </div>
          <p className="text-sm font-medium text-[#64748B]">Loading workspace...</p>
        </div>
      </div>
    );
  }

  if (!currentUser && route === 'home') return <PublicHomePage />;

  if (!currentUser || route === 'login' || route === 'signup' || route === 'forgot-password' || route === 'set-password') {
    return <AuthViews />;
  }

  let view: React.ReactNode;
  switch (route) {
    case 'member-dashboard':
      view = <MemberDashboard />;
      break;
    case 'daily-report':
      view = <DailyReportPage />;
      break;
    case 'report-preview':
      view = <ReportPreviewPage />;
      break;
    case 'previous-reports':
      view = <PreviousReportsPage />;
      break;
    case 'my-downloads':
      view = <DownloadsPage />;
      break;
    case 'my-portfolio':
      view = <PortfolioPage />;
      break;
    case 'my-performance':
      view = <MyPerformancePage />;
      break;
    case 'member-notifications':
    case 'admin-notifications':
      view = <NotificationsPage />;
      break;
    case 'admin-dashboard':
      view = <AdminDashboard />;
      break;
    case 'admin-reports':
      view = <AdminReportsPage />;
      break;
    case 'report-review':
      view = <ReportReviewPage />;
      break;
    case 'team-members':
      view = <TeamMembersPage />;
      break;
    case 'member-details':
      view = <MemberDetailsPage />;
      break;
    case 'daily-targets':
      view = <TargetsPage />;
      break;
    case 'performance-analytics':
      view = <AnalyticsPage />;
      break;
    case 'leaderboard':
      view = <LeaderboardPage />;
      break;
    case 'portfolio-management':
      view = <PortfolioManagementPage />;
      break;
    case 'exports':
      view = <ExportsPage />;
      break;
    case 'facebook-integration':
      view = <FacebookIntegrationPage />;
      break;
    case 'settings':
      view = <SettingsPage />;
      break;
    case 'audit-log':
      view = <AuditLogPage />;
      break;
    case 'report-details':
      view = <ReportDetailsPage />;
      break;
    case 'profile-settings':
      view = <ProfileSettingsPage />;
      break;
    default:
      view = currentUser.role === 'admin' ? <AdminDashboard /> : <MemberDashboard />;
  }

  return <AppShell>{view}</AppShell>;
}

export default function App() {
  return (
    <AppProvider>
      <WorkspaceRouter />
      <ToastContainer />
    </AppProvider>
  );
}
