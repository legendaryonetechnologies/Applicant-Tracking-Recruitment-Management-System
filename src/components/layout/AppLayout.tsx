import React, { useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  Bell,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { BRAND } from '@/config/brand';
import { NAV_GROUPS, ALL_NAV_ITEMS } from '@/config/navigation';
import { ROLES, ROLE_LIST } from '@/config/roles';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { BrandLogo } from '@/components/branding/BrandLogo';
import { DeveloperCredit } from '@/components/branding/DeveloperCredit';
import { GlobalSearch } from './GlobalSearch';
import { cn } from '@/utils/cn';
import { todayISO } from '@/utils/format';

export const AppLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    theme,
    setTheme,
    sidebarCollapsed,
    toggleSidebar,
    mobileMenuOpen,
    setMobileMenuOpen,
    activeRole,
    setActiveRole,
    workspaceMode,
    setWorkspaceMode,
    anonymousReviewMode,
    setAnonymousReviewMode,
    setGlobalSearchOpen,
  } = useAppStore();

  const roleDef = ROLES[activeRole];

  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(NAV_GROUPS.map((g) => [g.id, true]))
  );

  // Apply theme class to document root
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const dark =
        theme === 'dark' ||
        (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      root.classList.toggle('dark', dark);
    };
    apply();
    if (theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }
  }, [theme]);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, setMobileMenuOpen]);

  // Live sidebar badge counters from Dexie
  const badges = useLiveQuery(async () => {
    const today = todayISO();
    const [leads, reqs, feedbacks, approvals, invoices, tasks, notifs] = await Promise.all([
      db.leads.where('status').equals('New').count(),
      db.requisitions.filter((r) => r.status === 'Submitted' || r.status === 'Under Review').count(),
      db.feedbacks.where('reviewState').equals('Draft').count(),
      db.offerApprovals.filter((o) => o.status === 'Review Pending' || o.status === 'Submitted').count(),
      db.invoices.where('status').equals('Overdue').count(),
      db.tasks.filter((t) => t.status !== 'Completed' && t.status !== 'Cancelled' && t.dueDate < today).count(),
      db.notifications.filter((n) => !n.read && !n.dismissed).count(),
    ]);
    return {
      leads,
      requisitionsPending: reqs,
      feedbackPending: feedbacks,
      offerApprovalsPending: approvals,
      overdueInvoices: invoices,
      overdueTasks: tasks,
      unreadNotifications: notifs,
    };
  }, []);

  const visibleGroups = useMemo(
    () => NAV_GROUPS.filter((g) => roleDef.allowedGroups.includes(g.id)),
    [roleDef]
  );

  const activeNavItem = useMemo(() => {
    return ALL_NAV_ITEMS.find(
      (i) => location.pathname === i.path || location.pathname.startsWith(i.path + '/')
    );
  }, [location.pathname]);

  const toggleGroup = (id: string) =>
    setExpandedGroups((prev) => ({ ...prev, [id]: !prev[id] }));

  const renderSidebarContent = (isMobile = false) => {
    const collapsed = !isMobile && sidebarCollapsed;
    return (
      <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground select-none">
        {/* Brand Header */}
        <div
          className={cn(
            'flex items-center border-b border-sidebar-border h-16 px-3.5 shrink-0',
            collapsed ? 'justify-center' : 'justify-between'
          )}
        >
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2.5 min-w-0 text-left"
            title={BRAND.shortName}
          >
            <BrandLogo size={collapsed ? 'sm' : 'md'} showText={!collapsed} inverted />
          </button>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded p-1.5 text-sidebar-muted hover:bg-sidebar-hover hover:text-white"
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Workspace Mode Selector */}
        {!collapsed && (
          <div className="px-3 pt-3 pb-2 border-b border-sidebar-border/60 shrink-0">
            <div className="grid grid-cols-2 gap-1 rounded-input bg-black/20 p-0.5 text-[11px] font-medium">
              <button
                type="button"
                onClick={() => setWorkspaceMode('agency')}
                className={cn(
                  'rounded py-1.5 transition-colors',
                  workspaceMode === 'agency'
                    ? 'bg-sidebar-active text-sidebar-active-fg shadow-sm'
                    : 'text-sidebar-muted hover:text-white'
                )}
              >
                Agency Mode
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceMode('corporate')}
                className={cn(
                  'rounded py-1.5 transition-colors',
                  workspaceMode === 'corporate'
                    ? 'bg-sidebar-active text-sidebar-active-fg shadow-sm'
                    : 'text-sidebar-muted hover:text-white'
                )}
              >
                Corporate HR
              </button>
            </div>
          </div>
        )}

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto py-2.5 px-2 space-y-2" aria-label="Primary navigation">
          {visibleGroups.map((group) => {
            const isExpanded = expandedGroups[group.id] ?? true;
            return (
              <div key={group.id}>
                {!collapsed && (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    className="flex w-full items-center justify-between px-2.5 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-sidebar-muted hover:text-white transition-colors"
                  >
                    <span className="truncate">{group.label}</span>
                    {isExpanded ? (
                      <ChevronDown className="h-3 w-3 opacity-70" />
                    ) : (
                      <ChevronRight className="h-3 w-3 opacity-70" />
                    )}
                  </button>
                )}
                {(collapsed || isExpanded) && (
                  <div className="space-y-0.5 mt-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const count = item.badgeKey && badges ? badges[item.badgeKey] : 0;
                      return (
                        <NavLink
                          key={item.id}
                          to={item.path}
                          title={collapsed ? item.label : undefined}
                          className={({ isActive }) =>
                            cn(
                              'group flex items-center gap-2.5 rounded-input text-[13px] font-medium transition-colors',
                              collapsed ? 'justify-center p-2.5' : 'px-2.5 py-1.5',
                              isActive
                                ? 'bg-sidebar-active text-sidebar-active-fg font-semibold'
                                : 'text-sidebar-foreground/90 hover:bg-sidebar-hover hover:text-white'
                            )
                          }
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                          {!collapsed && (
                            <>
                              <span className="truncate flex-1">{item.label}</span>
                              {count > 0 && (
                                <span className="ml-auto inline-flex min-w-[20px] items-center justify-center rounded-full bg-accent/90 px-1.5 py-0.5 text-[10px] font-semibold text-[#302238] tabular-nums">
                                  {count > 99 ? '99+' : count}
                                </span>
                              )}
                            </>
                          )}
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="border-t border-sidebar-border px-3 py-2.5 shrink-0 space-y-2">
          {!isMobile && (
            <button
              type="button"
              onClick={toggleSidebar}
              className={cn(
                'flex w-full items-center gap-2 rounded-input px-2.5 py-1.5 text-xs text-sidebar-muted hover:bg-sidebar-hover hover:text-white transition-colors',
                collapsed && 'justify-center'
              )}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <>
                  <PanelLeftClose className="h-4 w-4" />
                  <span>Collapse Sidebar</span>
                </>
              )}
            </button>
          )}
          {!collapsed && (
            <div className="px-2 pt-0.5">
              <DeveloperCredit className="text-[11px] text-sidebar-muted" />
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 border-r border-sidebar-border transition-[width] duration-200 no-print',
          sidebarCollapsed ? 'w-[72px]' : 'w-[262px]'
        )}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 h-full w-[276px] max-w-[85vw] shadow-elevated">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Header */}
        <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-surface px-3 sm:px-5 no-print">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-input border border-border text-foreground hover:bg-surface-secondary lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="lg:hidden">
              <BrandLogo size="sm" />
            </div>
            <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground min-w-0">
              <span className="font-medium text-foreground truncate">{BRAND.shortName}</span>
              <span>/</span>
              <span className="truncate">{activeNavItem?.label ?? 'Workspace'}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Global Search Trigger */}
            <button
              type="button"
              onClick={() => setGlobalSearchOpen(true)}
              className="inline-flex h-9 items-center gap-2 rounded-input border border-input bg-background px-2.5 sm:px-3 text-xs text-muted-foreground hover:border-primary/50 hover:text-foreground transition-colors"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Search workspace…</span>
              <kbd className="hidden md:inline-flex items-center rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                Ctrl+K
              </kbd>
            </button>

            {/* Quick Create */}
            <DropdownMenu.Root>
              <DropdownMenu.Trigger className="inline-flex h-9 items-center gap-1.5 rounded-input bg-primary px-2.5 sm:px-3 text-xs font-medium text-primary-foreground hover:bg-primary-hover transition-colors">
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Quick Add</span>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  className="z-50 min-w-[200px] rounded-input border border-border bg-surface p-1 shadow-elevated text-xs"
                >
                  {[
                    { label: 'Add Candidate', route: '/candidates?new=1' },
                    { label: 'Create Job Opening', route: '/job-openings?new=1' },
                    { label: 'Add Client Company', route: '/clients?new=1' },
                    { label: 'New Recruitment Lead', route: '/recruitment-leads?new=1' },
                    { label: 'Schedule Interview', route: '/interview-calendar?new=1' },
                    { label: 'Create Recruiter Task', route: '/tasks?new=1' },
                  ].map((act) => (
                    <DropdownMenu.Item
                      key={act.route}
                      onSelect={() => navigate(act.route)}
                      className="cursor-pointer rounded px-2.5 py-2 text-foreground hover:bg-surface-secondary outline-none"
                    >
                      {act.label}
                    </DropdownMenu.Item>
                  ))}
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>

            {/* Anonymous Review Toggle */}
            <button
              type="button"
              onClick={() => setAnonymousReviewMode(!anonymousReviewMode)}
              title={
                anonymousReviewMode
                  ? 'Anonymous review ON — candidate names hidden'
                  : 'Enable anonymous review mode'
              }
              className={cn(
                'inline-flex h-9 items-center gap-1.5 rounded-input border px-2.5 text-xs font-medium transition-colors',
                anonymousReviewMode
                  ? 'border-violet-300 bg-violet-50 text-violet-800 dark:border-violet-700 dark:bg-violet-950/50 dark:text-violet-200'
                  : 'border-border bg-surface text-muted-foreground hover:text-foreground'
              )}
            >
              {anonymousReviewMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              <span className="hidden xl:inline">
                {anonymousReviewMode ? 'Anon Review' : 'Anonymous'}
              </span>
            </button>

            {/* Role Selector */}
            <DropdownMenu.Root>
              <DropdownMenu.Trigger className="hidden md:inline-flex h-9 items-center gap-1.5 rounded-input border border-border bg-surface px-2.5 text-xs font-medium text-foreground hover:bg-surface-secondary transition-colors">
                <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                <span>{roleDef.shortLabel}</span>
                <ChevronDown className="h-3 w-3 opacity-60" />
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  className="z-50 w-64 rounded-input border border-border bg-surface p-1 shadow-elevated text-xs"
                >
                  <div className="px-2.5 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground border-b border-border mb-1">
                    Simulated Demo Role
                  </div>
                  {ROLE_LIST.map((r) => (
                    <DropdownMenu.Item
                      key={r.id}
                      onSelect={() => setActiveRole(r.id)}
                      className={cn(
                        'cursor-pointer rounded px-2.5 py-2 outline-none',
                        r.id === activeRole
                          ? 'bg-surface-secondary text-primary font-semibold'
                          : 'text-foreground hover:bg-surface-secondary'
                      )}
                    >
                      <div>{r.label}</div>
                      <div className="text-[10.5px] text-muted-foreground truncate">{r.demoUserName}</div>
                    </DropdownMenu.Item>
                  ))}
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>

            {/* Notifications */}
            <button
              type="button"
              onClick={() => navigate('/notifications')}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-input border border-border bg-surface text-foreground hover:bg-surface-secondary"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {(badges?.unreadNotifications ?? 0) > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-[#302238] tabular-nums">
                  {badges!.unreadNotifications}
                </span>
              )}
            </button>

            {/* Theme Switcher */}
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="inline-flex h-9 w-9 items-center justify-center rounded-input border border-border bg-surface text-foreground hover:bg-surface-secondary"
              aria-label="Toggle theme"
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Concise Demonstration Notice Strip */}
        <div className="flex items-center justify-between gap-2 bg-surface-warm border-b border-border/70 px-4 py-1 text-[11px] text-[#5C3A2E] dark:text-[#FFD6C6] no-print shrink-0">
          <span className="truncate font-medium">{BRAND.demoNotice}</span>
          <span className="hidden md:inline shrink-0 opacity-80">
            Active Role: {roleDef.label} ({roleDef.demoUserName})
          </span>
        </div>

        {/* Scrollable Workspace Content */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-5 sm:px-6 lg:px-7">
          <div className="mx-auto max-w-[1520px]">
            <Outlet />
            <footer className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-border/70 pt-4 pb-2 text-xs text-muted-foreground no-print">
              <span>
                {BRAND.fullName} · v{BRAND.version}
              </span>
              <DeveloperCredit />
            </footer>
          </div>
        </main>
      </div>

      <GlobalSearch />
    </div>
  );
};
