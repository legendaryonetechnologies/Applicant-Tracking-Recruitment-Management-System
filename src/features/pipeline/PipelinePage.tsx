import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
  type DragEndEvent,
} from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { toast } from 'sonner';
import { GripVertical, Search } from 'lucide-react';
import { db } from '@/database/db';
import { transitionApplicationStage } from '@/database/workflows';
import { useAppStore } from '@/stores/useAppStore';
import { ROLES } from '@/config/roles';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import type { ApplicationStage, Candidate, CandidateApplication, JobOpening } from '@/types/entities';

interface PipelineCol {
  id: string;
  label: string;
  targetStage: ApplicationStage;
  matchStages: ApplicationStage[];
  accent: string;
}

const PIPELINE_COLUMNS: PipelineCol[] = [
  { id: 'new', label: 'New Applications', targetStage: 'Applied', matchStages: ['Applied'], accent: 'border-t-slate-500' },
  { id: 'screening', label: 'Screening', targetStage: 'Screening Recorded', matchStages: ['Screening Pending', 'Screening Recorded'], accent: 'border-t-amber-600' },
  { id: 'submission', label: 'Candidate Submission', targetStage: 'Submitted to Client — Demo', matchStages: ['Submitted to Client — Demo'], accent: 'border-t-blue-600' },
  { id: 'interview', label: 'Interview', targetStage: 'Interview Scheduled', matchStages: ['Interview Scheduled', 'Interview Review'], accent: 'border-t-operational' },
  { id: 'assessment', label: 'Assessment', targetStage: 'Assessment Pending', matchStages: ['Assessment Pending'], accent: 'border-t-secondary' },
  { id: 'decision', label: 'Decision', targetStage: 'Decision Pending', matchStages: ['Decision Pending'], accent: 'border-t-violet-600' },
  { id: 'offer', label: 'Offer', targetStage: 'Offer Recorded', matchStages: ['Offer Pending', 'Offer Recorded', 'Offer Accepted'], accent: 'border-t-primary' },
  { id: 'joining', label: 'Joining', targetStage: 'Joined', matchStages: ['Joining Pending', 'Joined'], accent: 'border-t-emerald-600' },
];

const DraggableCard: React.FC<{
  app: CandidateApplication;
  candidate?: Candidate;
  job?: JobOpening;
  anonymous: boolean;
  onMove: (toStage: ApplicationStage) => void;
  onOpen: () => void;
}> = ({ app, candidate, job, anonymous, onMove, onOpen }) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: app.id,
  });
  const style = transform ? { transform: CSS.Translate.toString(transform) } : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`rounded-input border border-border bg-surface p-3 shadow-sm transition-shadow ${
        isDragging ? 'opacity-70 shadow-elevated z-50' : 'hover:border-primary/40'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={onOpen}
          className="text-left min-w-0 flex-1"
        >
          <div className="text-[10.5px] font-mono text-muted-foreground">{app.reference}</div>
          <div className="text-[13px] font-semibold text-foreground truncate">
            {anonymous ? candidate?.anonymousId ?? app.reference : candidate?.fullName ?? 'Candidate'}
          </div>
        </button>
        <button
          type="button"
          {...listeners}
          {...attributes}
          className="p-0.5 text-muted-foreground hover:text-foreground cursor-grab active:cursor-grabbing"
          aria-label="Drag card"
        >
          <GripVertical className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-1 text-xs text-muted-foreground truncate">{job?.title ?? 'Job Opening'}</div>
      {candidate && candidate.skills.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {candidate.skills.slice(0, 2).map((s) => (
            <span key={s} className="rounded bg-surface-secondary px-1.5 py-0.5 text-[10px] font-medium text-primary">
              {s}
            </span>
          ))}
        </div>
      )}
      <div className="mt-2.5 flex items-center justify-between gap-1.5 pt-2 border-t border-border/60">
        <StatusBadge status={app.stage} />
        <select
          aria-label="Change stage"
          value=""
          onChange={(e) => {
            if (e.target.value) onMove(e.target.value as ApplicationStage);
          }}
          className="h-6 rounded border border-input bg-background px-1 text-[10.5px] text-muted-foreground max-w-[92px]"
        >
          <option value="">Move…</option>
          {PIPELINE_COLUMNS.map((c) => (
            <option key={c.id} value={c.targetStage}>
              {c.label}
            </option>
          ))}
          <option value="Withdrawn">Withdrawn</option>
          <option value="Not Selected">Not Selected</option>
        </select>
      </div>
    </div>
  );
};

const DroppableColumn: React.FC<{
  col: PipelineCol;
  children: React.ReactNode;
  count: number;
}> = ({ col, children, count }) => {
  const { setNodeRef, isOver } = useDroppable({ id: col.id });
  return (
    <div
      ref={setNodeRef}
      className={`flex w-[268px] shrink-0 flex-col rounded-card border border-t-4 border-border ${col.accent} bg-surface-secondary/35 p-2.5 transition-colors ${
        isOver ? 'bg-surface-secondary ring-2 ring-primary/40' : ''
      }`}
    >
      <div className="flex items-center justify-between px-1 pb-2.5">
        <h3 className="text-xs font-semibold text-foreground truncate">{col.label}</h3>
        <span className="rounded-full bg-surface px-2 py-0.5 font-mono text-[11px] font-semibold text-muted-foreground border border-border tabular-nums">
          {count}
        </span>
      </div>
      <div className="flex-1 space-y-2.5 max-h-[64vh] overflow-y-auto pr-0.5">{children}</div>
    </div>
  );
};

export const PipelinePage: React.FC = () => {
  const navigate = useNavigate();
  const anonymous = useAppStore((s) => s.anonymousReviewMode);
  const activeRole = useAppStore((s) => s.activeRole);
  const actorName = ROLES[activeRole].demoUserName;

  const [jobFilter, setJobFilter] = useState('all');
  const [clientFilter, setClientFilter] = useState('all');
  const [search, setSearch] = useState('');

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const data = useLiveQuery(async () => {
    const [applications, candidates, jobs, clients] = await Promise.all([
      db.applications.toArray(),
      db.candidates.toArray(),
      db.jobOpenings.toArray(),
      db.clients.toArray(),
    ]);
    return { applications, candidates, jobs, clients };
  }, []);

  const maps = useMemo(() => {
    if (!data) return null;
    return {
      canMap: new Map(data.candidates.map((c) => [c.id, c])),
      jobMap: new Map(data.jobs.map((j) => [j.id, j])),
    };
  }, [data]);

  const filteredApps = useMemo(() => {
    if (!data || !maps) return [];
    const q = search.trim().toLowerCase();
    return data.applications.filter((a) => {
      if (jobFilter !== 'all' && a.jobOpeningId !== jobFilter) return false;
      if (clientFilter !== 'all' && a.clientId !== clientFilter) return false;
      if (q) {
        const can = maps.canMap.get(a.candidateId);
        const job = maps.jobMap.get(a.jobOpeningId);
        const nameMatch = !anonymous && (can?.fullName.toLowerCase().includes(q) ?? false);
        return (
          nameMatch ||
          a.reference.toLowerCase().includes(q) ||
          (can?.anonymousId.toLowerCase().includes(q) ?? false) ||
          (job?.title.toLowerCase().includes(q) ?? false)
        );
      }
      return true;
    });
  }, [data, maps, jobFilter, clientFilter, search, anonymous]);

  const handleMove = async (appId: string, toStage: ApplicationStage) => {
    try {
      await transitionApplicationStage({
        applicationId: appId,
        toStage,
        actorName,
        reason: 'Manual human-reviewed pipeline update',
      });
      toast.success(`Moved application to ${toStage}.`);
    } catch (err: any) {
      toast.error(err?.message ?? 'Could not transition stage.');
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const targetCol = PIPELINE_COLUMNS.find((c) => c.id === over.id);
    if (!targetCol) return;
    await handleMove(String(active.id), targetCol.targetStage);
  };

  if (!data || !maps) {
    return <div className="py-12 text-center text-sm text-muted-foreground">Loading pipeline…</div>;
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Recruitment Pipeline"
        description="Interactive Kanban board with accessible stage-change dropdowns and drag-and-drop. All transitions represent manual human review — no automated scoring or ranking."
        badge="Human-Reviewed"
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by candidate, ref, or role…"
            className="h-9 w-full rounded-input border border-input bg-surface pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={clientFilter}
          onChange={(e) => setClientFilter(e.target.value)}
          className="h-9 max-w-[200px] rounded-input border border-input bg-surface px-2.5 text-xs"
        >
          <option value="all">All Clients</option>
          {data.clients.map((c) => (
            <option key={c.id} value={c.id}>{c.companyName}</option>
          ))}
        </select>
        <select
          value={jobFilter}
          onChange={(e) => setJobFilter(e.target.value)}
          className="h-9 max-w-[210px] rounded-input border border-input bg-surface px-2.5 text-xs"
        >
          <option value="all">All Job Openings</option>
          {data.jobs.map((j) => (
            <option key={j.id} value={j.id}>{j.reference} — {j.title}</option>
          ))}
        </select>
      </div>

      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        <div className="flex gap-3 overflow-x-auto pb-4">
          {PIPELINE_COLUMNS.map((col) => {
            const colApps = filteredApps.filter((a) => col.matchStages.includes(a.stage));
            return (
              <DroppableColumn key={col.id} col={col} count={colApps.length}>
                {colApps.slice(0, 30).map((app) => (
                  <DraggableCard
                    key={app.id}
                    app={app}
                    candidate={maps.canMap.get(app.candidateId)}
                    job={maps.jobMap.get(app.jobOpeningId)}
                    anonymous={anonymous}
                    onMove={(toStage) => handleMove(app.id, toStage)}
                    onOpen={() => navigate(`/applications/${app.id}`)}
                  />
                ))}
                {colApps.length > 30 && (
                  <div className="text-center text-[11px] text-muted-foreground py-2">
                    + {colApps.length - 30} more (filter to narrow)
                  </div>
                )}
              </DroppableColumn>
            );
          })}
        </div>
      </DndContext>
    </div>
  );
};
