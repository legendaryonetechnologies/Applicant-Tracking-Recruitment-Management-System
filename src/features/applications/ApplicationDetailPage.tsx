import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { transitionApplicationStage } from '@/database/workflows';
import { useAppStore } from '@/stores/useAppStore';
import { ROLES } from '@/config/roles';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { formatDateTime } from '@/utils/format';
import type { ApplicationStage } from '@/types/entities';

const ALL_STAGES: ApplicationStage[] = [
  'Applied',
  'Screening Pending',
  'Screening Recorded',
  'Submitted to Client — Demo',
  'Interview Scheduled',
  'Interview Review',
  'Assessment Pending',
  'Decision Pending',
  'Offer Pending',
  'Offer Recorded',
  'Offer Accepted',
  'Joining Pending',
  'Joined',
  'On Hold',
  'Not Selected',
  'Withdrawn',
];

export const ApplicationDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const anonymous = useAppStore((s) => s.anonymousReviewMode);
  const activeRole = useAppStore((s) => s.activeRole);
  const actorName = ROLES[activeRole].demoUserName;
  const [reason, setReason] = useState('');
  const [targetStage, setTargetStage] = useState<ApplicationStage>('Screening Recorded');

  const data = useLiveQuery(async () => {
    if (!id) return null;
    const app = await db.applications.get(id);
    if (!app) return { app: null };
    const [candidate, job, client] = await Promise.all([
      db.candidates.get(app.candidateId),
      db.jobOpenings.get(app.jobOpeningId),
      db.clients.get(app.clientId),
    ]);
    return { app, candidate, job, client };
  }, [id]);

  if (!data) return <div className="py-12 text-center text-sm text-muted-foreground">Loading application…</div>;
  if (!data.app) {
    return (
      <EmptyState
        title="Application not found"
        description="This application ID does not exist."
        action={<button onClick={() => navigate('/applications')} className="h-9 rounded-input bg-primary px-4 text-xs font-medium text-primary-foreground">Back to Applications</button>}
      />
    );
  }

  const a = data.app;
  const handleTransition = async () => {
    try {
      await transitionApplicationStage({
        applicationId: a.id,
        toStage: targetStage,
        actorName,
        reason: reason || 'Manual human-reviewed update',
      });
      toast.success(`Application moved to ${targetStage}.`);
      setReason('');
    } catch (err: any) {
      toast.error(err?.message ?? 'Stage update failed.');
    }
  };

  return (
    <div className="space-y-5">
      <button onClick={() => navigate('/applications')} className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Applications
      </button>

      <div className="rounded-card border border-border bg-surface p-5 shadow-card flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-heading text-2xl font-bold font-mono">{a.reference}</h1>
            <StatusBadge status={a.stage} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {anonymous ? data.candidate?.anonymousId : data.candidate?.fullName} → {data.job?.title} ({data.client?.companyName})
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select value={targetStage} onChange={(e) => setTargetStage(e.target.value as ApplicationStage)} className="h-9 rounded-input border border-input bg-background px-2.5 text-xs">
            {ALL_STAGES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Human review note…" className="h-9 rounded-input border border-input bg-background px-3 text-xs w-48" />
          <button onClick={handleTransition} className="h-9 rounded-input bg-primary px-3.5 text-xs font-medium text-primary-foreground hover:bg-primary-hover">
            Update Stage
          </button>
        </div>
      </div>

      <div className="rounded-card border border-border bg-surface p-5">
        <h2 className="font-heading text-base font-semibold mb-3">Stage Transition History</h2>
        <div className="space-y-2.5">
          {a.stageHistory.slice().reverse().map((h, i) => (
            <div key={i} className="flex flex-wrap items-center justify-between gap-2 rounded-input border border-border/70 bg-surface-secondary/35 px-3.5 py-2.5 text-xs">
              <div>
                <span className="font-semibold text-foreground">{h.fromStage ?? 'Created'} → {h.toStage}</span>
                {h.reason && <div className="text-muted-foreground mt-0.5">{h.reason}</div>}
              </div>
              <div className="text-right text-muted-foreground">
                <div>{h.changedBy}</div>
                <div className="font-mono text-[11px]">{formatDateTime(h.changedAt)}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
