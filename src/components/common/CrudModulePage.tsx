import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from './PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { FormDrawer } from './FormDrawer';
import type { ExportColumn } from '@/utils/exports';

export interface FieldDef {
  name: string;
  label: string;
  type: 'text' | 'number' | 'email' | 'date' | 'textarea' | 'select' | 'checkbox';
  required?: boolean;
  placeholder?: string;
  options?: { value: string; label: string }[];
  defaultValue?: any;
  fullWidth?: boolean;
}

interface CrudModulePageProps<T extends { id: string }> {
  title: string;
  description: string;
  badge?: string;
  data: T[];
  columns: ColumnDef<T, any>[];
  exportFilename: string;
  exportColumns?: ExportColumn<T>[];
  searchPlaceholder?: string;
  createLabel?: string;
  formFields?: FieldDef[];
  statusFilterKey?: keyof T;
  statusFilterOptions?: string[];
  onCreate?: (values: Record<string, any>) => Promise<void>;
  onRowClick?: (row: T) => void;
  headerExtra?: React.ReactNode;
  topSlot?: React.ReactNode;
}

export function CrudModulePage<T extends { id: string }>({
  title,
  description,
  badge,
  data,
  columns,
  exportFilename,
  exportColumns,
  searchPlaceholder,
  createLabel = 'New Record',
  formFields,
  statusFilterKey,
  statusFilterOptions,
  onCreate,
  onRowClick,
  headerExtra,
  topSlot,
}: CrudModulePageProps<T>) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [formValues, setFormValues] = useState<Record<string, any>>({});
  const [submitting, setSubmitting] = useState(false);

  const resetForm = () => {
    const defaults: Record<string, any> = {};
    for (const f of formFields ?? []) {
      defaults[f.name] =
        f.defaultValue !== undefined
          ? f.defaultValue
          : f.type === 'checkbox'
          ? false
          : f.type === 'select'
          ? f.options?.[0]?.value ?? ''
          : '';
    }
    setFormValues(defaults);
  };

  useEffect(() => {
    if (searchParams.get('new') === '1' && formFields && onCreate) {
      resetForm();
      setDrawerOpen(true);
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams]);

  const filteredData = useMemo(() => {
    if (!statusFilterKey || statusFilter === 'all') return data;
    return data.filter((row) => String(row[statusFilterKey]) === statusFilter);
  }, [data, statusFilterKey, statusFilter]);

  const handleOpenCreate = () => {
    resetForm();
    setDrawerOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onCreate || !formFields) return;
    for (const f of formFields) {
      if (f.required && (formValues[f.name] === undefined || formValues[f.name] === '')) {
        toast.error(`${f.label} is required.`);
        return;
      }
    }
    setSubmitting(true);
    try {
      await onCreate(formValues);
      toast.success(`${title} record created successfully.`);
      setDrawerOpen(false);
    } catch (err: any) {
      toast.error(err?.message ?? 'Failed to save record.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        description={description}
        badge={badge}
        actions={
          <>
            {headerExtra}
            {formFields && onCreate && (
              <button
                type="button"
                onClick={handleOpenCreate}
                className="inline-flex h-9 items-center gap-1.5 rounded-input bg-primary px-3.5 text-xs font-medium text-primary-foreground hover:bg-primary-hover transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                {createLabel}
              </button>
            )}
          </>
        }
      />

      {topSlot}

      <DataTable
        data={filteredData}
        columns={columns}
        searchPlaceholder={searchPlaceholder ?? `Search ${title.toLowerCase()}…`}
        exportFilename={exportFilename}
        exportTitle={title}
        exportColumns={exportColumns}
        onRowClick={onRowClick}
        toolbarExtra={
          statusFilterKey && statusFilterOptions && statusFilterOptions.length > 0 ? (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 rounded-input border border-input bg-surface px-2.5 text-xs text-foreground"
              aria-label="Filter by status"
            >
              <option value="all">All Statuses</option>
              {statusFilterOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          ) : undefined
        }
      />

      {formFields && onCreate && (
        <FormDrawer
          open={drawerOpen}
          onOpenChange={setDrawerOpen}
          title={createLabel}
          description={`Create a new fictional record stored locally in IndexedDB.`}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {formFields.map((f) => (
                <div
                  key={f.name}
                  className={f.fullWidth || f.type === 'textarea' ? 'sm:col-span-2' : ''}
                >
                  {f.type === 'checkbox' ? (
                    <label className="flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer pt-2">
                      <input
                        type="checkbox"
                        checked={Boolean(formValues[f.name])}
                        onChange={(e) =>
                          setFormValues((prev) => ({ ...prev, [f.name]: e.target.checked }))
                        }
                        className="h-4 w-4 rounded border-input accent-primary"
                      />
                      {f.label}
                    </label>
                  ) : (
                    <>
                      <label className="mb-1 block text-xs font-medium text-foreground">
                        {f.label} {f.required && <span className="text-red-600">*</span>}
                      </label>
                      {f.type === 'textarea' ? (
                        <textarea
                          rows={3}
                          value={formValues[f.name] ?? ''}
                          onChange={(e) =>
                            setFormValues((prev) => ({ ...prev, [f.name]: e.target.value }))
                          }
                          placeholder={f.placeholder}
                          className="w-full rounded-input border border-input bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                        />
                      ) : f.type === 'select' ? (
                        <select
                          value={formValues[f.name] ?? ''}
                          onChange={(e) =>
                            setFormValues((prev) => ({ ...prev, [f.name]: e.target.value }))
                          }
                          className="h-9 w-full rounded-input border border-input bg-background px-2.5 text-sm text-foreground focus:border-primary focus:outline-none"
                        >
                          {f.options?.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type={f.type}
                          value={formValues[f.name] ?? ''}
                          onChange={(e) =>
                            setFormValues((prev) => ({
                              ...prev,
                              [f.name]:
                                f.type === 'number'
                                  ? e.target.value === ''
                                    ? ''
                                    : Number(e.target.value)
                                  : e.target.value,
                            }))
                          }
                          placeholder={f.placeholder}
                          className="h-9 w-full rounded-input border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                        />
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 border-t border-border pt-4">
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex h-9 items-center rounded-input border border-border bg-surface px-4 text-sm font-medium text-foreground hover:bg-surface-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-9 items-center rounded-input bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
              >
                {submitting ? 'Saving…' : 'Save Record'}
              </button>
            </div>
          </form>
        </FormDrawer>
      )}
    </div>
  );
}
