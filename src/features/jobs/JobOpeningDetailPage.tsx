import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft } from 'lucide-react';
import { db } from '@/database/db';
import { calculateVacancyBreakdown } from '@/domain/calculations';
import { useAppStore } from '@/stores/useAppStore';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { formatDate, formatINR } from '@/utils/format';

export const JobOpeningDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const anonymous = useAppStore((s) => s.anonymousReviewMode);

  const data = useLiveQuery(async () => {
    if (!id) return null;
    const job = await db.jobOpenings.get(id);
    if (!job) return { job: null };
    const [client, offers, placements, applications, candidates] = await Promise.all([
      db.clients.get(job.clientId),
      db.offers.where('jobOpeningId').equals(id).toArray(),
      db.placements.where('jobOpeningId').equals(id).toArray(),
      db.applications.where('jobOpeningId').equals(id).toArray(),
      db.candidates.toArray(),
    ]);
    return { job, client, offers, placements, applications, canMap: new Map(candidates.map((c) => [c.id, c])) };
  }, [id]);

  if (!data) return <div className="py-12 text-center text-sm text-muted-foreground">Loading job opening…</div>;
  if (!data.job) {
    return (
      <EmptyState
        title="Job opening not found"
        description="This job opening does not exist."
        action={<button onClick={() => navigate('/job-openings')} className="h-9 rounded-input bg-primary px-4 text-xs font-medium text-primary-foreground">Back to Job Openings</button>}
      />
    );
  }

  const j = data.job;
  const vb = calculateVacancyBreakdown(j, data.offers ?? [], data.placements ?? []);

  return (
    <div className="space-y-5">
      <button onClick={() => navigate('/job-openings')} className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Job Openings
      </button>

      <div className="rounded-card border border-border bg-surface p-5 shadow-card">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-heading text-2xl font-bold">{j.title}</h1>
          <span className="font-mono text-xs text-muted-foreground">{j.reference}</span>
          <StatusBadge status={j.status} />
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          {data.client?.companyName} · {j.location} ({j.workArrangement}) · {j.employmentType}
        </p>
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Approved Vacancies', val: vb.approved, cls: 'text-foreground' },
            { label: 'Filled (Joined)', val: vb.filled, cls: 'text-emerald-700' },
            { label: 'Reserved by Offers', val: vb.reservedByOffers, cls: 'text-amber-700' },
            { label: 'Remaining Open', val: vb.remaining, cls: 'text-primary' },
          ].map((m) => (
            <div key={m.label} className="rounded-input border border-border bg-surface-secondary/40 p-3">
              <div className="text-[11px] text-muted-foreground">{m.label}</div>
              <div className={`font-heading text-2xl font-bold tabular-nums ${m.cls}`}>{m.val}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-card border border-border bg-surface p-5 space-y-3 text-xs">
          <h2 className="font-heading text-base font-semibold">Role Specification</h2>
          <p className="text-muted-foreground">{j.description}</p>
          <dl className="grid grid-cols-2 gap-y-2">
            <dt className="text-muted-foreground">Compensation Range</dt>
            <dd className="font-mono">{formatINR(j.minSalaryPaise)} – {formatINR(j.maxSalaryPaise)}</dd>
            <dt className="text-muted-foreground">Experience</dt>
            <dd>{j.minExperienceYears}–{j.maxExperienceYears} years</dd>
            <dt className="text-muted-foreground">Target Closure</dt>
            <dd>{formatDate(j.targetClosureDate)}</dd>
            <dt className="text-muted-foreground">Hiring Manager</dt>
            <dd>{j.hiringManager}</dd>
          </dl>
          <div>
            <div className="font-medium text-muted-foreground mb-1">Required Skills</div>
            <div className="flex flex-wrap gap-1.5">
              {j.requiredSkills.map((s) => (
                <span key={s} className="rounded-full bg-surface-secondary px-2.5 py-0.5 font-medium text-primary border border-border">{s}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-card border border-border bg-surface p-5 space-y-3">
          <h2 className="font-heading text-base font-semibold">Linked Applications ({data.applications?.length ?? 0})</h2>
          <div className="divide-y divide-border max-h-[300px] overflow-y-auto">
            {data.applications?.map((a) => {
              const can = data.canMap?.get(a.candidateId);
              return (
                <button key={a.id} onClick={() => navigate(`/applications/${a.id}`)} className="w-full py-2.5 flex items-center justify-between text-left hover:bg-surface-secondary/40 px-2 rounded text-xs">
                  <div>
                    <div className="font-medium">{anonymous ? can?.anonymousId : can?.fullName}</div>
                    <div className="font-mono text-muted-foreground">{a.reference} · {formatDate(a.applicationDate)}</div>
                  </div>
                  <StatusBadge status={a.stage} />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
