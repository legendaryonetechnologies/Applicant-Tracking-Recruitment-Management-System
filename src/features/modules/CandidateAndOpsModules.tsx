import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { db, logActivity, nextReference } from '@/database/db';
import {
  confirmJoiningAndCreatePlacement,
  createCandidateApplication,
  generateInvoiceFromPlacement,
  recordClientPayment,
} from '@/database/workflows';
import { calculateInvoiceOutstandingPaise, getAgingBucket } from '@/domain/calculations';
import { useAppStore } from '@/stores/useAppStore';
import { ROLES } from '@/config/roles';
import { CrudModulePage } from '@/components/common/CrudModulePage';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, formatDateTime, formatINR, nowISO, todayISO, uid } from '@/utils/format';

function useActor() {
  const role = useAppStore((s) => s.activeRole);
  return ROLES[role].demoUserName;
}

export const CandidatesPage: React.FC = () => {
  const navigate = useNavigate();
  const anonymous = useAppStore((s) => s.anonymousReviewMode);
  const actor = useActor();
  const data = useLiveQuery(() => db.candidates.toArray(), []) ?? [];
  return (
    <CrudModulePage
      title="Candidate Directory"
      description="Fictional candidate profiles separate from individual job applications. Toggle Anonymous Review in the header to mask names and contact details."
      data={data}
      exportFilename="leo-candidates"
      statusFilterKey="permissionState"
      statusFilterOptions={['Fictional Permission Recorded', 'Review Required', 'Restricted', 'Withdrawn', 'Archived']}
      createLabel="Add Candidate"
      onRowClick={(row) => navigate(`/candidates/${row.id}`)}
      formFields={[
        { name: 'fullName', label: 'Fictional Full Name', type: 'text', required: true },
        { name: 'email', label: 'Email Placeholder', type: 'email', required: true, placeholder: 'candidate@example.com' },
        { name: 'phone', label: 'Phone Placeholder', type: 'text', defaultValue: '+91 90003 00000' },
        { name: 'city', label: 'Current City', type: 'text', defaultValue: 'Coimbatore' },
        { name: 'preferredRole', label: 'Preferred Role', type: 'text', required: true },
        { name: 'experienceYears', label: 'Experience (years)', type: 'number', defaultValue: 2 },
        { name: 'skills', label: 'Job-Related Skills (comma-separated)', type: 'text', defaultValue: 'React, TypeScript' },
        { name: 'source', label: 'Source', type: 'select', options: ['Direct Application', 'Employee Referral', 'Internal Talent Pool', 'Sample Job Portal Record', 'Campus Recruitment'].map((v) => ({ value: v, label: v })) },
      ]}
      onCreate={async (v) => {
        const ref = await nextReference('CAN');
        const ts = nowISO();
        await db.candidates.add({
          id: uid(),
          reference: ref,
          fullName: v.fullName,
          anonymousId: ref.replace('LEO-CAN-', 'ANON-CAN-'),
          email: v.email,
          phone: v.phone || '+91 90003 00000',
          headline: `${v.preferredRole} · ${v.experienceYears || 0} yrs experience`,
          city: v.city || 'Coimbatore',
          preferredLocations: [v.city || 'Coimbatore'],
          qualifications: 'Relevant qualification (Demo)',
          employmentHistory: [],
          educationHistory: [],
          skills: String(v.skills || '').split(',').map((s) => s.trim()).filter(Boolean),
          experienceYears: Number(v.experienceYears) || 0,
          preferredRole: v.preferredRole,
          noticePeriodDays: 30,
          availabilityDate: todayISO(),
          preferredEmploymentType: 'Full-Time',
          preferredWorkArrangement: 'Hybrid',
          portfolioPlaceholder: 'https://portfolio.example.com',
          source: v.source || 'Direct Application',
          permissionState: 'Fictional Permission Recorded',
          assignedRecruiterId: 'rec-00001',
          profileStatus: 'Active',
          notes: '',
          createdAt: ts,
          updatedAt: ts,
        });
        await logActivity({ simulatedUser: actor, module: 'Candidates', action: 'Created', relatedEntityType: 'Candidate', description: `Added fictional candidate ${ref}.` });
      }}
      columns={[
        { accessorKey: 'reference', header: 'ID', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        {
          id: 'name',
          header: 'Candidate',
          accessorFn: (row) => (anonymous ? row.anonymousId : row.fullName),
          cell: (i) => <span className="font-semibold text-primary">{String(i.getValue())}</span>,
        },
        { accessorKey: 'preferredRole', header: 'Preferred Role' },
        { accessorKey: 'city', header: 'City' },
        { accessorKey: 'experienceYears', header: 'Exp.', cell: (i) => `${String(i.getValue())}y` },
        { accessorKey: 'profileStatus', header: 'Profile', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
        { accessorKey: 'permissionState', header: 'Permission', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
      ]}
    />
  );
};

export const ApplicationsPage: React.FC = () => {
  const navigate = useNavigate();
  const anonymous = useAppStore((s) => s.anonymousReviewMode);
  const actor = useActor();
  const raw = useLiveQuery(async () => {
    const [apps, cands, jobs] = await Promise.all([
      db.applications.toArray(),
      db.candidates.toArray(),
      db.jobOpenings.toArray(),
    ]);
    return { apps, cands, jobs };
  }, []);
  const canMap = new Map((raw?.cands ?? []).map((c) => [c.id, c]));
  const jobMap = new Map((raw?.jobs ?? []).map((j) => [j.id, j]));

  return (
    <CrudModulePage
      title="Candidate Applications"
      description="Individual applications linked separately from candidate profiles. Duplicate [candidate + job] applications are prevented."
      data={raw?.apps ?? []}
      exportFilename="leo-applications"
      statusFilterKey="stage"
      statusFilterOptions={['Applied', 'Screening Pending', 'Screening Recorded', 'Submitted to Client — Demo', 'Interview Scheduled', 'Interview Review', 'Assessment Pending', 'Decision Pending', 'Offer Recorded', 'Offer Accepted', 'Joined', 'Not Selected', 'Withdrawn']}
      createLabel="Create Application"
      onRowClick={(row) => navigate(`/applications/${row.id}`)}
      formFields={[
        { name: 'candidateId', label: 'Candidate', type: 'select', options: (raw?.cands ?? []).slice(0, 80).map((c) => ({ value: c.id, label: `${c.reference} — ${anonymous ? c.anonymousId : c.fullName}` })) },
        { name: 'jobOpeningId', label: 'Job Opening', type: 'select', options: (raw?.jobs ?? []).map((j) => ({ value: j.id, label: `${j.reference} — ${j.title}` })) },
        { name: 'notes', label: 'Notes', type: 'textarea' },
      ]}
      onCreate={async (v) => {
        await createCandidateApplication({
          candidateId: v.candidateId,
          jobOpeningId: v.jobOpeningId,
          assignedRecruiterId: 'rec-00001',
          actorName: actor,
          notes: v.notes,
        });
      }}
      columns={[
        { accessorKey: 'reference', header: 'App Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        {
          accessorKey: 'candidateId',
          header: 'Candidate',
          cell: (i) => {
            const c = canMap.get(String(i.getValue()));
            return <span className="font-medium text-primary">{anonymous ? c?.anonymousId : c?.fullName ?? '—'}</span>;
          },
        },
        { accessorKey: 'jobOpeningId', header: 'Job Opening', cell: (i) => jobMap.get(String(i.getValue()))?.title ?? '—' },
        { accessorKey: 'source', header: 'Source' },
        { accessorKey: 'applicationDate', header: 'Applied', cell: (i) => formatDate(String(i.getValue())) },
        { accessorKey: 'stage', header: 'Stage', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
      ]}
    />
  );
};

export const TalentPoolsPage: React.FC = () => {
  const data = useLiveQuery(() => db.talentPools.toArray(), []) ?? [];
  return (
    <CrudModulePage
      title="Talent Pools"
      description="Manually curated skill-based candidate pools honoring recorded withdrawal and data-use restrictions."
      data={data}
      exportFilename="leo-talent-pools"
      columns={[
        { accessorKey: 'reference', header: 'Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'name', header: 'Pool Name', cell: (i) => <span className="font-semibold">{String(i.getValue())}</span> },
        { id: 'count', header: 'Members', accessorFn: (r) => r.memberCandidateIds.length, cell: (i) => <span className="font-mono">{String(i.getValue())}</span> },
        { accessorKey: 'lastReviewDate', header: 'Last Review', cell: (i) => formatDate(String(i.getValue())) },
        { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
      ]}
    />
  );
};

export const ResumesPage: React.FC = () => {
  const data = useLiveQuery(() => db.resumes.toArray(), []) ?? [];
  return (
    <CrudModulePage
      title="Resume Library"
      description="Versioned fictional resume records with no automated candidate suitability scoring or protected-trait inference."
      data={data}
      exportFilename="leo-resumes"
      statusFilterKey="status"
      statusFilterOptions={['Active', 'Superseded', 'Archived']}
      columns={[
        { accessorKey: 'reference', header: 'Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'title', header: 'Resume Title', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
        { accessorKey: 'version', header: 'Ver.', cell: (i) => <span className="font-mono">{String(i.getValue())}</span> },
        { accessorKey: 'fileType', header: 'Type' },
        { accessorKey: 'uploadDate', header: 'Uploaded', cell: (i) => formatDate(String(i.getValue())) },
        { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
      ]}
    />
  );
};

export const CandidateSourcesPage: React.FC = () => {
  const data = useLiveQuery(() => db.sourceRecords.toArray(), []) ?? [];
  return (
    <CrudModulePage
      title="Candidate Sources"
      description="Track fictional candidate acquisition origins separately from application counts."
      data={data}
      exportFilename="leo-candidate-sources"
      statusFilterKey="sourceCategory"
      statusFilterOptions={['Direct Application', 'Employee Referral', 'Client Referral', 'Internal Talent Pool', 'Recruitment Partner', 'Sample Job Portal Record', 'Campus Recruitment', 'Career Event']}
      columns={[
        { accessorKey: 'reference', header: 'Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'sourceCategory', header: 'Source Category' },
        { accessorKey: 'sourceReference', header: 'Source Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'recordedDate', header: 'Recorded', cell: (i) => formatDate(String(i.getValue())) },
        { accessorKey: 'permissionState', header: 'Permission', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
      ]}
    />
  );
};

export const ScreeningPage: React.FC = () => {
  const data = useLiveQuery(() => db.screenings.toArray(), []) ?? [];
  return (
    <CrudModulePage
      title="Screening Records"
      description="Structured human-reviewed initial screening documentation using job-related evidence checklists."
      data={data}
      exportFilename="leo-screening-records"
      statusFilterKey="outcome"
      statusFilterOptions={['Review Pending', 'Further Information Required', 'Proceed to Interview', 'Hold', 'Not Selected — Recorded Decision']}
      columns={[
        { accessorKey: 'reference', header: 'Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'reviewedBy', header: 'Reviewer' },
        { accessorKey: 'skillReviewStatus', header: 'Checklist', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
        { accessorKey: 'screeningDate', header: 'Date', cell: (i) => formatDate(String(i.getValue())) },
        { accessorKey: 'outcome', header: 'Outcome', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
      ]}
    />
  );
};

export const SubmissionsPage: React.FC = () => {
  const data = useLiveQuery(() => db.submissions.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const cliMap = new Map(clients.map((c) => [c.id, c.companyName]));
  return (
    <CrudModulePage
      title="Candidate Submissions"
      description="Simulated agency candidate submissions recorded locally only — no external emails or resumes are transmitted."
      data={data}
      exportFilename="leo-submissions"
      statusFilterKey="status"
      statusFilterOptions={['Draft', 'Review Pending', 'Ready for Submission', 'Submitted — Demo Record', 'Client Review', 'Interview Requested', 'Not Proceeding', 'Withdrawn']}
      columns={[
        { accessorKey: 'reference', header: 'Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'clientId', header: 'Client', cell: (i) => cliMap.get(String(i.getValue())) ?? '—' },
        { accessorKey: 'submittedDate', header: 'Submitted', cell: (i) => formatDate(String(i.getValue())) },
        { accessorKey: 'nextFollowUp', header: 'Follow-up', cell: (i) => formatDate(String(i.getValue())) },
        { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
      ]}
    />
  );
};

export const InterviewPanelsPage: React.FC = () => {
  const data = useLiveQuery(() => db.interviewPanels.toArray(), []) ?? [];
  return (
    <CrudModulePage
      title="Interview Panels"
      description="Reusable demonstration interview panel configurations and availability windows."
      data={data}
      exportFilename="leo-interview-panels"
      columns={[
        { accessorKey: 'reference', header: 'Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'name', header: 'Panel Name', cell: (i) => <span className="font-semibold">{String(i.getValue())}</span> },
        { accessorKey: 'department', header: 'Department' },
        { id: 'members', header: 'Interviewers', accessorFn: (r) => r.interviewerNames.join(', ') },
        { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
      ]}
    />
  );
};

export const InterviewFeedbackPage: React.FC = () => {
  const data = useLiveQuery(() => db.feedbacks.toArray(), []) ?? [];
  return (
    <CrudModulePage
      title="Interview Feedback"
      description="Structured human-entered evidence notes linked to original interviewers — no automated hiring decisions."
      data={data}
      exportFilename="leo-interview-feedback"
      statusFilterKey="reviewState"
      statusFilterOptions={['Draft', 'Submitted', 'Clarification Requested', 'Reviewed']}
      columns={[
        { accessorKey: 'reference', header: 'Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'interviewerName', header: 'Interviewer' },
        { accessorKey: 'interviewDate', header: 'Interview Date', cell: (i) => formatDate(String(i.getValue())) },
        { accessorKey: 'recommendedNextStep', header: 'Next Step' },
        { accessorKey: 'reviewState', header: 'State', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
      ]}
    />
  );
};

export const AssessmentsPage: React.FC = () => {
  const data = useLiveQuery(() => db.assessments.toArray(), []) ?? [];
  return (
    <CrudModulePage
      title="Assessment Records"
      description="Administrative work sample and exercise tracker without biometric, personality, or automated suitability scoring."
      data={data}
      exportFilename="leo-assessments"
      statusFilterKey="status"
      statusFilterOptions={['Planned', 'Assigned — Demo Record', 'Submission Recorded', 'Review Pending', 'Reviewed', 'Cancelled']}
      columns={[
        { accessorKey: 'reference', header: 'Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'title', header: 'Assessment Title', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
        { accessorKey: 'category', header: 'Category' },
        { accessorKey: 'dueDate', header: 'Due Date', cell: (i) => formatDate(String(i.getValue())) },
        { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
      ]}
    />
  );
};

export const HiringDecisionsPage: React.FC = () => {
  const data = useLiveQuery(() => db.hiringDecisions.toArray(), []) ?? [];
  return (
    <CrudModulePage
      title="Hiring Decisions"
      description="Mandatory human-reviewed hiring decision workspace recording designated reviewer identity and job-related explanations."
      data={data}
      exportFilename="leo-hiring-decisions"
      statusFilterKey="decisionState"
      statusFilterOptions={['Review Pending', 'Further Discussion Required', 'Proceed to Offer Review', 'On Hold', 'Not Selected', 'Withdrawn']}
      columns={[
        { accessorKey: 'reference', header: 'Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'reviewerName', header: 'Reviewer' },
        { accessorKey: 'reviewerRole', header: 'Role' },
        { accessorKey: 'decisionDate', header: 'Date', cell: (i) => formatDate(String(i.getValue())) },
        { accessorKey: 'anonymousReviewUsed', header: 'Anon Review', cell: (i) => (i.getValue() ? 'Yes' : 'No') },
        { accessorKey: 'decisionState', header: 'Decision', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
      ]}
    />
  );
};

export const OfferApprovalsPage: React.FC = () => {
  const data = useLiveQuery(() => db.offerApprovals.toArray(), []) ?? [];
  const actor = useActor();
  return (
    <CrudModulePage
      title="Offer Approvals"
      description="Internal approval workflow required before generating demonstration offer documents."
      data={data}
      exportFilename="leo-offer-approvals"
      statusFilterKey="status"
      statusFilterOptions={['Draft', 'Submitted', 'Review Pending', 'Approved', 'Rejected', 'Revision Required', 'Cancelled']}
      columns={[
        { accessorKey: 'reference', header: 'Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'positionTitle', header: 'Position' },
        { accessorKey: 'proposedAnnualCompensationPaise', header: 'Proposed Comp.', cell: (i) => <span className="font-mono tabular-nums">{formatINR(Number(i.getValue()))}</span> },
        { accessorKey: 'assignedApprover', header: 'Approver' },
        { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
        {
          id: 'act',
          header: 'Action',
          cell: ({ row }) =>
            row.original.status === 'Review Pending' ? (
              <button
                type="button"
                onClick={async (e) => {
                  e.stopPropagation();
                  await db.offerApprovals.update(row.original.id, { status: 'Approved', approvedAt: nowISO() });
                  await logActivity({ simulatedUser: actor, module: 'Offers', action: 'Approved', relatedEntityType: 'OfferApproval', relatedEntityId: row.original.id, description: `Approved ${row.original.reference}.` });
                  toast.success(`Approved ${row.original.reference}.`);
                }}
                className="rounded border border-emerald-300 bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-800 hover:bg-emerald-600 hover:text-white"
              >
                Approve
              </button>
            ) : null,
        },
      ]}
    />
  );
};

export const OffersPage: React.FC = () => {
  const data = useLiveQuery(() => db.offers.toArray(), []) ?? [];
  return (
    <CrudModulePage
      title="Offer Management"
      description="Demonstration offer records preserving historical versions and vacancy reservations (no real employment offers sent)."
      data={data}
      exportFilename="leo-offers"
      statusFilterKey="status"
      statusFilterOptions={['Draft', 'Approval Pending', 'Approved', 'Issued — Demo Record', 'Negotiation', 'Recorded Accepted', 'Recorded Declined', 'Expired', 'Withdrawn', 'Joined']}
      columns={[
        { accessorKey: 'reference', header: 'Offer Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'positionTitle', header: 'Position', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
        { accessorKey: 'annualCompensationPaise', header: 'Annual Comp.', cell: (i) => <span className="font-mono tabular-nums">{formatINR(Number(i.getValue()))}</span> },
        { accessorKey: 'proposedJoiningDate', header: 'Proposed Joining', cell: (i) => formatDate(String(i.getValue())) },
        { accessorKey: 'reservesVacancy', header: 'Reserves Slot', cell: (i) => (i.getValue() ? 'Yes' : 'No') },
        { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
      ]}
    />
  );
};

export const OfferNegotiationsPage: React.FC = () => {
  const data = useLiveQuery(() => db.offerNegotiations.toArray(), []) ?? [];
  return (
    <CrudModulePage
      title="Offer Negotiations"
      description="Compensation and joining-date revision history linked to preserved offer versions."
      data={data}
      exportFilename="leo-offer-negotiations"
      statusFilterKey="status"
      statusFilterOptions={['Requested', 'Under Review', 'Revision Prepared', 'Approved', 'Rejected', 'Closed']}
      columns={[
        { accessorKey: 'reference', header: 'Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'requestedChange', header: 'Requested Change' },
        { accessorKey: 'proposedRevisionPaise', header: 'Proposed Comp.', cell: (i) => <span className="font-mono">{formatINR(Number(i.getValue()))}</span> },
        { accessorKey: 'reviewerName', header: 'Reviewer' },
        { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
      ]}
    />
  );
};

export const JoiningTrackerPage: React.FC = () => {
  const data = useLiveQuery(() => db.joiningRecords.toArray(), []) ?? [];
  const actor = useActor();
  return (
    <CrudModulePage
      title="Joining Tracker"
      description="Pre-joining coordination workspace. Confirming joining transactionally fills the vacancy, creates a Placement, and sets billing eligibility (duplicate prevention enabled)."
      data={data}
      exportFilename="leo-joining-tracker"
      statusFilterKey="status"
      statusFilterOptions={['Joining Planned', 'Documents Pending', 'Confirmation Pending', 'Rescheduled', 'Recorded Joined', 'No-Show Recorded', 'Withdrawn', 'Cancelled']}
      columns={[
        { accessorKey: 'reference', header: 'Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'plannedJoiningDate', header: 'Planned Date', cell: (i) => formatDate(String(i.getValue())) },
        { accessorKey: 'clientCoordinator', header: 'Coordinator' },
        { id: 'checklist', header: 'Checklist', accessorFn: (r) => `${r.checklistCompletedCount}/${r.checklistTotalCount}` },
        { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
        {
          id: 'act',
          header: 'Action',
          cell: ({ row }) =>
            row.original.status !== 'Recorded Joined' ? (
              <button
                type="button"
                onClick={async (e) => {
                  e.stopPropagation();
                  try {
                    const plc = await confirmJoiningAndCreatePlacement(row.original.id, todayISO(), actor);
                    toast.success(`Joining confirmed — placement ${plc.reference} created.`);
                  } catch (err: any) {
                    toast.error(err?.message);
                  }
                }}
                className="rounded border border-emerald-300 bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-800 hover:bg-emerald-600 hover:text-white"
              >
                Confirm Joined
              </button>
            ) : (
              <span className="text-[11px] text-emerald-700 font-medium">Placed</span>
            ),
        },
      ]}
    />
  );
};

export const OnboardingPage: React.FC = () => {
  const data = useLiveQuery(() => db.onboardingRecords.toArray(), []) ?? [];
  return (
    <CrudModulePage
      title="Candidate Onboarding"
      description="Fictional onboarding documentation checklists — no real identity, bank, or employment documents collected."
      data={data}
      exportFilename="leo-onboarding"
      columns={[
        { accessorKey: 'reference', header: 'Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'coordinatorName', header: 'Coordinator' },
        { accessorKey: 'plannedJoiningDate', header: 'Joining Date', cell: (i) => formatDate(String(i.getValue())) },
        { id: 'progress', header: 'Checklist', accessorFn: (r) => `${r.items.filter((x) => x.completed).length}/${r.items.length} done` },
      ]}
    />
  );
};

export const PlacementsPage: React.FC = () => {
  const data = useLiveQuery(() => db.placements.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const cliMap = new Map(clients.map((c) => [c.id, c.companyName]));
  const actor = useActor();
  return (
    <CrudModulePage
      title="Placements"
      description="Confirmed placement registry with agreement fee snapshots and duplicate-proof placement invoicing."
      data={data}
      exportFilename="leo-placements"
      statusFilterKey="billingStatus"
      statusFilterOptions={['Not Eligible', 'Eligible', 'Invoiced', 'Paid', 'Credited']}
      columns={[
        { accessorKey: 'reference', header: 'Placement Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'clientId', header: 'Client', cell: (i) => cliMap.get(String(i.getValue())) ?? '—' },
        { accessorKey: 'joiningDate', header: 'Joined', cell: (i) => formatDate(String(i.getValue())) },
        { accessorKey: 'feeModelSnapshot', header: 'Fee Model' },
        { accessorKey: 'calculatedFeePaise', header: 'Fee (INR)', cell: (i) => <span className="font-mono font-semibold tabular-nums">{formatINR(Number(i.getValue()))}</span> },
        { accessorKey: 'billingStatus', header: 'Billing', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
        {
          id: 'bill',
          header: 'Invoice',
          cell: ({ row }) =>
            row.original.billingStatus === 'Eligible' ? (
              <button
                type="button"
                onClick={async (e) => {
                  e.stopPropagation();
                  try {
                    const inv = await generateInvoiceFromPlacement(row.original.id, actor);
                    toast.success(`Generated invoice ${inv.reference}.`);
                  } catch (err: any) {
                    toast.error(err?.message);
                  }
                }}
                className="rounded border border-primary/40 bg-surface-secondary px-2 py-1 text-[11px] font-medium text-primary hover:bg-primary hover:text-white"
              >
                Generate Invoice
              </button>
            ) : null,
        },
      ]}
    />
  );
};

export const ReplacementsPage: React.FC = () => {
  const data = useLiveQuery(() => db.replacements.toArray(), []) ?? [];
  return (
    <CrudModulePage
      title="Guarantee & Replacement Tracking"
      description="Track replacement review requests against recorded agreement terms. Requires explicit human review — no automatic refunds."
      data={data}
      exportFilename="leo-replacements"
      statusFilterKey="status"
      statusFilterOptions={['Guarantee Active', 'Expiring Soon', 'Expired', 'Replacement Requested', 'Eligibility Review', 'Approved Replacement', 'Replacement In Progress', 'Replacement Recorded', 'Rejected', 'Closed']}
      columns={[
        { accessorKey: 'reference', header: 'Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'reasonCategory', header: 'Reason Category' },
        { accessorKey: 'requestDate', header: 'Requested', cell: (i) => formatDate(String(i.getValue())) },
        { accessorKey: 'guaranteeEndDate', header: 'Guarantee Ends', cell: (i) => formatDate(String(i.getValue())) },
        { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
      ]}
    />
  );
};

export const RecruitersPage: React.FC = () => {
  const data = useLiveQuery(() => db.recruiters.toArray(), []) ?? [];
  return (
    <CrudModulePage
      title="Recruiters"
      description="Staff directory, specializations, working capacity, and availability."
      data={data}
      exportFilename="leo-recruiters"
      statusFilterKey="availability"
      statusFilterOptions={['Available', 'Partial', 'On Leave']}
      columns={[
        { accessorKey: 'reference', header: 'ID', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'fullName', header: 'Full Name', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
        { accessorKey: 'designation', header: 'Designation' },
        { accessorKey: 'experienceYears', header: 'Exp.', cell: (i) => `${String(i.getValue())}y` },
        { accessorKey: 'workingHoursPerWeek', header: 'Hrs/wk', cell: (i) => <span className="font-mono">{String(i.getValue())}</span> },
        { accessorKey: 'availability', header: 'Availability', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
      ]}
    />
  );
};

export const TeamsPage: React.FC = () => {
  const data = useLiveQuery(() => db.teams.toArray(), []) ?? [];
  return (
    <CrudModulePage
      title="Recruitment Teams"
      description="Practice teams supporting IT, engineering, healthcare, BFSI, campus, and bulk hiring."
      data={data}
      exportFilename="leo-teams"
      columns={[
        { accessorKey: 'reference', header: 'Team ID', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'name', header: 'Team Name', cell: (i) => <span className="font-semibold">{String(i.getValue())}</span> },
        { id: 'size', header: 'Members', accessorFn: (r) => r.memberIds.length, cell: (i) => <span className="font-mono">{String(i.getValue())}</span> },
        { accessorKey: 'workingHours', header: 'Working Hours' },
        { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
      ]}
    />
  );
};

export const TasksPage: React.FC = () => {
  const data = useLiveQuery(() => db.tasks.toArray(), []) ?? [];
  const actor = useActor();
  return (
    <CrudModulePage
      title="Recruiter Tasks"
      description="Daily coordination tasks across screening, interviews, offers, joining, and client follow-ups."
      data={data}
      exportFilename="leo-tasks"
      statusFilterKey="status"
      statusFilterOptions={['Pending', 'In Progress', 'Waiting', 'Completed', 'Rescheduled', 'Cancelled']}
      createLabel="Create Task"
      formFields={[
        { name: 'title', label: 'Task Title', type: 'text', required: true },
        { name: 'category', label: 'Category', type: 'select', options: ['Candidate Follow-up', 'Client Follow-up', 'Interview Coordination', 'Feedback Collection', 'Offer Discussion', 'Joining Confirmation', 'Invoice Follow-up'].map((v) => ({ value: v, label: v })) },
        { name: 'priority', label: 'Priority', type: 'select', options: ['Low', 'Medium', 'High', 'Urgent'].map((v) => ({ value: v, label: v })) },
        { name: 'dueDate', label: 'Due Date', type: 'date', defaultValue: todayISO(), required: true },
        { name: 'notes', label: 'Notes', type: 'textarea' },
      ]}
      onCreate={async (v) => {
        const ref = await nextReference('TSK');
        const ts = nowISO();
        await db.tasks.add({
          id: uid(),
          reference: ref,
          title: v.title,
          category: v.category,
          recruiterId: 'rec-00001',
          dueDate: v.dueDate,
          priority: v.priority,
          status: 'Pending',
          notes: v.notes || '',
          createdAt: ts,
          updatedAt: ts,
        });
        await logActivity({ simulatedUser: actor, module: 'Tasks', action: 'Created', relatedEntityType: 'Task', description: `Created task ${ref}.` });
      }}
      columns={[
        { accessorKey: 'reference', header: 'Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'title', header: 'Task', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
        { accessorKey: 'category', header: 'Category' },
        { accessorKey: 'dueDate', header: 'Due Date', cell: (i) => formatDate(String(i.getValue())) },
        { accessorKey: 'priority', header: 'Priority', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
        { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
      ]}
    />
  );
};

export const FollowUpsPage: React.FC = () => {
  const data = useLiveQuery(
    () => db.tasks.filter((t) => t.category.includes('Follow-up') || t.status !== 'Completed').toArray(),
    []
  ) ?? [];
  return (
    <CrudModulePage
      title="Follow-ups"
      description="Open candidate, client, joining, and invoice follow-up queue."
      data={data}
      exportFilename="leo-follow-ups"
      columns={[
        { accessorKey: 'reference', header: 'Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'title', header: 'Follow-up Item' },
        { accessorKey: 'category', header: 'Category' },
        { accessorKey: 'dueDate', header: 'Due', cell: (i) => formatDate(String(i.getValue())) },
        { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
      ]}
    />
  );
};

export const ResourceAllocationPage: React.FC = () => {
  const rows = useLiveQuery(async () => {
    const [recruiters, jobs, apps, tasks] = await Promise.all([
      db.recruiters.toArray(),
      db.jobOpenings.toArray(),
      db.applications.toArray(),
      db.tasks.toArray(),
    ]);
    return recruiters.map((r) => ({
      id: r.id,
      reference: r.reference,
      name: r.fullName,
      openings: jobs.filter((j) => j.assignedRecruiterIds.includes(r.id)).length,
      activeApps: apps.filter((a) => a.assignedRecruiterId === r.id && a.stage !== 'Joined' && a.stage !== 'Withdrawn').length,
      pendingTasks: tasks.filter((t) => t.recruiterId === r.id && t.status !== 'Completed').length,
      hours: r.workingHoursPerWeek,
      availability: r.availability,
    }));
  }, []) ?? [];
  return (
    <CrudModulePage
      title="Resource Allocation"
      description="Workload visibility by recruiter based on assigned openings, active applications, and weekly availability."
      data={rows}
      exportFilename="leo-resource-allocation"
      columns={[
        { accessorKey: 'reference', header: 'ID', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'name', header: 'Recruiter', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
        { accessorKey: 'openings', header: 'Openings', cell: (i) => <span className="font-mono">{String(i.getValue())}</span> },
        { accessorKey: 'activeApps', header: 'Active Apps', cell: (i) => <span className="font-mono">{String(i.getValue())}</span> },
        { accessorKey: 'pendingTasks', header: 'Open Tasks', cell: (i) => <span className="font-mono">{String(i.getValue())}</span> },
        { accessorKey: 'hours', header: 'Avail. Hrs/wk', cell: (i) => <span className="font-mono">{String(i.getValue())}</span> },
        { accessorKey: 'availability', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
      ]}
    />
  );
};

export const TimesheetsPage: React.FC = () => {
  const data = useLiveQuery(() => db.timesheets.toArray(), []) ?? [];
  return (
    <CrudModulePage
      title="Timesheets"
      description="Local recruitment activity time records used for internal cost allocation in profitability accounts."
      data={data}
      exportFilename="leo-timesheets"
      statusFilterKey="approvalState"
      statusFilterOptions={['Draft', 'Submitted', 'Approved', 'Returned']}
      columns={[
        { accessorKey: 'reference', header: 'Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'date', header: 'Date', cell: (i) => formatDate(String(i.getValue())) },
        { accessorKey: 'category', header: 'Activity' },
        { accessorKey: 'durationMinutes', header: 'Duration', cell: (i) => `${String(i.getValue())} min` },
        { accessorKey: 'billable', header: 'Billable', cell: (i) => (i.getValue() ? 'Yes' : 'No') },
        { accessorKey: 'approvalState', header: 'Approval', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
      ]}
    />
  );
};

export const RecruiterPerformancePage: React.FC = () => {
  const rows = useLiveQuery(async () => {
    const [recruiters, apps, placements, timesheets] = await Promise.all([
      db.recruiters.toArray(),
      db.applications.toArray(),
      db.placements.toArray(),
      db.timesheets.toArray(),
    ]);
    return recruiters.map((r) => ({
      id: r.id,
      reference: r.reference,
      name: r.fullName,
      managedApps: apps.filter((a) => a.assignedRecruiterId === r.id).length,
      placements: placements.filter((p) => p.recruiterId === r.id).length,
      hoursLogged: Math.round(timesheets.filter((t) => t.recruiterId === r.id && t.approvalState === 'Approved').reduce((s, t) => s + t.durationMinutes, 0) / 60),
      availability: r.availability,
    }));
  }, []) ?? [];
  return (
    <CrudModulePage
      title="Recruiter Performance"
      description="Contextual operational metrics for human review — raw activity counts are never treated as automated quality scores."
      data={rows}
      exportFilename="leo-recruiter-performance"
      columns={[
        { accessorKey: 'reference', header: 'ID', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'name', header: 'Recruiter', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
        { accessorKey: 'managedApps', header: 'Managed Apps', cell: (i) => <span className="font-mono">{String(i.getValue())}</span> },
        { accessorKey: 'placements', header: 'Placements', cell: (i) => <span className="font-mono font-semibold text-emerald-700">{String(i.getValue())}</span> },
        { accessorKey: 'hoursLogged', header: 'Approved Hrs', cell: (i) => <span className="font-mono">{String(i.getValue())}h</span> },
      ]}
    />
  );
};

export const PlacementFeesPage: React.FC = () => {
  const data = useLiveQuery(() => db.agreements.toArray(), []) ?? [];
  return (
    <CrudModulePage
      title="Placement Fee Configuration"
      description="Configured fictional fee models from active client agreement snapshots."
      data={data}
      exportFilename="leo-placement-fees"
      columns={[
        { accessorKey: 'reference', header: 'Agreement Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'feeModel', header: 'Fee Model' },
        { accessorKey: 'fixedFeePaise', header: 'Fixed Fee', cell: (i) => <span className="font-mono">{formatINR(Number(i.getValue()))}</span> },
        { accessorKey: 'feePercentage', header: '% Rate', cell: (i) => <span className="font-mono">{String(i.getValue())}%</span> },
        { accessorKey: 'billingTrigger', header: 'Billing Trigger' },
        { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
      ]}
    />
  );
};

export const InvoicesPage: React.FC = () => {
  const data = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const cliMap = new Map(clients.map((c) => [c.id, c.companyName]));
  const actor = useActor();
  return (
    <CrudModulePage
      title="Client Invoices"
      description="Placement, retainer, and recruitment project invoices stored locally (not real tax documents)."
      data={data}
      exportFilename="leo-client-invoices"
      statusFilterKey="status"
      statusFilterOptions={['Draft', 'Issued', 'Unpaid', 'Partially Paid', 'Paid', 'Overdue', 'Voided']}
      columns={[
        { accessorKey: 'reference', header: 'Invoice #', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'clientId', header: 'Client', cell: (i) => cliMap.get(String(i.getValue())) ?? '—' },
        { accessorKey: 'invoiceDate', header: 'Issued', cell: (i) => formatDate(String(i.getValue())) },
        { accessorKey: 'dueDate', header: 'Due', cell: (i) => formatDate(String(i.getValue())) },
        { accessorKey: 'totalPaise', header: 'Total', cell: (i) => <span className="font-mono tabular-nums">{formatINR(Number(i.getValue()))}</span> },
        { accessorKey: 'paidPaise', header: 'Paid', cell: (i) => <span className="font-mono tabular-nums text-emerald-700">{formatINR(Number(i.getValue()))}</span> },
        { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
        {
          id: 'pay',
          header: 'Record Payment',
          cell: ({ row }) => {
            const inv = row.original;
            const outstanding = calculateInvoiceOutstandingPaise(inv);
            if (outstanding <= 0) return null;
            return (
              <button
                type="button"
                onClick={async (e) => {
                  e.stopPropagation();
                  try {
                    const p = await recordClientPayment({
                      clientId: inv.clientId,
                      invoiceId: inv.id,
                      amountPaise: outstanding,
                      method: 'Bank Transfer',
                      transactionRef: `DEMO-${Date.now().toString().slice(-6)}`,
                      actorName: actor,
                    });
                    toast.success(`Recorded full payment ${p.reference}.`);
                  } catch (err: any) {
                    toast.error(err?.message);
                  }
                }}
                className="rounded border border-emerald-300 bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-800 hover:bg-emerald-600 hover:text-white"
              >
                Mark Paid
              </button>
            );
          },
        },
      ]}
    />
  );
};

export const PaymentsPage: React.FC = () => {
  const data = useLiveQuery(() => db.payments.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const cliMap = new Map(clients.map((c) => [c.id, c.companyName]));
  return (
    <CrudModulePage
      title="Client Payments"
      description="Recorded fictional receipts, partial payments, and advances allocated against client invoices."
      data={data}
      exportFilename="leo-client-payments"
      columns={[
        { accessorKey: 'reference', header: 'Payment Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'clientId', header: 'Client', cell: (i) => cliMap.get(String(i.getValue())) ?? '—' },
        { accessorKey: 'paymentDate', header: 'Date', cell: (i) => formatDate(String(i.getValue())) },
        { accessorKey: 'method', header: 'Method' },
        { accessorKey: 'amountPaise', header: 'Amount', cell: (i) => <span className="font-mono font-semibold text-emerald-700">{formatINR(Number(i.getValue()))}</span> },
        { accessorKey: 'transactionRef', header: 'Txn Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
      ]}
    />
  );
};

export const CollectionsPage: React.FC = () => {
  const rows = useLiveQuery(async () => {
    const [invoices, clients] = await Promise.all([db.invoices.toArray(), db.clients.toArray()]);
    const cliMap = new Map(clients.map((c) => [c.id, c.companyName]));
    return invoices
      .map((inv) => {
        const outstandingPaise = calculateInvoiceOutstandingPaise(inv);
        const aging = getAgingBucket(inv.dueDate);
        return {
          id: inv.id,
          reference: inv.reference,
          client: cliMap.get(inv.clientId) ?? '—',
          dueDate: inv.dueDate,
          totalPaise: inv.totalPaise,
          paidPaise: inv.paidPaise,
          outstandingPaise,
          overdueDays: aging.overdueDays,
          bucket: aging.bucket,
          status: inv.status,
        };
      })
      .filter((r) => r.outstandingPaise > 0);
  }, []) ?? [];
  return (
    <CrudModulePage
      title="Outstanding Collections"
      description="Accounts receivable aging workspace — no real payment reminders are sent."
      data={rows}
      exportFilename="leo-collections"
      statusFilterKey="bucket"
      statusFilterOptions={['Not Due', '1–30 Days', '31–60 Days', '61–90 Days', 'More Than 90 Days']}
      columns={[
        { accessorKey: 'reference', header: 'Invoice #', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'client', header: 'Client' },
        { accessorKey: 'dueDate', header: 'Due Date', cell: (i) => formatDate(String(i.getValue())) },
        { accessorKey: 'outstandingPaise', header: 'Balance', cell: (i) => <span className="font-mono font-bold text-red-700">{formatINR(Number(i.getValue()))}</span> },
        { accessorKey: 'overdueDays', header: 'Overdue Days', cell: (i) => <span className="font-mono">{String(i.getValue())}d</span> },
        { accessorKey: 'bucket', header: 'Aging Bucket', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
      ]}
    />
  );
};

export const ExpensesPage: React.FC = () => {
  const data = useLiveQuery(() => db.expenses.toArray(), []) ?? [];
  return (
    <CrudModulePage
      title="Recruitment Expenses"
      description="Direct recruitment costs (ads, events, vendors, travel) posted cleanly to avoid duplicating internal recruiter labour costs."
      data={data}
      exportFilename="leo-expenses"
      statusFilterKey="approvalStatus"
      statusFilterOptions={['Draft', 'Pending', 'Approved', 'Posted', 'Rejected']}
      columns={[
        { accessorKey: 'reference', header: 'Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'expenseDate', header: 'Date', cell: (i) => formatDate(String(i.getValue())) },
        { accessorKey: 'category', header: 'Category' },
        { accessorKey: 'amountPaise', header: 'Amount', cell: (i) => <span className="font-mono">{formatINR(Number(i.getValue()))}</span> },
        { accessorKey: 'receiptRef', header: 'Receipt Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'approvalStatus', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
      ]}
    />
  );
};

export const VendorsPage: React.FC = () => {
  const data = useLiveQuery(() => db.vendors.toArray(), []) ?? [];
  return (
    <CrudModulePage
      title="Vendor Management"
      description="Fictional job portal, partner, assessment, and service provider directory."
      data={data}
      exportFilename="leo-vendors"
      columns={[
        { accessorKey: 'reference', header: 'Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'name', header: 'Vendor Name', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
        { accessorKey: 'category', header: 'Category' },
        { accessorKey: 'contactPerson', header: 'Contact' },
        { accessorKey: 'paymentTermsDays', header: 'Terms', cell: (i) => `Net ${String(i.getValue())}d` },
        { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
      ]}
    />
  );
};

export const VendorPaymentsPage: React.FC = () => {
  const data = useLiveQuery(() => db.vendorPayments.toArray(), []) ?? [];
  return (
    <CrudModulePage
      title="Vendor Payments"
      description="Simulated vendor payment records linked to direct recruitment expenses."
      data={data}
      exportFilename="leo-vendor-payments"
      columns={[
        { accessorKey: 'reference', header: 'Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'paymentDate', header: 'Date', cell: (i) => formatDate(String(i.getValue())) },
        { accessorKey: 'method', header: 'Method' },
        { accessorKey: 'amountPaise', header: 'Amount', cell: (i) => <span className="font-mono">{formatINR(Number(i.getValue()))}</span> },
        { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
      ]}
    />
  );
};

export const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const data = useLiveQuery(() => db.notifications.filter((n) => !n.dismissed).toArray(), []) ?? [];
  return (
    <CrudModulePage
      title="Notifications"
      description="Local operational reminders — no emails, SMS, or WhatsApp messages are dispatched."
      data={data}
      exportFilename="leo-notifications"
      onRowClick={(r) => {
        db.notifications.update(r.id, { read: true });
        if (r.relatedRoute) navigate(r.relatedRoute);
      }}
      columns={[
        { accessorKey: 'category', header: 'Category' },
        { accessorKey: 'title', header: 'Title', cell: (i) => <span className="font-semibold">{String(i.getValue())}</span> },
        { accessorKey: 'message', header: 'Message' },
        { accessorKey: 'priority', header: 'Priority', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
        {
          accessorKey: 'read',
          header: 'State',
          cell: (i) => <StatusBadge status={i.getValue() ? 'Reviewed' : 'Pending'} />,
        },
      ]}
    />
  );
};

export const DocumentsPage: React.FC = () => {
  const data = useLiveQuery(() => db.documents.toArray(), []) ?? [];
  return (
    <CrudModulePage
      title="Documents"
      description="Centralized metadata registry for fictional local recruitment documents (proposals, agreements, resumes, offer demos, invoices)."
      data={data}
      exportFilename="leo-documents"
      columns={[
        { accessorKey: 'reference', header: 'Doc Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'title', header: 'Title', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
        { accessorKey: 'category', header: 'Category' },
        { accessorKey: 'version', header: 'Ver.', cell: (i) => <span className="font-mono">{String(i.getValue())}</span> },
        { accessorKey: 'fileName', header: 'File', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
      ]}
    />
  );
};

export const ActivityHistoryPage: React.FC = () => {
  const data = useLiveQuery(
    () => db.activityLogs.orderBy('timestamp').reverse().toArray(),
    []
  ) ?? [];
  return (
    <CrudModulePage
      title="Activity History"
      description="Local demonstration event log tracking record creation, approvals, transitions, and settings updates (not a tamper-proof audit log)."
      data={data}
      exportFilename="leo-activity-history"
      columns={[
        { accessorKey: 'timestamp', header: 'Timestamp', cell: (i) => <span className="font-mono text-xs">{formatDateTime(String(i.getValue()))}</span> },
        { accessorKey: 'simulatedUser', header: 'Simulated User' },
        { accessorKey: 'module', header: 'Module' },
        { accessorKey: 'action', header: 'Action', cell: (i) => <StatusBadge status={String(i.getValue())} tone="primary" hideDot /> },
        { accessorKey: 'description', header: 'Description' },
      ]}
    />
  );
};
