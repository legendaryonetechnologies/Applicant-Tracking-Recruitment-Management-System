import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserRoleId } from '@/config/roles';

export type ThemeMode = 'light' | 'dark' | 'system';

interface AppState {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  mobileMenuOpen: boolean;
  activeRole: UserRoleId;
  workspaceMode: 'agency' | 'corporate';
  anonymousReviewMode: boolean;
  globalSearchOpen: boolean;
  activeBranchId: string;
  tableDensity: 'comfortable' | 'compact';

  setTheme: (theme: ThemeMode) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileMenuOpen: (open: boolean) => void;
  setActiveRole: (role: UserRoleId) => void;
  setWorkspaceMode: (mode: 'agency' | 'corporate') => void;
  setAnonymousReviewMode: (enabled: boolean) => void;
  setGlobalSearchOpen: (open: boolean) => void;
  setActiveBranchId: (branchId: string) => void;
  setTableDensity: (density: 'comfortable' | 'compact') => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'light',
      sidebarCollapsed: false,
      mobileMenuOpen: false,
      activeRole: 'administrator',
      workspaceMode: 'agency',
      anonymousReviewMode: false,
      globalSearchOpen: false,
      activeBranchId: 'all',
      tableDensity: 'comfortable',

      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      setMobileMenuOpen: (mobileMenuOpen) => set({ mobileMenuOpen }),
      setActiveRole: (activeRole) => set({ activeRole }),
      setWorkspaceMode: (workspaceMode) => set({ workspaceMode }),
      setAnonymousReviewMode: (anonymousReviewMode) => set({ anonymousReviewMode }),
      setGlobalSearchOpen: (globalSearchOpen) => set({ globalSearchOpen }),
      setActiveBranchId: (activeBranchId) => set({ activeBranchId }),
      setTableDensity: (tableDensity) => set({ tableDensity }),
    }),
    {
      name: 'leo-talentbridge-prefs',
      partialize: (state) => ({
        theme: state.theme,
        sidebarCollapsed: state.sidebarCollapsed,
        activeRole: state.activeRole,
        workspaceMode: state.workspaceMode,
        anonymousReviewMode: state.anonymousReviewMode,
        tableDensity: state.tableDensity,
      }),
    }
  )
);
