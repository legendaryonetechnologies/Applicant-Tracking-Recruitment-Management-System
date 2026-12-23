import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
  PieChart,
  Pie,
} from 'recharts';
import {
  AlertCircle,
  BadgeCheck,
  Briefcase,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Handshake,
  Inbox,
  MessageSquareText,
  Plus,
  Receipt,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { db } from '@/database/db';
import {
  calculateAverageTimeToFillDays,
  calculateInvoiceOutstandingPaise,
  calculateJoiningRate,
  calculateOfferAcceptanceRate,
  calculateRecruitmentFunnel,
  calculateVacancyBreakdown,
} from '@/domain/calculations';
import { useAppStore } from '@/stores/useAppStore';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, formatINR, formatINRCompact, formatPercent, todayISO } from '@/utils/format';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const anonymous = useAppStore((s) => s.anonymousReviewMode);
  const [branchFilter, setBranchFilter] = useState('all');
  const [clientFilter, setClientFilter] = useState('all');
  const [recruiterFilter, setRecruiterFilter] = useState('all');

  const raw = useLiveQuery(async () => {
    const [
      branches,
      clients,
      requisitions,
      jobs,
      candidates,
      applications,
      interviews,
      feedbacks,
      offerApprovals,
      offers,
      joiningRecords,
      placements,
      invoices,
      recruiters,
      tasks,
      agreements,
    ] = await Promise.all([
      db.branches.toArray(),
      db.clients.toArray(),
      db.requisitions.toArray(),
      db.jobOpenings.toArray(),
      db.candidates.toArray(),
      db.applications.toArray(),
      db.interviews.toArray(),
      db.feedbacks.toArray(),
      db.offerApprovals.toArray(),
      db.offers.toArray(),
      db.joiningRecords.toArray(),
      db.placements.toArray(),
      db.invoices.toArray(),
      db.recruiters.toArray(),
      db.tasks.toArray(),
      db.agreements.toArray(),
    ]);
    return {
      branches,
      clients,
      requisitions,
      jobs,
      candidates,
      applications,
      interviews,
      feedbacks,
      offerApprovals,
      offers,
      joiningRecords,
      placements,
      invoices,
      recruiters,
      tasks,
      agreements,
    };
  }, []);

  const computed = useMemo(() => {
    if (!raw) return null;
    const today = todayISO();

    const filteredClients = raw.clients.filter(
      (c) => (branchFilter === 'all' || c.branchId === branchFilter) && (clientFilter === 'all' || c.id === clientFilter)
    );
    const clientIds = new Set(filteredClients.map((c) => c.id));

    const filteredJobs = raw.jobs.filter(
      (j) =>
        clientIds.has(j.clientId) &&
        (recruiterFilter === 'all' || j.assignedRecruiterIds.includes(recruiterFilter))
    );
    const jobIds = new Set(filteredJobs.map((j) => j.id));

    const filteredApps = raw.applications.filter(
      (a) =>
        clientIds.has(a.clientId) &&
        (recruiterFilter === 'all' || a.assignedRecruiterId === recruiterFilter)
    );
    const filteredOffers = raw.offers.filter((o) => clientIds.has(o.clientId) && jobIds.has(o.jobOpeningId));
    const filteredPlacements = raw.placements.filter((p) => clientIds.has(p.clientId));
    const filteredInvoices = raw.invoices.filter((i) => clientIds.has(i.clientId) && i.status !== 'Voided' && i.status !== 'Draft');
    const filteredInterviews = raw.interviews.filter((iv) => clientIds.has(iv.clientId));
    const filteredJoining = raw.joiningRecords.filter((j) => clientIds.has(j.clientId));

    // Vacancies
    let approvedVac = 0;
    let filledVac = 0;
    let reservedVac = 0;
    let remainingVac = 0;
    for (const job of filteredJobs) {
      const vb = calculateVacancyBreakdown(job, raw.offers, raw.placements);
      approvedVac += vb.approved;
      filledVac += vb.filled;
      reservedVac += vb.reservedByOffers;
      remainingVac += vb.remaining;
    }

    const activeApps = filteredApps.filter(
      (a) => a.stage !== 'Joined' && a.stage !== 'Withdrawn' && a.stage !== 'Not Selected'
    );
    const uniqueCandidateCount = new Set(filteredApps.map((a) => a.candidateId)).size;

    const todayInterviews = filteredInterviews
      .filter((iv) => iv.scheduledDate === today && iv.status !== 'Cancelled')
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

    const pendingFeedback = raw.feedbacks.filter((f) => f.reviewState === 'Draft' || f.reviewState === 'Submitted').length;
    const pendingOfferApprovals = raw.offerApprovals.filter(
      (oa) => oa.status === 'Review Pending' || oa.status === 'Submitted'
    ).length;
    const acceptedOffers = filteredOffers.filter((o) => o.status === 'Recorded Accepted').length;
    const upcomingJoining = filteredJoining
      .filter((j) => j.status !== 'Recorded Joined' && j.status !== 'Cancelled' && j.status !== 'Withdrawn')
      .sort((a, b) => a.plannedJoiningDate.localeCompare(b.plannedJoiningDate));

    const monthlyInvoicedPaise = filteredInvoices.reduce((s, i) => s + i.totalPaise, 0);
    const collectedPaise = filteredInvoices.reduce((s, i) => s + i.paidPaise, 0);
    const outstandingPaise = filteredInvoices.reduce(
      (s, i) => s + calculateInvoiceOutstandingPaise(i),
      0
    );

    const openReqs = raw.requisitions.filter(
      (r) => clientIds.has(r.clientId) && (r.status === 'Submitted' || r.status === 'Under Review' || r.status === 'Approved')
    ).length;

    const funnel = calculateRecruitmentFunnel(filteredApps);
    const offerAcceptRate = calculateOfferAcceptanceRate(filteredOffers);
    const joiningRate = calculateJoiningRate(filteredOffers);
    const avgTimeToFill = calculateAverageTimeToFillDays(filteredPlacements, filteredJobs);

    const vacancyChart = [
      { name: 'Approved', value: approvedVac, color: '#467AAB' },
      { name: 'Remaining', value: remainingVac, color: '#753D5B' },
      { name: 'Reserved', value: reservedVac, color: '#DD896E' },
      { name: 'Filled', value: filledVac, color: '#15803D' },
    ];

    const offerPipelineData = [
      { name: 'Approval Pending', count: filteredOffers.filter((o) => o.status === 'Approval Pending').length },
      { name: 'Issued', count: filteredOffers.filter((o) => o.status === 'Issued — Demo Record').length },
      { name: 'Accepted', count: filteredOffers.filter((o) => o.status === 'Recorded Accepted').length },
      { name: 'Joined', count: filteredOffers.filter((o) => o.status === 'Joined').length },
      { name: 'Declined', count: filteredOffers.filter((o) => o.status === 'Recorded Declined').length },
    ];

    const workloadData = raw.recruiters
      .slice(0, 8)
      .map((r) => ({
        name: r.fullName.split(' ')[0],
        openings: raw.jobs.filter((j) => j.assignedRecruiterIds.includes(r.id)).length,
        apps: raw.applications.filter((a) => a.assignedRecruiterId === r.id && a.stage !== 'Joined' && a.stage !== 'Withdrawn').length,
      }))
      .sort((a, b) => b.apps - a.apps);

    const overdueTasks = raw.tasks.filter(
      (t) => t.status !== 'Completed' && t.status !== 'Cancelled' && t.dueDate < today
    ).length;
    const overdueInvoices = filteredInvoices.filter((i) => i.status === 'Overdue').length;
    const expiringAgreements = raw.agreements.filter((a) => a.status === 'Active' && a.endDate <= new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10)).length;

    const jobMap = new Map(raw.jobs.map((j) => [j.id, j]));
    const canMap = new Map(raw.candidates.map((c) => [c.id, c]));

    return {
      activeClients: filteredClients.length,
      openReqs,
      openVacancies: remainingVac,
      approvedVac,
      activeAppsCount: activeApps.length,
      uniqueCandidateCount,
      todayInterviews,
      pendingFeedback,
      pendingOfferApprovals,
      acceptedOffers,
      upcomingJoining,
      completedPlacements: filteredPlacements.length,
      monthlyInvoicedPaise,
      collectedPaise,
      outstandingPaise,
      funnel,
      offerAcceptRate,
      joiningRate,
      avgTimeToFill,
      vacancyChart,
      offerPipelineData,
      workloadData,
      overdueTasks,
      overdueInvoices,
      expiringAgreements,
      jobMap,
      canMap,
    };
  }, [raw, branchFilter, clientFilter, recruiterFilter]);

  if (!raw || !computed) {
    return (
      <div className="py-20 text-center text-sm text-muted-foreground">
        Loading live recruitment operations data…
      </div>
    );
  }

  const kpis = [
    { label: 'Active Clients', value: computed.activeClients, icon: Building2, route: '/clients', accent: 'text-primary' },
    { label: 'Open Requisitions', value: computed.openReqs, icon: ClipboardList, route: '/job-requisitions', accent: 'text-operational' },
    { label: 'Open Vacancies', value: computed.openVacancies, sub: `of ${computed.approvedVac} approved`, icon: Briefcase, route: '/vacancies', accent: 'text-primary' },
    { label: 'Active Applications', value: computed.activeAppsCount, sub: `${computed.uniqueCandidateCount} unique candidates`, icon: Inbox, route: '/applications', accent: 'text-operational' },
    { label: 'Interviews Today', value: computed.todayInterviews.length, icon: CalendarDays, route: '/interview-calendar', accent: 'text-blue-600' },
    { label: 'Feedback Pending', value: computed.pendingFeedback, icon: MessageSquareText, route: '/interview-feedback', accent: 'text-amber-600' },
    { label: 'Offer Approvals Pending', value: computed.pendingOfferApprovals, icon: BadgeCheck, route: '/offer-approvals', accent: 'text-violet-600' },
    { label: 'Offers Accepted', value: computed.acceptedOffers, sub: `Rate: ${formatPercent(computed.offerAcceptRate)}`, icon: CheckCircle2, route: '/offers', accent: 'text-emerald-600' },
    { label: 'Upcoming Joining', value: computed.upcomingJoining.length, sub: `Join rate: ${formatPercent(computed.joiningRate)}`, icon: UserCheck, route: '/joining-tracker', accent: 'text-blue-600' },
    { label: 'Completed Placements', value: computed.completedPlacements, sub: computed.avgTimeToFill !== null ? `Avg ${Math.round(computed.avgTimeToFill)}d TTF` : '—', icon: Handshake, route: '/placements', accent: 'text-emerald-700' },
    { label: 'Invoiced Revenue', value: formatINRCompact(computed.monthlyInvoicedPaise), sub: `Collected: ${formatINRCompact(computed.collectedPaise)}`, icon: TrendingUp, route: '/invoices', accent: 'text-primary' },
    { label: 'Outstanding Payments', value: formatINRCompact(computed.outstandingPaise), sub: `${computed.overdueInvoices} overdue`, icon: Receipt, route: '/collections', accent: 'text-red-600' },
  ];

  const revenueComparison = [
    { name: 'Invoiced', amount: Math.round(computed.monthlyInvoicedPaise / 100) },
    { name: 'Collected', amount: Math.round(computed.collectedPaise / 100) },
    { name: 'Outstanding', amount: Math.round(computed.outstandingPaise / 100) },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Talent Acquisition Overview"
        description="Real-time operational snapshot of vacancies, candidate cohorts, interviews, offers, placements, and agency financials — calculated dynamically from local IndexedDB records."
        badge="Live Demo Workspace"
        actions={
          <>
            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="h-9 rounded-input border border-input bg-surface px-2.5 text-xs text-foreground"
              aria-label="Filter by branch"
            >
              <option value="all">All Branches</option>
              {raw.branches.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
            <select
              value={clientFilter}
              onChange={(e) => setClientFilter(e.target.value)}
              className="h-9 max-w-[190px] rounded-input border border-input bg-surface px-2.5 text-xs text-foreground"
              aria-label="Filter by client"
            >
              <option value="all">All Clients</option>
              {raw.clients.map((c) => (
                <option key={c.id} value={c.id}>{c.companyName}</option>
              ))}
            </select>
            <select
              value={recruiterFilter}
              onChange={(e) => setRecruiterFilter(e.target.value)}
              className="h-9 max-w-[170px] rounded-input border border-input bg-surface px-2.5 text-xs text-foreground"
              aria-label="Filter by recruiter"
            >
              <option value="all">All Recruiters</option>
              {raw.recruiters.map((r) => (
                <option key={r.id} value={r.id}>{r.fullName}</option>
              ))}
            </select>
          </>
        }
      />

      {/* Quick Actions Strip */}
      <div className="flex flex-wrap gap-2">
        {[
          { label: 'Add Candidate', route: '/candidates?new=1' },
          { label: 'Create Job Opening', route: '/job-openings?new=1' },
          { label: 'Create Application', route: '/applications?new=1' },
          { label: 'Schedule Interview', route: '/interview-calendar?new=1' },
          { label: 'Submit Candidate', route: '/submissions?new=1' },
          { label: 'Record Feedback', route: '/interview-feedback?new=1' },
          { label: 'Prepare Offer', route: '/offers?new=1' },
          { label: 'Record Joining', route: '/joining-tracker' },
          { label: 'Generate Invoice', route: '/invoices?new=1' },
        ].map((qa) => (
          <button
            key={qa.label}
            type="button"
            onClick={() => navigate(qa.route)}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-xs font-medium text-foreground shadow-sm hover:border-primary/50 hover:bg-surface-secondary transition-colors"
          >
            <Plus className="h-3 w-3 text-primary" />
            {qa.label}
          </button>
        ))}
      </div>

      {/* 12 Dynamic KPIs */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={() => navigate(kpi.route)}
              className="group rounded-card border border-border bg-surface p-4 text-left shadow-card transition-all hover:border-primary/40 hover:shadow-elevated"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">{kpi.label}</span>
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-secondary">
                  <Icon className={`h-4 w-4 ${kpi.accent}`} />
                </div>
              </div>
              <div className="mt-2 font-heading text-[26px] font-bold leading-none text-foreground tabular-nums">
                {kpi.value}
              </div>
              {kpi.sub && (
                <div className="mt-1.5 text-[11.5px] text-muted-foreground tabular-nums">
                  {kpi.sub}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Charts Row 1: Recruitment Funnel + Vacancy Overview */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-card border border-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-heading text-base font-semibold text-foreground">Recruitment Funnel (Cohort)</h2>
              <p className="text-xs text-muted-foreground">Applications progressing through recorded stages (from stage history).</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/pipeline')}
              className="text-xs font-medium text-primary hover:underline"
            >
              Open Pipeline →
            </button>
          </div>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={computed.funnel} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--border))" vertical={false} />
                <XAxis dataKey="stage" tick={{ fontSize: 12, fill: 'rgb(var(--muted-foreground))' }} />
                <YAxis tick={{ fontSize: 12, fill: 'rgb(var(--muted-foreground))' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgb(var(--surface))',
                    borderColor: 'rgb(var(--border))',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {computed.funnel.map((_, idx) => (
                    <Cell
                      key={idx}
                      fill={['#302238', '#753D5B', '#A47C96', '#467AAB', '#DD896E', '#15803D'][idx % 6]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-card border border-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-heading text-base font-semibold text-foreground">Job Vacancy Overview</h2>
              <p className="text-xs text-muted-foreground">Approved capacity vs reservations &amp; fills.</p>
            </div>
          </div>
          <div className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={computed.vacancyChart.filter((d) => d.name !== 'Approved')}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={3}
                >
                  {computed.vacancyChart
                    .filter((d) => d.name !== 'Approved')
                    .map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgb(var(--surface))',
                    borderColor: 'rgb(var(--border))',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-2 text-xs">
            {computed.vacancyChart.map((v) => (
              <div key={v.name} className="flex items-center justify-between rounded bg-surface-secondary/50 px-2.5 py-1.5">
                <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: v.color }} />
                  {v.name}
                </span>
                <span className="font-mono font-semibold text-foreground tabular-nums">{v.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Charts Row 2: Recruiter Workload + Revenue Comparison */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-card border border-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-heading text-base font-semibold text-foreground">Recruiter Workload</h2>
              <p className="text-xs text-muted-foreground">Active applications and assigned openings (contextual only, not a quality score).</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/resource-allocation')}
              className="text-xs font-medium text-primary hover:underline"
            >
              Allocation →
            </button>
          </div>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={computed.workloadData} margin={{ top: 5, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--border))" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'rgb(var(--muted-foreground))' }} />
                <YAxis tick={{ fontSize: 12, fill: 'rgb(var(--muted-foreground))' }} />
                <Tooltip contentStyle={{ backgroundColor: 'rgb(var(--surface))', borderColor: 'rgb(var(--border))', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="apps" name="Active Apps" fill="#753D5B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="openings" name="Assigned Openings" fill="#DD896E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-card border border-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-heading text-base font-semibold text-foreground">Recruitment Revenue vs Collections</h2>
              <p className="text-xs text-muted-foreground">Issued invoice amounts and recorded collections shown separately (INR).</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/profitability')}
              className="text-xs font-medium text-primary hover:underline"
            >
              Profitability →
            </button>
          </div>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueComparison} margin={{ top: 5, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--border))" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'rgb(var(--muted-foreground))' }} />
                <YAxis tick={{ fontSize: 11, fill: 'rgb(var(--muted-foreground))' }} tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`} />
                <Tooltip
                  formatter={(v: number) => formatINR(v * 100)}
                  contentStyle={{ backgroundColor: 'rgb(var(--surface))', borderColor: 'rgb(var(--border))', borderRadius: 8, fontSize: 12 }}
                />
                <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                  <Cell fill="#467AAB" />
                  <Cell fill="#15803D" />
                  <Cell fill="#B45309" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Operational Lists: Today's Interviews + Upcoming Joining + Pending Actions */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="rounded-card border border-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-heading text-base font-semibold text-foreground">Today&apos;s Interviews</h2>
            <button onClick={() => navigate('/interview-calendar')} className="text-xs font-medium text-primary hover:underline">
              Calendar →
            </button>
          </div>
          <div className="space-y-2.5 max-h-[290px] overflow-y-auto pr-1">
            {computed.todayInterviews.length === 0 ? (
              <p className="text-xs text-muted-foreground py-6 text-center">No interviews scheduled today.</p>
            ) : (
              computed.todayInterviews.map((iv) => {
                const can = computed.canMap.get(iv.candidateId);
                const job = computed.jobMap.get(iv.jobOpeningId);
                return (
                  <div key={iv.id} className="rounded-input border border-border/80 bg-background/60 p-3 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-foreground truncate">
                        {anonymous ? can?.anonymousId : can?.fullName ?? iv.reference}
                      </div>
                      <div className="text-xs text-muted-foreground truncate">
                        {job?.title ?? 'Job Opening'} · {iv.type}
                      </div>
                      <div className="mt-1 text-[11px] font-mono text-primary">
                        {iv.startTime}–{iv.endTime} IST
                      </div>
                    </div>
                    <StatusBadge status={iv.status} />
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="rounded-card border border-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-heading text-base font-semibold text-foreground">Upcoming Joining Calendar</h2>
            <button onClick={() => navigate('/joining-tracker')} className="text-xs font-medium text-primary hover:underline">
              Tracker →
            </button>
          </div>
          <div className="space-y-2.5 max-h-[290px] overflow-y-auto pr-1">
            {computed.upcomingJoining.slice(0, 8).map((j) => {
              const can = computed.canMap.get(j.candidateId);
              const job = computed.jobMap.get(j.jobOpeningId);
              return (
                <div key={j.id} className="rounded-input border border-border/80 bg-background/60 p-3 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-foreground truncate">
                      {anonymous ? can?.anonymousId : can?.fullName ?? j.reference}
                    </div>
                    <div className="text-xs text-muted-foreground truncate">{job?.title ?? 'Role'}</div>
                    <div className="mt-1 text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                      Planned: {formatDate(j.plannedJoiningDate)}
                    </div>
                  </div>
                  <StatusBadge status={j.status} />
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-card border border-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-heading text-base font-semibold text-foreground">Pending Actions</h2>
            <button onClick={() => navigate('/notifications')} className="text-xs font-medium text-primary hover:underline">
              All Alerts →
            </button>
          </div>
          <div className="space-y-2.5">
            {[
              { label: 'Overdue follow-up tasks', count: computed.overdueTasks, route: '/tasks', tone: 'text-amber-700' },
              { label: 'Interview feedback awaiting review', count: computed.pendingFeedback, route: '/interview-feedback', tone: 'text-violet-700' },
              { label: 'Offer approvals pending', count: computed.pendingOfferApprovals, route: '/offer-approvals', tone: 'text-primary' },
              { label: 'Overdue client invoices', count: computed.overdueInvoices, route: '/collections', tone: 'text-red-700' },
              { label: 'Agreements expiring within 20 days', count: computed.expiringAgreements, route: '/agreements', tone: 'text-blue-700' },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => navigate(item.route)}
                className="flex w-full items-center justify-between rounded-input border border-border/80 bg-background/60 px-3.5 py-2.5 text-left hover:bg-surface-secondary transition-colors"
              >
                <span className="inline-flex items-center gap-2 text-xs font-medium text-foreground">
                  <AlertCircle className={`h-4 w-4 shrink-0 ${item.tone}`} />
                  {item.label}
                </span>
                <span className={`font-mono text-sm font-bold tabular-nums ${item.tone}`}>{item.count}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
