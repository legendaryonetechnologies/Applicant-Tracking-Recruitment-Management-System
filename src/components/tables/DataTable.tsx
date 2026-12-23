import React, { useMemo, useState } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  getFilteredRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  FileText,
  Search,
} from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { cn } from '@/utils/cn';
import { useAppStore } from '@/stores/useAppStore';
import { exportToCSV, exportToExcel, exportToPDF, type ExportColumn } from '@/utils/exports';
import { EmptyState } from '@/components/common/EmptyState';
import { toast } from 'sonner';

interface DataTableProps<T extends { id?: string }> {
  data: T[];
  columns: ColumnDef<T, any>[];
  searchPlaceholder?: string;
  exportFilename?: string;
  exportTitle?: string;
  exportColumns?: ExportColumn<T>[];
  onRowClick?: (row: T) => void;
  toolbarExtra?: React.ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  pageSize?: number;
}

export function DataTable<T extends { id?: string }>({
  data,
  columns,
  searchPlaceholder = 'Search records…',
  exportFilename = 'leo-export',
  exportTitle = 'Recruitment Report',
  exportColumns,
  onRowClick,
  toolbarExtra,
  emptyTitle = 'No matching records found',
  emptyDescription = 'Try adjusting your search query or filters, or create a new record.',
  pageSize = 12,
}: DataTableProps<T>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');
  const density = useAppStore((s) => s.tableDensity);

  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize } },
  });

  const filteredRows = useMemo(
    () => table.getFilteredRowModel().rows.map((r) => r.original),
    [table, globalFilter, data]
  );

  const resolvedExportCols: ExportColumn<T>[] = useMemo(() => {
    if (exportColumns) return exportColumns;
    return columns
      .filter((c) => typeof (c as any).accessorKey === 'string')
      .map((c) => {
        const key = (c as any).accessorKey as string;
        const header = typeof c.header === 'string' ? c.header : key;
        return { header, accessor: (row: any) => row[key] };
      });
  }, [columns, exportColumns]);

  const handleCSV = () => {
    exportToCSV(exportFilename, resolvedExportCols, filteredRows);
    toast.success(`Exported ${filteredRows.length} rows to CSV.`);
  };
  const handleExcel = async () => {
    await exportToExcel(exportFilename, exportTitle, resolvedExportCols, filteredRows);
    toast.success(`Exported ${filteredRows.length} rows to Excel.`);
  };
  const handlePDF = () => {
    exportToPDF(exportFilename, exportTitle, resolvedExportCols, filteredRows.slice(0, 200));
    toast.success(`Generated PDF report for ${Math.min(filteredRows.length, 200)} rows.`);
  };

  const cellPad = density === 'compact' ? 'px-3 py-2 text-xs' : 'px-4 py-3 text-[13px]';

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder={searchPlaceholder}
              className="h-9 w-full rounded-input border border-input bg-surface pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
          </div>
          {toolbarExtra}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-muted-foreground tabular-nums">
            {filteredRows.length} record{filteredRows.length === 1 ? '' : 's'}
          </span>
          {resolvedExportCols.length > 0 && (
            <DropdownMenu.Root>
              <DropdownMenu.Trigger className="inline-flex h-9 items-center gap-1.5 rounded-input border border-border bg-surface px-3 text-xs font-medium text-foreground hover:bg-surface-secondary transition-colors">
                <Download className="h-3.5 w-3.5" />
                Export
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  className="z-50 min-w-[160px] rounded-input border border-border bg-surface p-1 shadow-elevated"
                >
                  <DropdownMenu.Item
                    onSelect={handleCSV}
                    className="flex cursor-pointer items-center gap-2 rounded px-2.5 py-2 text-xs text-foreground hover:bg-surface-secondary focus:bg-surface-secondary outline-none"
                  >
                    <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                    Export CSV
                  </DropdownMenu.Item>
                  <DropdownMenu.Item
                    onSelect={handleExcel}
                    className="flex cursor-pointer items-center gap-2 rounded px-2.5 py-2 text-xs text-foreground hover:bg-surface-secondary focus:bg-surface-secondary outline-none"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                    Export Excel (.xlsx)
                  </DropdownMenu.Item>
                  <DropdownMenu.Item
                    onSelect={handlePDF}
                    className="flex cursor-pointer items-center gap-2 rounded px-2.5 py-2 text-xs text-foreground hover:bg-surface-secondary focus:bg-surface-secondary outline-none"
                  >
                    <FileText className="h-3.5 w-3.5 text-primary" />
                    Export PDF
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          )}
        </div>
      </div>

      {/* Table */}
      {table.getRowModel().rows.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <div className="rounded-card border border-border bg-surface shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="bg-surface-secondary/70 border-b border-border">
                {table.getHeaderGroups().map((hg) => (
                  <tr key={hg.id}>
                    {hg.headers.map((header) => {
                      const canSort = header.column.getCanSort();
                      return (
                        <th
                          key={header.id}
                          className="sticky top-0 z-10 whitespace-nowrap px-4 py-2.5 text-[11.5px] font-semibold uppercase tracking-wider text-muted-foreground"
                        >
                          {header.isPlaceholder ? null : canSort ? (
                            <button
                              type="button"
                              onClick={header.column.getToggleSortingHandler()}
                              className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
                            >
                              {flexRender(header.column.columnDef.header, header.getContext())}
                              <ArrowUpDown className="h-3 w-3 opacity-60" />
                            </button>
                          ) : (
                            flexRender(header.column.columnDef.header, header.getContext())
                          )}
                        </th>
                      );
                    })}
                  </tr>
                ))}
              </thead>
              <tbody className="divide-y divide-border/70">
                {table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                    className={cn(
                      'transition-colors hover:bg-surface-secondary/45',
                      onRowClick && 'cursor-pointer'
                    )}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className={cn(cellPad, 'text-foreground align-middle')}>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {table.getPageCount() > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface-secondary/30 px-4 py-2.5 text-xs text-muted-foreground">
              <span className="tabular-nums">
                Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => table.previousPage()}
                  disabled={!table.getCanPreviousPage()}
                  className="inline-flex h-7 w-7 items-center justify-center rounded border border-border bg-surface text-foreground hover:bg-surface-secondary disabled:opacity-40"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => table.nextPage()}
                  disabled={!table.getCanNextPage()}
                  className="inline-flex h-7 w-7 items-center justify-center rounded border border-border bg-surface text-foreground hover:bg-surface-secondary disabled:opacity-40"
                  aria-label="Next page"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
