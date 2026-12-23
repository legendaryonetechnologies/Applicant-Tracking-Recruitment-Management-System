import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { addDays, format, startOfWeek } from 'date-fns';
import { AlertTriangle, CalendarDays, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db, logActivity, nextReference } from '@/database/db';
import { findInterviewConflicts } from '@/domain/calculations';
import { useAppStore } from '@/stores/useAppStore';
import { ROLES } from '@/config/roles';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { FormDrawer } from '@/components/common/FormDrawer';
import type { Interview, InterviewType } from '@/types/entities';
import { formatDate, nowISO, todayISO, uid } from '@/utils/format';

export const InterviewCalendarPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const anonymous = useAppStore((s) => s.anonymousReviewMode);
  const activeRole = useAppStore((s) => s.activeRole);
  const actorName = ROLES[activeRole].demoUserName;

  const [view, setView] = useState<'week' | 'day' | 'list'>('week');
  const [anchorDate, setAnchorDate] = useState(todayISO());
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [form, setForm] = useState({
    applicationId: '',
    round: 'Round 1',
    type: 'Technical Interview' as InterviewType,
    scheduledDate: todayISO(),
    startTime: '11:00',
    endTime: '11:45',
    interviewerNames: 'Senthil Kumar, Anitha Krishnan',
    locationOrMeetingPlaceholder: 'Virtual Meeting Placeholder (Demo)',
  });

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setDrawerOpen(true);
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const data = useLiveQuery(async () => {
    const [interviews, applications, candidates, jobs, clients] = await Promise.all([
      db.interviews.toArray(),
      db.applications.toArray(),
      db.candidates.toArray(),
      db.jobOpenings.toArray(),
      db.clients.toArray(),
    ]);
    return { interviews, applications, candidates, jobs, clients };
  }, []);

  const conflictPreview = useMemo(() => {
    if (!data || !form.applicationId) return null;
    const app = data.applications.find((a) => a.id === form.applicationId);
    if (!app) return null;
    return findInterviewConflicts(
      {
        id: 'new',
        candidateId: app.candidateId,
        scheduledDate: form.scheduledDate,
        startTime: form.startTime,
        endTime: form.endTime,
        interviewerNames: form.interviewerNames.split(',').map((s) => s.trim()).filter(Boolean),
      },
      data.interviews
    );
  }, [data, form]);

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data || !form.applicationId) {
      toast.error('Please select a candidate application.');
      return;
    }
    const app = data.applications.find((a) => a.id === form.applicationId);
    if (!app) return;

    if (conflictPreview?.candidateConflict || conflictPreview?.interviewerConflict) {
      toast.error('Scheduling conflict detected. Please select a non-overlapping time slot.');
      return;
    }

    const ref = await nextReference('INT');
    const ts = nowISO();
    const interview: Interview = {
      id: uid(),
      reference: ref,
      applicationId: app.id,
      candidateId: app.candidateId,
      jobOpeningId: app.jobOpeningId,
      clientId: app.clientId,
      round: form.round,
      type: form.type,
      scheduledDate: form.scheduledDate,
      startTime: form.startTime,
      endTime: form.endTime,
      timezone: 'Asia/Kolkata',
      interviewerNames: form.interviewerNames.split(',').map((s) => s.trim()).filter(Boolean),
      coordinatorId: app.assignedRecruiterId,
      locationOrMeetingPlaceholder: form.locationOrMeetingPlaceholder,
      candidateAvailability: 'Confirmed',
      status: 'Scheduled',
      notes: 'Simulated local interview schedule.',
      createdAt: ts,
      updatedAt: ts,
    };

    await db.interviews.add(interview);
    await logActivity({
      simulatedUser: actorName,
      module: 'Interviews',
      action: 'Scheduled',
      relatedEntityType: 'Interview',
      relatedEntityId: interview.id,
      description: `Scheduled ${interview.reference} on ${interview.scheduledDate} (${interview.startTime}–${interview.endTime}).`,
    });
    toast.success(`Interview ${interview.reference} scheduled.`);
    setDrawerOpen(false);
  };

  if (!data) return <div className="py-12 text-center text-sm text-muted-foreground">Loading interview calendar…</div>;

  const canMap = new Map(data.candidates.map((c) => [c.id, c]));
  const jobMap = new Map(data.jobs.map((j) => [j.id, j]));
  const weekStart = startOfWeek(new Date(anchorDate), { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => format(addDays(weekStart, i), 'yyyy-MM-dd'));

  const dayInterviews = data.interviews
    .filter((iv) => iv.scheduledDate === anchorDate)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Interview Calendar"
        description="Coordinate simulated interview schedules with automatic candidate and interviewer overlap detection. No external video links or calendar invites are sent."
        badge="Conflict Validation"
        actions={
          <>
            <input
              type="date"
              value={anchorDate}
              onChange={(e) => setAnchorDate(e.target.value)}
              className="h-9 rounded-input border border-input bg-surface px-2.5 text-xs"
            />
            <div className="inline-flex rounded-input border border-border bg-surface p-0.5 text-xs">
              {(['day', 'week', 'list'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setView(v)}
                  className={`rounded px-3 py-1.5 font-medium capitalize transition-colors ${
                    view === v ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-input bg-primary px-3.5 text-xs font-medium text-primary-foreground hover:bg-primary-hover"
            >
              <Plus className="h-3.5 w-3.5" />
              Schedule Interview
            </button>
          </>
        }
      />

      {view === 'week' && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-7">
          {weekDays.map((day) => {
            const list = data.interviews
              .filter((iv) => iv.scheduledDate === day)
              .sort((a, b) => a.startTime.localeCompare(b.startTime));
            const isToday = day === todayISO();
            return (
              <div
                key={day}
                className={`rounded-card border p-2.5 min-h-[240px] ${
                  isToday ? 'border-primary bg-surface-secondary/40' : 'border-border bg-surface'
                }`}
              >
                <div className="flex items-center justify-between border-b border-border pb-2 mb-2">
                  <span className="text-xs font-semibold text-foreground">{format(new Date(day), 'EEE, dd MMM')}</span>
                  <span className="font-mono text-[10px] text-muted-foreground">{list.length}</span>
                </div>
                <div className="space-y-2">
                  {list.map((iv) => {
                    const can = canMap.get(iv.candidateId);
                    const job = jobMap.get(iv.jobOpeningId);
                    return (
                      <div key={iv.id} className="rounded border border-border/80 bg-background p-2 text-[11px]">
                        <div className="font-mono text-primary font-semibold">{iv.startTime}–{iv.endTime}</div>
                        <div className="font-medium text-foreground truncate">
                          {anonymous ? can?.anonymousId : can?.fullName ?? iv.reference}
                        </div>
                        <div className="text-muted-foreground truncate">{job?.title}</div>
                      </div>
                    );
                  })}
                  {list.length === 0 && (
                    <div className="text-[11px] text-muted-foreground text-center py-6">Open</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {view === 'day' && (
        <div className="rounded-card border border-border bg-surface p-5 space-y-3">
          <div className="flex items-center gap-2 font-heading font-semibold text-foreground">
            <CalendarDays className="h-4 w-4 text-primary" />
            {formatDate(anchorDate, 'EEEE, dd MMMM yyyy')} ({dayInterviews.length} interviews)
          </div>
          {dayInterviews.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">No interviews scheduled on this day.</p>
          ) : (
            <div className="divide-y divide-border">
              {dayInterviews.map((iv) => {
                const can = canMap.get(iv.candidateId);
                const job = jobMap.get(iv.jobOpeningId);
                return (
                  <div key={iv.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-foreground">
                        {anonymous ? can?.anonymousId : can?.fullName} — {job?.title}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {iv.reference} · {iv.round} ({iv.type}) · Panel: {iv.interviewerNames.join(', ')}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-medium text-primary">{iv.startTime}–{iv.endTime} IST</span>
                      <StatusBadge status={iv.status} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {view === 'list' && (
        <div className="rounded-card border border-border bg-surface overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-secondary/70 border-b border-border">
              <tr>
                <th className="px-4 py-2.5 font-semibold text-muted-foreground">Ref</th>
                <th className="px-4 py-2.5 font-semibold text-muted-foreground">Date &amp; Time</th>
                <th className="px-4 py-2.5 font-semibold text-muted-foreground">Candidate</th>
                <th className="px-4 py-2.5 font-semibold text-muted-foreground">Job Opening</th>
                <th className="px-4 py-2.5 font-semibold text-muted-foreground">Type</th>
                <th className="px-4 py-2.5 font-semibold text-muted-foreground">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {data.interviews
                .slice()
                .sort((a, b) => b.scheduledDate.localeCompare(a.scheduledDate))
                .slice(0, 60)
                .map((iv) => {
                  const can = canMap.get(iv.candidateId);
                  const job = jobMap.get(iv.jobOpeningId);
                  return (
                    <tr key={iv.id} className="hover:bg-surface-secondary/40">
                      <td className="px-4 py-2.5 font-mono">{iv.reference}</td>
                      <td className="px-4 py-2.5 font-mono">{formatDate(iv.scheduledDate)} · {iv.startTime}</td>
                      <td className="px-4 py-2.5 font-medium">{anonymous ? can?.anonymousId : can?.fullName}</td>
                      <td className="px-4 py-2.5">{job?.title}</td>
                      <td className="px-4 py-2.5">{iv.type}</td>
                      <td className="px-4 py-2.5"><StatusBadge status={iv.status} /></td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      )}

      <FormDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        title="Schedule Demonstration Interview"
        description="Checks candidate and interviewer overlap before saving."
      >
        <form onSubmit={handleSchedule} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium">Candidate Application *</label>
            <select
              value={form.applicationId}
              onChange={(e) => setForm((p) => ({ ...p, applicationId: e.target.value }))}
              className="h-9 w-full rounded-input border border-input bg-background px-2.5 text-sm"
            >
              <option value="">Select application…</option>
              {data.applications.slice(0, 120).map((a) => {
                const can = canMap.get(a.candidateId);
                return (
                  <option key={a.id} value={a.id}>
                    {a.reference} — {anonymous ? can?.anonymousId : can?.fullName} ({a.stage})
                  </option>
                );
              })}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Round</label>
              <input value={form.round} onChange={(e) => setForm((p) => ({ ...p, round: e.target.value }))} className="h-9 w-full rounded-input border border-input bg-background px-3 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Type</label>
              <select value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value as InterviewType }))} className="h-9 w-full rounded-input border border-input bg-background px-2.5 text-sm">
                {['Initial Discussion', 'Technical Interview', 'Role-Based Interview', 'Hiring Manager Interview', 'HR Discussion', 'Assessment Review', 'Final Interview'].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Date</label>
              <input type="date" value={form.scheduledDate} onChange={(e) => setForm((p) => ({ ...p, scheduledDate: e.target.value }))} className="h-9 w-full rounded-input border border-input bg-background px-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Start</label>
              <input type="time" value={form.startTime} onChange={(e) => setForm((p) => ({ ...p, startTime: e.target.value }))} className="h-9 w-full rounded-input border border-input bg-background px-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">End</label>
              <input type="time" value={form.endTime} onChange={(e) => setForm((p) => ({ ...p, endTime: e.target.value }))} className="h-9 w-full rounded-input border border-input bg-background px-2 text-sm" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Interviewers (comma-separated)</label>
            <input value={form.interviewerNames} onChange={(e) => setForm((p) => ({ ...p, interviewerNames: e.target.value }))} className="h-9 w-full rounded-input border border-input bg-background px-3 text-sm" />
          </div>
          {(conflictPreview?.candidateConflict || conflictPreview?.interviewerConflict) && (
            <div className="flex items-start gap-2 rounded-input border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                {conflictPreview.candidateConflict && (
                  <div>Candidate conflict with {conflictPreview.candidateConflict.reference} ({conflictPreview.candidateConflict.startTime}–{conflictPreview.candidateConflict.endTime}).</div>
                )}
                {conflictPreview.interviewerConflict && (
                  <div>Interviewer conflict with {conflictPreview.interviewerConflict.reference} ({conflictPreview.interviewerConflict.startTime}–{conflictPreview.interviewerConflict.endTime}).</div>
                )}
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <button type="button" onClick={() => setDrawerOpen(false)} className="h-9 rounded-input border border-border px-4 text-sm">Cancel</button>
            <button type="submit" className="h-9 rounded-input bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
              Save Interview
            </button>
          </div>
        </form>
      </FormDrawer>
    </div>
  );
};
