import React, { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, RotateCcw, Save, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { db, DEFAULT_SETTINGS, logActivity } from '@/database/db';
import {
  exportFullBackupJSON,
  resetDemoDatabase,
  validateAndRestoreBackupJSON,
} from '@/database/workflows';
import { useAppStore } from '@/stores/useAppStore';
import { ROLES } from '@/config/roles';
import { PageHeader } from '@/components/common/PageHeader';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import type { ApplicationSettings } from '@/types/entities';

export const SettingsPage: React.FC = () => {
  const {
    theme,
    setTheme,
    workspaceMode,
    setWorkspaceMode,
    anonymousReviewMode,
    setAnonymousReviewMode,
    tableDensity,
    setTableDensity,
    activeRole,
  } = useAppStore();
  const actorName = ROLES[activeRole].demoUserName;

  const savedSettings = useLiveQuery(() => db.settings.get('default'), []);
  const [form, setForm] = useState<ApplicationSettings>(DEFAULT_SETTINGS);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetText, setResetText] = useState('');

  useEffect(() => {
    if (savedSettings) setForm(savedSettings);
  }, [savedSettings]);

  const handleSave = async () => {
    await db.settings.put({ ...form, workspaceMode, anonymousReviewMode, updatedAt: new Date().toISOString() });
    await logActivity({
      simulatedUser: actorName,
      module: 'Settings',
      action: 'Updated',
      relatedEntityType: 'ApplicationSettings',
      description: 'Updated business profile and workflow preferences.',
    });
    toast.success('Settings saved to local IndexedDB.');
  };

  const handleBackup = async () => {
    const json = await exportFullBackupJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leo-talentbridge-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success('Versioned JSON backup exported.');
  };

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = await validateAndRestoreBackupJSON(text, actorName);
      toast.success(`Restored ${res.totalRecords} records across ${res.tableCount} tables.`);
    } catch (err: any) {
      toast.error(err?.message ?? 'Backup restore failed. Existing data preserved.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="Settings & Data Management"
        description="Configure agency/corporate workspace mode, appearance, privacy defaults, backup & restore, and controlled demo reset."
        actions={
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex h-9 items-center gap-1.5 rounded-input bg-primary px-4 text-xs font-medium text-primary-foreground hover:bg-primary-hover"
          >
            <Save className="h-3.5 w-3.5" /> Save Settings
          </button>
        }
      />

      {/* Business Profile */}
      <section className="rounded-card border border-border bg-surface p-5 space-y-4">
        <h2 className="font-heading text-base font-semibold">Business Profile</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
          <div>
            <label className="mb-1 block font-medium">Agency / Company Name</label>
            <input value={form.agencyName} onChange={(e) => setForm({ ...form, agencyName: e.target.value })} className="h-9 w-full rounded-input border border-input bg-background px-3 text-sm" />
          </div>
          <div>
            <label className="mb-1 block font-medium">Sample Tax Reference</label>
            <input value={form.taxReference} onChange={(e) => setForm({ ...form, taxReference: e.target.value })} className="h-9 w-full rounded-input border border-input bg-background px-3 font-mono text-sm" />
          </div>
          <div>
            <label className="mb-1 block font-medium">Default Payment Terms (days)</label>
            <input type="number" value={form.defaultPaymentTermsDays} onChange={(e) => setForm({ ...form, defaultPaymentTermsDays: Number(e.target.value) })} className="h-9 w-full rounded-input border border-input bg-background px-3 text-sm" />
          </div>
          <div>
            <label className="mb-1 block font-medium">Default Replacement Period (days)</label>
            <input type="number" value={form.defaultReplacementPeriodDays} onChange={(e) => setForm({ ...form, defaultReplacementPeriodDays: Number(e.target.value) })} className="h-9 w-full rounded-input border border-input bg-background px-3 text-sm" />
          </div>
        </div>
      </section>

      {/* Appearance & Workspace */}
      <section className="rounded-card border border-border bg-surface p-5 space-y-4">
        <h2 className="font-heading text-base font-semibold">Appearance &amp; Workspace Preferences</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="mb-1 block font-medium">Theme</label>
            <select value={theme} onChange={(e) => setTheme(e.target.value as any)} className="h-9 w-full rounded-input border border-input bg-background px-2.5 text-sm">
              <option value="light">Light Theme</option>
              <option value="dark">Dark Theme</option>
              <option value="system">System Default</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block font-medium">Workspace Mode</label>
            <select value={workspaceMode} onChange={(e) => setWorkspaceMode(e.target.value as any)} className="h-9 w-full rounded-input border border-input bg-background px-2.5 text-sm">
              <option value="agency">Recruitment Agency</option>
              <option value="corporate">Internal Corporate HR</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block font-medium">Table Density</label>
            <select value={tableDensity} onChange={(e) => setTableDensity(e.target.value as any)} className="h-9 w-full rounded-input border border-input bg-background px-2.5 text-sm">
              <option value="comfortable">Comfortable</option>
              <option value="compact">Compact</option>
            </select>
          </div>
          <div className="flex items-end pb-1">
            <label className="flex items-center gap-2 font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={anonymousReviewMode}
                onChange={(e) => setAnonymousReviewMode(e.target.checked)}
                className="h-4 w-4 accent-primary"
              />
              Anonymous Review Mode
            </label>
          </div>
        </div>
      </section>

      {/* Data Management */}
      <section className="rounded-card border border-border bg-surface p-5 space-y-4">
        <h2 className="font-heading text-base font-semibold">Backup, Restore &amp; Demo Reset</h2>
        <p className="text-xs text-muted-foreground">
          All data resides strictly in your local browser IndexedDB. Export a versioned JSON backup before making bulk changes. Invalid backups are rejected without affecting existing records.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleBackup}
            className="inline-flex h-9 items-center gap-1.5 rounded-input border border-border bg-surface px-4 text-xs font-medium hover:bg-surface-secondary"
          >
            <Download className="h-3.5 w-3.5" /> Export Backup (JSON)
          </button>
          <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-input border border-border bg-surface px-4 text-xs font-medium hover:bg-surface-secondary">
            <Upload className="h-3.5 w-3.5" /> Restore Backup (JSON)
            <input type="file" accept=".json,application/json" onChange={handleRestore} className="sr-only" />
          </label>
          <button
            type="button"
            onClick={() => {
              setResetText('');
              setResetOpen(true);
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-input border border-red-300 bg-red-50 px-4 text-xs font-medium text-red-800 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Demo Data
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Reset Demonstration Database"
        description="This will erase all local edits and re-initialize the fresh fictional seed dataset. Type RESET below to confirm."
        confirmLabel="Confirm Reset"
        destructive
        confirmDisabled={resetText.trim() !== 'RESET'}
        onConfirm={async () => {
          await resetDemoDatabase();
          toast.success('Demo database reset to fresh seed data.');
        }}
      >
        <input
          value={resetText}
          onChange={(e) => setResetText(e.target.value)}
          placeholder="Type RESET to confirm"
          className="h-9 w-full rounded-input border border-input bg-background px-3 text-sm font-mono"
        />
      </ConfirmDialog>
    </div>
  );
};
