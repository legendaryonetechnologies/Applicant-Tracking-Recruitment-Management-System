import { format, parseISO, isValid, differenceInCalendarDays } from 'date-fns';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const inrExactFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Format integer paise as Indian Rupees (e.g. 2500000 -> ₹25,000) */
export function formatINR(paise: number | undefined | null, showDecimals = false): string {
  if (paise === undefined || paise === null || Number.isNaN(paise)) return '₹0';
  const rupees = paise / 100;
  return showDecimals ? inrExactFormatter.format(rupees) : inrFormatter.format(rupees);
}

/** Format rupees (not paise) as Indian Rupees */
export function formatRupees(rupees: number | undefined | null): string {
  if (rupees === undefined || rupees === null || Number.isNaN(rupees)) return '₹0';
  return inrFormatter.format(rupees);
}

/** Format paise compactly (e.g. ₹4.5L, ₹1.2Cr) */
export function formatINRCompact(paise: number): string {
  const rupees = paise / 100;
  const abs = Math.abs(rupees);
  const sign = rupees < 0 ? '-' : '';
  if (abs >= 10000000) return `${sign}₹${(abs / 10000000).toFixed(2)}Cr`;
  if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(1)}L`;
  if (abs >= 1000) return `${sign}₹${(abs / 1000).toFixed(0)}K`;
  return inrFormatter.format(rupees);
}

export function formatDate(iso?: string | null, pattern = 'dd MMM yyyy'): string {
  if (!iso) return '—';
  const d = parseISO(iso);
  return isValid(d) ? format(d, pattern) : '—';
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const d = parseISO(iso);
  return isValid(d) ? format(d, 'dd MMM yyyy, hh:mm a') : '—';
}

export function daysFromToday(iso?: string | null): number | null {
  if (!iso) return null;
  const d = parseISO(iso);
  if (!isValid(d)) return null;
  return differenceInCalendarDays(d, new Date());
}

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? '')
    .join('');
}

export function formatPercent(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'N/A';
  return `${value.toFixed(digits)}%`;
}

/**
 * Prevent CSV/Excel formula injection (OWASP recommendation).
 * Prefixes values starting with =, +, -, @, \t, \r with a single quote.
 */
export function escapeSpreadsheetCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

export function escapeCSV(value: unknown): string {
  const safe = escapeSpreadsheetCell(value);
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function uid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'id-' + Math.random().toString(36).slice(2) + '-' + Date.now().toString(36);
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function nowISO(): string {
  return new Date().toISOString();
}
