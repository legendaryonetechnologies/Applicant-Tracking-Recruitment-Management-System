import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { db, logActivity } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { ROLES } from '@/config/roles';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { formatDate, formatINR, getInitials } from '@/utils/format';
import type { DataUsePermissionState } from '@/types/entities';

const TABS = [
  'Profile',
  'Resumes',
  'Applications',
  'Screening',
  'Interviews',
  'Feedback',
  'Assessments',
  'Offers',
  'Placements',
] as const;

export const CandidateDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const anonymous = useAppStore((s) => s.anonymousReviewMode);
  const activeRole = useAppStore((s) => s.activeRole);
  const actorName = ROLES[activeRole].demoUserName;
  const [tab, setTab] = useState<(typeof TABS)[number]>('Profile');

  const data = useLiveQuery(async () => {
    if (!id) return null;
    const candidate = await db.candidates.get(id);
    if (!candidate) return { candidate: null };
    const [resumes, applications, screenings, interviews, feedbacks, assessments, offers, placements, jobs] =
      await Promise.all([
        db.resumes.where('candidateId').equals(id).toArray(),
        db.applications.where('candidateId').equals(id).toArray(),
        db.screenings.where('candidateId').equals(id).toArray(),
        db.interviews.where('candidateId').equals(id).toArray(),
        db.feedbacks.where('candidateId').equals(id).toArray(),
        db.assessments.where('candidateId').equals(id).toArray(),
        db.offers.where('candidateId').equals(id).toArray(),
        db.placements.where('candidateId').equals(id).toArray(),
        db.jobOpenings.toArray(),
      ]);
    return { candidate, resumes, applications, screenings, interviews, feedbacks, assessments, offers, placements, jobMap: new Map(jobs.map((j) => [j.id, j])) };
  }, [id]);

  if (!data) return <div className="py-12 text-center text-sm text-muted-foreground">Loading candidate…</div>;
  if (!data.candidate) {
    return (
      <EmptyState
        title="Candidate record not found"
        description="This candidate ID does not exist in local browser storage."
        action={<button onClick={() => navigate('/candidates')} className="h-9 rounded-input bg-primary px-4 text-xs font-medium text-primary-foreground">Back to Directory</button>}
      />
    );
  }

  const c = data.candidate;
  const displayName = anonymous ? c.anonymousId : c.fullName;

  const updatePermission = async (state: DataUsePermissionState) => {
    await db.candidates.update(c.id, {
      permissionState: state,
      profileStatus: state === 'Withdrawn' ? 'Withdrawn' : state === 'Archived' ? 'Archived' : c.profileStatus,
      updatedAt: new Date().toISOString(),
    });
    await logActivity({
      simulatedUser: actorName,
      module: 'Candidates',
      action: 'Permission Updated',
      relatedEntityType: 'Candidate',
      relatedEntityId: c.id,
      description: `Updated data-use permission for ${c.reference} to "${state}".`,
    });
    toast.success(`Permission state updated to ${state}.`);
  };

  return (
    <div className="space-y-5">
      <button onClick={() => navigate('/candidates')} className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Candidate Directory
      </button>

      {/* Header Card */}
      <div className="rounded-card border border-border bg-surface p-5 shadow-card flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-surface-secondary font-heading text-lg font-bold text-primary">
            {anonymous ? 'AR' : getInitials(c.fullName)}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-heading text-2xl font-bold text-foreground">{displayName}</h1>
              <span className="font-mono text-xs text-muted-foreground">{c.reference}</span>
              <StatusBadge status={c.profileStatus} />
              <StatusBadge status={c.permissionState} />
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{c.headline}</p>
            {!anonymous ? (
              <p className="mt-1 text-xs text-muted-foreground">
                {c.email} · {c.phone} · {c.city}
              </p>
            ) : (
              <p className="mt-1 text-xs text-violet-700 dark:text-violet-300 inline-flex items-center gap-1">
                <ShieldAlert className="h-3.5 w-3.5" /> Anonymous review active — name &amp; contact details hidden.
              </p>
            )}
          </div>
        </div>
        <div className="flex flex-col gap-1.5 shrink-0">
          <label className="text-[11px] font-medium text-muted-foreground">Data-Use Permission State</label>
          <select
            value={c.permissionState}
            onChange={(e) => updatePermission(e.target.value as DataUsePermissionState)}
            className="h-9 rounded-input border border-input bg-background px-2.5 text-xs"
          >
            {['Fictional Permission Recorded', 'Review Required', 'Restricted', 'Withdrawn', 'Archived'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto border-b border-border pb-px">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`whitespace-nowrap px-3.5 py-2 text-xs font-medium border-b-2 transition-colors ${
              tab === t ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Profile' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-card border border-border bg-surface p-5 space-y-3">
            <h2 className="font-heading text-base font-semibold">Professional Summary</h2>
            <dl className="grid grid-cols-2 gap-y-2.5 text-xs">
              <dt className="text-muted-foreground">Preferred Role</dt><dd className="font-medium">{c.preferredRole}</dd>
              <dt className="text-muted-foreground">Experience</dt><dd className="font-mono">{c.experienceYears} years</dd>
              <dt className="text-muted-foreground">Qualifications</dt><dd>{c.qualifications}</dd>
              <dt className="text-muted-foreground">Notice Period</dt><dd className="font-mono">{c.noticePeriodDays} days</dd>
              <dt className="text-muted-foreground">Work Arrangement</dt><dd>{c.preferredWorkArrangement}</dd>
              <dt className="text-muted-foreground">Expected Comp.</dt><dd className="font-mono">{formatINR(c.expectedCompensationPaise)}</dd>
              <dt className="text-muted-foreground">Source</dt><dd>{c.source}</dd>
              <dt className="text-muted-foreground">Availability Date</dt><dd>{formatDate(c.availabilityDate)}</dd>
            </dl>
            <div>
              <div className="text-xs font-medium text-muted-foreground mb-1.5">Job-Related Skills</div>
              <div className="flex flex-wrap gap-1.5">
                {c.skills.map((s) => (
                  <span key={s} className="rounded-full bg-surface-secondary px-2.5 py-0.5 text-xs font-medium text-primary border border-border">{s}</span>
                ))}
              </div>
            </div>
          </div>
          <div className="rounded-card border border-border bg-surface p-5 space-y-4">
            <div>
              <h2 className="font-heading text-base font-semibold mb-2">Employment History</h2>
              {c.employmentHistory.map((eh, i) => (
                <div key={i} className="rounded bg-surface-secondary/40 p-3 text-xs">
                  <div className="font-semibold text-foreground">{eh.title} — {eh.company}</div>
                  <div className="text-muted-foreground">{eh.duration}</div>
                  <div className="mt-1">{eh.summary}</div>
                </div>
              ))}
            </div>
            <div>
              <h2 className="font-heading text-base font-semibold mb-2">Education</h2>
              {c.educationHistory.map((ed, i) => (
                <div key={i} className="rounded bg-surface-secondary/40 p-3 text-xs">
                  <div className="font-semibold text-foreground">{ed.qualification}</div>
                  <div className="text-muted-foreground">{ed.institution} ({ed.year})</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'Applications' && (
        <div className="rounded-card border border-border bg-surface overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-secondary/60 border-b border-border">
              <tr>
                <th className="px-4 py-2.5 font-semibold text-muted-foreground">Application</th>
                <th className="px-4 py-2.5 font-semibold text-muted-foreground">Job Opening</th>
                <th className="px-4 py-2.5 font-semibold text-muted-foreground">Date</th>
                <th className="px-4 py-2.5 font-semibold text-muted-foreground">Stage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {data.applications?.map((a) => (
                <tr key={a.id} onClick={() => navigate(`/applications/${a.id}`)} className="cursor-pointer hover:bg-surface-secondary/40">
                  <td className="px-4 py-2.5 font-mono text-primary">{a.reference}</td>
                  <td className="px-4 py-2.5 font-medium">{data.jobMap?.get(a.jobOpeningId)?.title}</td>
                  <td className="px-4 py-2.5">{formatDate(a.applicationDate)}</td>
                  <td className="px-4 py-2.5"><StatusBadge status={a.stage} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'Resumes' && (
        <div className="space-y-2.5">
          {data.resumes?.map((r) => (
            <div key={r.id} className="rounded-card border border-border bg-surface p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold">{r.title}</div>
                <div className="text-xs text-muted-foreground font-mono">{r.reference} · {r.fileName} · Uploaded {formatDate(r.uploadDate)}</div>
                <div className="text-xs mt-1">{r.summary}</div>
              </div>
              <StatusBadge status={r.status} />
            </div>
          ))}
        </div>
      )}

      {tab === 'Screening' && (
        <div className="space-y-2.5">
          {data.screenings?.length === 0 ? <EmptyState title="No screening records" description="No human-reviewed screening documentation yet." /> : data.screenings?.map((s) => (
            <div key={s.id} className="rounded-card border border-border bg-surface p-4 space-y-1 text-xs">
              <div className="flex justify-between"><span className="font-mono font-semibold">{s.reference}</span><StatusBadge status={s.outcome} /></div>
              <div className="text-muted-foreground">Reviewed by {s.reviewedBy} on {formatDate(s.screeningDate)}</div>
              <div>{s.experienceEvidence}</div>
            </div>
          ))}
        </div>
      )}

      {tab === 'Interviews' && (
        <div className="space-y-2.5">
          {data.interviews?.length === 0 ? <EmptyState title="No interviews scheduled" description="No interview records linked to this candidate." /> : data.interviews?.map((iv) => (
            <div key={iv.id} className="rounded-card border border-border bg-surface p-4 flex justify-between items-center text-xs">
              <div>
                <div className="font-semibold">{iv.round} — {iv.type}</div>
                <div className="text-muted-foreground font-mono">{formatDate(iv.scheduledDate)} · {iv.startTime}–{iv.endTime} IST</div>
              </div>
              <StatusBadge status={iv.status} />
            </div>
          ))}
        </div>
      )}

      {tab === 'Feedback' && (
        <div className="space-y-2.5">
          {data.feedbacks?.length === 0 ? <EmptyState title="No feedback recorded" description="No structured interview feedback yet." /> : data.feedbacks?.map((f) => (
            <div key={f.id} className="rounded-card border border-border bg-surface p-4 text-xs space-y-1">
              <div className="flex justify-between"><span className="font-semibold">{f.interviewerName}</span><StatusBadge status={f.reviewState} /></div>
              <div>{f.recordedEvidence}</div>
              <div className="text-muted-foreground">{f.recommendedNextStep}</div>
            </div>
          ))}
        </div>
      )}

      {tab === 'Assessments' && (
        <div className="space-y-2.5">
          {data.assessments?.length === 0 ? <EmptyState title="No assessments" description="No assessment records assigned." /> : data.assessments?.map((a) => (
            <div key={a.id} className="rounded-card border border-border bg-surface p-4 flex justify-between text-xs">
              <div><div className="font-semibold">{a.title}</div><div className="text-muted-foreground">{a.category} · Due {formatDate(a.dueDate)}</div></div>
              <StatusBadge status={a.status} />
            </div>
          ))}
        </div>
      )}

      {tab === 'Offers' && (
        <div className="space-y-2.5">
          {data.offers?.length === 0 ? <EmptyState title="No offers" description="No offer records linked to this candidate." /> : data.offers?.map((o) => (
            <div key={o.id} className="rounded-card border border-border bg-surface p-4 flex justify-between items-center text-xs">
              <div>
                <div className="font-semibold">{o.positionTitle} ({o.reference})</div>
                <div className="font-mono text-primary">{formatINR(o.annualCompensationPaise)} · Valid till {formatDate(o.validityDate)}</div>
              </div>
              <StatusBadge status={o.status} />
            </div>
          ))}
        </div>
      )}

      {tab === 'Placements' && (
        <div className="space-y-2.5">
          {data.placements?.length === 0 ? <EmptyState title="No placements" description="No confirmed placements yet." /> : data.placements?.map((p) => (
            <div key={p.id} className="rounded-card border border-border bg-surface p-4 flex justify-between items-center text-xs">
              <div>
                <div className="font-semibold font-mono">{p.reference}</div>
                <div className="text-muted-foreground">Joined {formatDate(p.joiningDate)} · Guarantee ends {formatDate(p.guaranteeEndDate)}</div>
              </div>
              <StatusBadge status={p.status} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
