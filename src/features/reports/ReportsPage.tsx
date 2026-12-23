import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import {
  calculateAverageTimeToFillDays,
  calculateJoiningRate,
  calculateOfferAcceptanceRate,
  calculateRecruitmentFunnel,
} from '@/domain/calculations';
import { PageHeader } from '@/components/common/PageHeader';
import { exportToCSV, exportToExcel, exportToPDF } from '@/utils/exports';
import { formatINR, formatPercent } from '@/utils/format';

export const ReportsPage: React.FC = () => {
  const raw = useLiveQuery(async () => {
    const [clients, jobs, candidates, applications, offers, placements, invoices, expenses, sources] =
      await Promise.all([
        db.clients.toArray(),
        db.jobOpenings.toArray(),
        db.candidates.toArray(),
        db.applications.toArray(),
        db.offers.toArray(),
        db.placements.toArray(),
        db.invoices.toArray(),
        db.expenses.toArray(),
        db.sourceRecords.toArray(),
      ]);
    return { clients, jobs, candidates, applications, offers, placements, invoices, expenses, sources };
  }, []);

  const analytics = useMemo(() => {
    if (!raw) return null;
    const funnel = calculateRecruitmentFunnel(raw.applications);
    const offerAcceptance = calculateOfferAcceptanceRate(raw.offers);
    const joiningRate = calculateJoiningRate(raw.offers);
    const ttf = calculateAverageTimeToFillDays(raw.placements, raw.jobs);

    const sourceMap = new Map<string, number>();
    for (const a of raw.applications) {
      sourceMap.set(a.source, (sourceMap.get(a.source) ?? 0) + 1);
    }
    const sourceData = Array.from(sourceMap.entries())
      .map(([name, count]) => ({ name: name.replace(' Record', ''), count }))
      .sort((a, b) => b.count - a.count);

    const clientStats = raw.clients.slice(0, 15).map((c) => {
      const openJobs = raw.jobs.filter((j) => j.clientId === c.id).length;
      const plcs = raw.placements.filter((p) => p.clientId === c.id).length;
      const invTotal = raw.invoices
        .filter((i) => i.clientId === c.id && i.status !== 'Voided' && i.status !== 'Draft')
        .reduce((s, i) => s + i.totalPaise, 0);
      return { client: c.companyName, openJobs, placements: plcs, invoicedPaise: invTotal };
    });

    return { funnel, offerAcceptance, joiningRate, ttf, sourceData, clientStats };
  }, [raw]);

  if (!raw || !analytics) return <div className="py-12 text-center text-sm text-muted-foreground">Computing analytics…</div>;

  const cols = [
    { header: 'Client Company', accessor: (r: any) => r.client },
    { header: 'Job Openings', accessor: (r: any) => r.openJobs },
    { header: 'Placements', accessor: (r: any) => r.placements },
    { header: 'Invoiced Revenue (INR)', accessor: (r: any) => formatINR(r.invoicedPaise) },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics Centre"
        description="Transparent cohort-based recruitment metrics computed live from local IndexedDB. No demographic hiring reports using inferred sensitive personal characteristics."
        badge="Cohort Definitions"
        actions={
          <>
            <button
              onClick={() => {
                exportToCSV('leo-client-report', cols, analytics.clientStats);
                toast.success('Exported CSV report.');
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-input border border-border bg-surface px-3 text-xs font-medium hover:bg-surface-secondary"
            >
              <Download className="h-3.5 w-3.5" /> CSV
            </button>
            <button
              onClick={async () => {
                await exportToExcel('leo-client-report', 'Client Recruitment Report', cols, analytics.clientStats);
                toast.success('Exported Excel report.');
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-input border border-border bg-surface px-3 text-xs font-medium hover:bg-surface-secondary"
            >
              <Download className="h-3.5 w-3.5" /> Excel
            </button>
            <button
              onClick={() => {
                exportToPDF('leo-client-report', 'Client Recruitment Report', cols, analytics.clientStats);
                toast.success('Exported PDF report.');
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-input bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary-hover"
            >
              <Download className="h-3.5 w-3.5" /> PDF
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: 'Unique Candidates', value: raw.candidates.length, note: `${raw.applications.length} total applications` },
          { label: 'Offer Acceptance Rate', value: formatPercent(analytics.offerAcceptance), note: 'Resolved offers only (excludes pending)' },
          { label: 'Joining Rate', value: formatPercent(analytics.joiningRate), note: 'Joined ÷ accepted offers cohort' },
          { label: 'Avg. Time to Fill', value: analytics.ttf !== null ? `${Math.round(analytics.ttf)} days` : 'N/A', note: 'Opening start → recorded joining' },
        ].map((m) => (
          <div key={m.label} className="rounded-card border border-border bg-surface p-4 shadow-card">
            <div className="text-xs font-medium text-muted-foreground">{m.label}</div>
            <div className="mt-1.5 font-heading text-2xl font-bold tabular-nums">{m.value}</div>
            <div className="mt-1 text-[11px] text-muted-foreground">{m.note}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-card border border-border bg-surface p-5 shadow-card">
          <h2 className="font-heading text-base font-semibold mb-3">Application Funnel Conversion</h2>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.funnel} margin={{ left: -12, right: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--border))" vertical={false} />
                <XAxis dataKey="stage" tick={{ fontSize: 12, fill: 'rgb(var(--muted-foreground))' }} />
                <YAxis tick={{ fontSize: 12, fill: 'rgb(var(--muted-foreground))' }} />
                <Tooltip contentStyle={{ backgroundColor: 'rgb(var(--surface))', borderColor: 'rgb(var(--border))', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="count" fill="#753D5B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-card border border-border bg-surface p-5 shadow-card">
          <h2 className="font-heading text-base font-semibold mb-3">Applications by Source</h2>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.sourceData} layout="vertical" margin={{ left: 20, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--border))" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: 'rgb(var(--muted-foreground))' }} />
                <YAxis type="category" dataKey="name" width={140} tick={{ fontSize: 11, fill: 'rgb(var(--muted-foreground))' }} />
                <Tooltip contentStyle={{ backgroundColor: 'rgb(var(--surface))', borderColor: 'rgb(var(--border))', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="count" fill="#467AAB" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-card border border-border bg-surface overflow-x-auto shadow-card">
        <div className="px-5 py-3.5 border-b border-border font-heading font-semibold text-sm">
          Client Account Summary (Top 15)
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-surface-secondary/60 border-b border-border">
            <tr>
              <th className="px-4 py-2.5 font-semibold text-muted-foreground">Client Company</th>
              <th className="px-4 py-2.5 font-semibold text-muted-foreground">Openings</th>
              <th className="px-4 py-2.5 font-semibold text-muted-foreground">Placements</th>
              <th className="px-4 py-2.5 font-semibold text-muted-foreground text-right">Invoiced Revenue</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {analytics.clientStats.map((row) => (
              <tr key={row.client} className="hover:bg-surface-secondary/40">
                <td className="px-4 py-2.5 font-medium">{row.client}</td>
                <td className="px-4 py-2.5 font-mono tabular-nums">{row.openJobs}</td>
                <td className="px-4 py-2.5 font-mono tabular-nums">{row.placements}</td>
                <td className="px-4 py-2.5 font-mono tabular-nums text-right">{formatINR(row.invoicedPaise)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
