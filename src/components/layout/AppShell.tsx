import React, { useState } from 'react';
import {
  BarChart3,
  Bell,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Download,
  FileBarChart2,
  FilePlus2,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Share2,
  ShieldCheck,
  Target,
  Trophy,
  UserCircle,
  Users,
  X,
  ClipboardList,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { AppRoute } from '../../types';
import { isSafeHttpUrl } from '../../utils/validation';
import { Avatar } from '../ui/Card';

interface NavItem {
  id: AppRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

const ROUTE_TITLES: Record<AppRoute, string> = {
  home: 'Home',
  login: 'Sign In',
  signup: 'Create Team Account',
  'forgot-password': 'Forgot Password',
  'set-password': 'Set Password',
  'member-dashboard': 'Dashboard',
  'daily-report': 'Daily Work Report',
  'report-preview': 'Report Preview & PNG',
  'previous-reports': 'Previous Reports',
  'my-downloads': 'My Downloads',
  'my-portfolio': 'My Portfolio',
  'my-performance': 'My Performance',
  'member-notifications': 'Notifications',
  'admin-dashboard': 'Admin Overview',
  'admin-reports': 'Reports',
  'report-review': 'Report Review',
  'team-members': 'Team',
  'member-details': 'Member Details',
  'daily-targets': 'Targets & Weights',
  'performance-analytics': 'Analytics & Leaderboard',
  leaderboard: 'Leaderboard',
  'portfolio-management': 'Portfolios',
  exports: 'Exports',
  'facebook-integration': 'Facebook Pages',
  'admin-notifications': 'Notifications & Announcements',
  settings: 'Settings',
  'audit-log': 'Audit Log',
  'report-details': 'Report Details',
  'profile-settings': 'Profile Settings',
};

export function AppShell({
  children,
  headerAction,
}: {
  children: React.ReactNode;
  headerAction?: React.ReactNode;
}) {
  const {
    currentUser,
    data,
    route,
    navigate,
    logout,
    sidebarCollapsed,
    setSidebarCollapsed,
    unreadNotificationCount,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!currentUser) return <>{children}</>;

  const isAdmin = currentUser.role === 'admin';
  const orgName = data.settings.organizationName || 'INSPIRE FACEBOOK';
  const orgLogo = isSafeHttpUrl(data.settings.logoUrl) ? data.settings.logoUrl : '';
  const orgInitials = orgName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('') || 'IF';

  const memberNav: NavItem[] = [
    { id: 'member-dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'daily-report', label: 'Daily Report', icon: FilePlus2 },
    { id: 'previous-reports', label: 'Previous Reports', icon: ClipboardList },
    { id: 'my-downloads', label: 'My Downloads', icon: Download },
    { id: 'my-performance', label: 'My Performance', icon: BarChart3 },
    { id: 'my-portfolio', label: 'My Portfolio', icon: Briefcase },
    { id: 'member-notifications', label: 'Notifications', icon: Bell, badge: unreadNotificationCount },
    { id: 'profile-settings', label: 'Profile Settings', icon: UserCircle },
  ];

  const adminNav: NavItem[] = [
    { id: 'admin-dashboard', label: 'Overview', icon: LayoutDashboard },
    { id: 'team-members', label: 'Team', icon: Users },
    { id: 'admin-reports', label: 'Reports', icon: ClipboardList },
    { id: 'daily-targets', label: 'Targets & Weights', icon: Target },
    { id: 'portfolio-management', label: 'Portfolios', icon: FolderKanban },
    { id: 'performance-analytics', label: 'Analytics & Rank', icon: BarChart3 },
    { id: 'admin-notifications', label: 'Announcements', icon: Bell, badge: unreadNotificationCount },
    { id: 'settings', label: 'Settings', icon: Settings },
    { id: 'audit-log', label: 'Audit Log', icon: ShieldCheck },
    { id: 'exports', label: 'Exports', icon: FileBarChart2 },
    { id: 'facebook-integration', label: 'Facebook Pages', icon: Share2 },
  ];

  const navItems = isAdmin ? adminNav : memberNav;

  const mobileTabs: NavItem[] = isAdmin
    ? [
        { id: 'admin-dashboard', label: 'Home', icon: LayoutDashboard },
        { id: 'admin-reports', label: 'Reports', icon: ClipboardList },
        { id: 'team-members', label: 'Team', icon: Users },
        { id: 'leaderboard', label: 'Rank', icon: Trophy },
        { id: 'admin-notifications', label: 'Alerts', icon: Bell, badge: unreadNotificationCount },
      ]
    : [
        { id: 'member-dashboard', label: 'Home', icon: LayoutDashboard },
        { id: 'daily-report', label: 'Report', icon: FilePlus2 },
        { id: 'previous-reports', label: 'History', icon: ClipboardList },
        { id: 'my-portfolio', label: 'Portfolio', icon: Briefcase },
        { id: 'member-notifications', label: 'Alerts', icon: Bell, badge: unreadNotificationCount },
      ];

  const handleNav = (id: AppRoute) => {
    navigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#1E293B]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-white border-r border-[#E2E8F0] transition-[width] duration-150 sticky top-0 h-screen ${
          sidebarCollapsed ? 'w-[72px]' : 'w-[252px]'
        }`}
        aria-label="Primary navigation"
      >
        {/* Brand Anchor */}
        <div className="h-16 px-4 border-b border-[#E2E8F0] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => handleNav(isAdmin ? 'admin-dashboard' : 'member-dashboard')}
            className="flex items-center gap-2.5 min-w-0 cursor-pointer text-left"
          >
            {orgLogo ? (
              <img
                src={orgLogo}
                alt={orgName}
                className="w-8 h-8 rounded-lg object-cover border border-[#E2E8F0] shrink-0"
              />
            ) : (
              <div className="w-8 h-8 rounded-lg bg-[#172554] text-white flex items-center justify-center font-display font-extrabold text-xs tracking-tight shrink-0">
                {orgInitials}
              </div>
            )}
            {!sidebarCollapsed ? (
              <span className="font-display text-sm font-extrabold tracking-tight text-[#172554] whitespace-nowrap truncate">
                {orgName}
              </span>
            ) : null}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 flex flex-col gap-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              route === item.id ||
              (item.id === 'admin-reports' && (route === 'report-review' || route === 'report-details')) ||
              (item.id === 'previous-reports' && (route === 'report-details' || route === 'report-preview')) ||
              (item.id === 'team-members' && route === 'member-details') ||
              (item.id === 'performance-analytics' && route === 'leaderboard');

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                title={sidebarCollapsed ? item.label : undefined}
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                className={`group flex items-center gap-3 rounded-lg px-3 min-h-[40px] text-sm font-medium transition-colors duration-120 cursor-pointer ${
                  active
                    ? 'bg-[#EFF6FF] text-[#1D4ED8] font-semibold'
                    : 'text-[#475569] hover:bg-slate-50 hover:text-[#172554]'
                } ${sidebarCollapsed ? 'justify-center px-0' : ''}`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                {!sidebarCollapsed ? (
                  <span className="flex-1 text-left whitespace-nowrap truncate">{item.label}</span>
                ) : null}
                {!sidebarCollapsed && item.badge && item.badge > 0 ? (
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-[#2563EB]">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        {/* Footer Controls */}
        <div className="p-3 border-t border-[#E2E8F0] flex flex-col gap-1">
          <button
            type="button"
            onClick={() => handleNav('profile-settings')}
            className={`flex items-center gap-2.5 rounded-lg p-2 hover:bg-slate-50 transition-colors cursor-pointer ${
              sidebarCollapsed ? 'justify-center' : ''
            }`}
            aria-label="Open profile settings"
          >
            <Avatar name={currentUser.fullName} photo={currentUser.profilePhoto} size="sm" />
            {!sidebarCollapsed ? (
              <div className="min-w-0 text-left flex-1">
                <p className="text-xs font-semibold text-[#1E293B] truncate">{currentUser.fullName}</p>
                <p className="text-[11px] text-[#64748B] truncate">
                  {isAdmin ? 'Admin' : 'Member'}
                </p>
              </div>
            ) : null}
          </button>

          <div className={`flex items-center gap-1 ${sidebarCollapsed ? 'flex-col' : 'justify-between'}`}>
            <button
              type="button"
              onClick={logout}
              aria-label="Sign out"
              className="flex items-center justify-center gap-2 px-2.5 min-h-[36px] rounded-lg text-xs font-medium text-[#64748B] hover:text-[#DC2626] hover:bg-red-50 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              {!sidebarCollapsed ? <span className="whitespace-nowrap">Sign Out</span> : null}
            </button>
            <button
              type="button"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="flex items-center justify-center w-9 h-9 rounded-lg text-[#64748B] hover:text-[#1E293B] hover:bg-slate-100 transition-colors cursor-pointer"
            >
              {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full shadow-xl flex flex-col">
            <div className="h-16 px-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                {orgLogo ? (
                  <img src={orgLogo} alt={orgName} className="w-7 h-7 rounded-md object-cover border border-[#E2E8F0] shrink-0" />
                ) : null}
                <span className="font-display text-sm font-extrabold text-[#172554] truncate">
                  {orgName}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-[#64748B] hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-3 flex flex-col gap-0.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = route === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`flex items-center gap-3 rounded-lg px-3 min-h-[44px] text-sm font-medium cursor-pointer ${
                      active
                        ? 'bg-[#EFF6FF] text-[#1D4ED8] font-semibold'
                        : 'text-[#475569] hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-[18px] h-[18px] shrink-0" />
                    <span className="flex-1 text-left">{item.label}</span>
                    {item.badge && item.badge > 0 ? (
                      <span className="font-mono text-xs font-semibold text-[#2563EB]">{item.badge}</span>
                    ) : null}
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  logout();
                }}
                className="w-full flex items-center justify-center gap-2 min-h-[44px] rounded-lg border border-[#E2E8F0] text-sm font-semibold text-[#DC2626] hover:bg-red-50 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar (Clean, single row) */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-[#E2E8F0] px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#475569] hover:bg-slate-100 min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display text-lg font-bold tracking-tight text-[#172554] truncate">
              {ROUTE_TITLES[route]}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {headerAction}
            {!headerAction ? (
              <button
                type="button"
                onClick={() => navigate(isAdmin ? 'admin-reports' : 'daily-report')}
                className="hidden sm:inline-flex items-center justify-center px-4 min-h-[38px] rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                {isAdmin ? 'Review Reports' : 'Daily Report'}
              </button>
            ) : null}
          </div>
        </header>

        {/* Scrollable Workspace */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 lg:px-8 py-6 pb-24 lg:pb-10">
          {children}
        </main>

        {/* Mobile Bottom Navigation (<= 15% viewport height, >=44px touch targets) */}
        <nav
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#E2E8F0] grid grid-cols-5 h-16 px-1"
          aria-label="Mobile bottom navigation"
        >
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const active = route === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleNav(tab.id)}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[11px] font-medium cursor-pointer relative ${
                  active ? 'text-[#2563EB] font-semibold' : 'text-[#64748B]'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <div className="relative flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                  {tab.badge && tab.badge > 0 ? (
                    <span className="absolute -top-1 -right-2.5 font-mono text-[10px] font-bold text-[#2563EB] bg-white px-0.5 rounded-full leading-none">
                      {tab.badge}
                    </span>
                  ) : null}
                </div>
                <span className="whitespace-nowrap">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
