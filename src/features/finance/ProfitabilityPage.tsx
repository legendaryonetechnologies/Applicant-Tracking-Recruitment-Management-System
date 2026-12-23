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
  Cell,
} from 'recharts';
import { db } from '@/database/db';
import { calculateProfitabilitySummary } from '@/domain/calculations';
import { PageHeader } from '@/components/common/PageHeader';
import { formatINR } from '@/utils/format';

export const ProfitabilityPage: React.FC = () => {
  const data = useLiveQuery(async () => {
    const [invoices, expenses, timesheets, recruiters] = await Promise.all([
      db.invoices.toArray(),
      db.expenses.toArray(),
      db.timesheets.toArray(),
      db.recruiters.toArray(),
    ]);
    return { invoices, expenses, timesheets, recruiters };
  }, []);

  const summary = useMemo(() => {
    if (!data) return null;
    return calculateProfitabilitySummary(data);
  }, [data]);

  if (!summary) return <div className="py-12 text-center text-sm text-muted-foreground">Calculating profitability…</div>;

  const chartData = [
    { name: 'Net Revenue', value: Math.round(summary.netRevenuePaise / 100), color: '#15803D' },
    { name: 'Direct Expenses', value: Math.round(summary.directExpensesPaise / 100), color: '#DD896E' },
    { name: 'Recruiter Time Cost', value: Math.round(summary.internalLabourCostPaise / 100), color: '#467AAB' },
    { name: 'Gross Contribution', value: Math.round(summary.grossContributionPaise / 100), color: '#753D5B' },
  ];

  const cards = [
    { label: 'Posted Invoiced Revenue', value: formatINR(summary.invoicedRevenuePaise), note: 'Agency placement & retainer fees only' },
    { label: 'Credit Adjustments', value: formatINR(summary.creditAdjustmentsPaise), note: 'Approved credit notes / reversals' },
    { label: 'Direct Expenses (Posted)', value: formatINR(summary.directExpensesPaise), note: 'Ads, events, vendors, travel' },
    { label: 'Internal Approved Time Cost', value: formatINR(summary.internalLabourCostPaise), note: 'Approved timesheet minutes × hourly cost' },
    { label: 'Recorded Gross Contribution', value: formatINR(summary.grossContributionPaise), note: 'Net revenue minus direct & time costs' },
    { label: 'Collections Received', value: formatINR(summary.collectionsPaise), note: `Outstanding: ${formatINR(summary.outstandingPaise)}` },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recruitment Profitability"
        description="Demonstration management accounts separating agency fee revenue from offered candidate compensation (candidate salaries are never counted as agency earnings)."
        badge="Demo Accounts"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-card border border-border bg-surface p-5 shadow-card">
            <div className="text-xs font-medium text-muted-foreground">{c.label}</div>
            <div className="mt-2 font-heading text-2xl font-bold tabular-nums text-foreground">{c.value}</div>
            <div className="mt-1 text-[11px] text-muted-foreground">{c.note}</div>
          </div>
        ))}
      </div>

      <div className="rounded-card border border-border bg-surface p-5 shadow-card">
        <h2 className="font-heading text-base font-semibold mb-4">Revenue vs Costs &amp; Contribution (INR)</h2>
        <div className="h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 16, left: 10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--border))" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'rgb(var(--muted-foreground))' }} />
              <YAxis tick={{ fontSize: 11, fill: 'rgb(var(--muted-foreground))' }} tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`} />
              <Tooltip
                formatter={(v: number) => formatINR(v * 100)}
                contentStyle={{ backgroundColor: 'rgb(var(--surface))', borderColor: 'rgb(var(--border))', borderRadius: 8, fontSize: 12 }}
              />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {chartData.map((d, i) => (
                  <Cell key={i} fill={d.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
