import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { db, logActivity, nextReference } from '@/database/db';
import { convertLeadToClient, convertRequisitionToJobOpening } from '@/database/workflows';
import { calculateVacancyBreakdown } from '@/domain/calculations';
import { useAppStore } from '@/stores/useAppStore';
import { ROLES } from '@/config/roles';
import { CrudModulePage } from '@/components/common/CrudModulePage';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, formatINR, nowISO, todayISO, uid } from '@/utils/format';

function useActor() {
  const role = useAppStore((s) => s.activeRole);
  return ROLES[role].demoUserName;
}

export const LeadsPage: React.FC = () => {
  const data = useLiveQuery(() => db.leads.toArray(), []) ?? [];
  const actor = useActor();
  return (
    <CrudModulePage
      title="Recruitment Leads"
      description="Agency business development CRM tracking prospective hiring clients separately from candidate records."
      data={data}
      exportFilename="leo-recruitment-leads"
      statusFilterKey="status"
      statusFilterOptions={['New', 'Contacted', 'Qualified', 'Requirements Recorded', 'Proposal Prepared', 'Negotiation', 'Won', 'Lost', 'On Hold']}
      createLabel="Add Lead"
      formFields={[
        { name: 'companyName', label: 'Company Name', type: 'text', required: true },
        { name: 'contactPerson', label: 'Contact Person', type: 'text', required: true },
        { name: 'email', label: 'Email (Demo)', type: 'email', required: true, placeholder: 'contact@example.com' },
        { name: 'phone', label: 'Phone Placeholder', type: 'text', defaultValue: '+91 90000 00000' },
        { name: 'location', label: 'Location', type: 'text', defaultValue: 'Coimbatore' },
        { name: 'potentialOpenings', label: 'Potential Openings', type: 'number', defaultValue: 3 },
        { name: 'engagementType', label: 'Engagement Type', type: 'select', options: ['Permanent Recruitment', 'Executive Search', 'Contract Staffing Coordination', 'Campus Recruitment', 'Bulk Hiring'].map((v) => ({ value: v, label: v })) },
        { name: 'urgency', label: 'Hiring Urgency', type: 'select', options: ['Low', 'Medium', 'High', 'Urgent'].map((v) => ({ value: v, label: v })) },
        { name: 'requirement', label: 'Recruitment Requirement', type: 'textarea', required: true },
      ]}
      onCreate={async (v) => {
        const ref = await nextReference('RLD');
        const ts = nowISO();
        await db.leads.add({
          id: uid(),
          reference: ref,
          companyName: v.companyName,
          contactPerson: v.contactPerson,
          phone: v.phone || '+91 90000 00000',
          email: v.email,
          industry: 'IT Company',
          location: v.location || 'Coimbatore',
          requirement: v.requirement,
          potentialOpenings: Number(v.potentialOpenings) || 1,
          urgency: v.urgency || 'Medium',
          engagementType: v.engagementType || 'Permanent Recruitment',
          estimatedValuePaise: 15000000,
          source: 'Direct Inquiry (Demo)',
          assignedExecutiveId: 'rec-00001',
          followUpDate: todayISO(),
          status: 'New',
          notes: '',
          createdAt: ts,
          updatedAt: ts,
        });
        await logActivity({ simulatedUser: actor, module: 'Leads', action: 'Created', relatedEntityType: 'Lead', description: `Created lead ${ref} (${v.companyName}).` });
      }}
      columns={[
        { accessorKey: 'reference', header: 'Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'companyName', header: 'Company Name', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
        { accessorKey: 'contactPerson', header: 'Contact' },
        { accessorKey: 'location', header: 'Location' },
        { accessorKey: 'potentialOpenings', header: 'Openings', cell: (i) => <span className="font-mono tabular-nums">{String(i.getValue())}</span> },
        { accessorKey: 'estimatedValuePaise', header: 'Est. Value', cell: (i) => <span className="font-mono tabular-nums">{formatINR(Number(i.getValue()))}</span> },
        { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
        {
          id: 'actions',
          header: 'Action',
          cell: ({ row }) => {
            const lead = row.original;
            if (lead.convertedClientId) return <span className="text-[11px] text-emerald-700 font-medium">Converted</span>;
            return (
              <button
                type="button"
                onClick={async (e) => {
                  e.stopPropagation();
                  try {
                    const cli = await convertLeadToClient(lead.id, actor);
                    toast.success(`Converted to client ${cli.reference}.`);
                  } catch (err: any) {
                    toast.error(err?.message);
                  }
                }}
                className="rounded border border-primary/40 bg-surface-secondary px-2 py-1 text-[11px] font-medium text-primary hover:bg-primary hover:text-white transition-colors"
              >
                Convert → Client
              </button>
            );
          },
        },
      ]}
    />
  );
};

export const ClientsPage: React.FC = () => {
  const navigate = useNavigate();
  const data = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const actor = useActor();
  return (
    <CrudModulePage
      title="Client Companies"
      description="Manage client organizations, payment terms, agreements, and account history. Click any row to open the full client workspace."
      data={data}
      exportFilename="leo-clients"
      statusFilterKey="agreementStatus"
      statusFilterOptions={['Active', 'Pending', 'Expired', 'None']}
      createLabel="Add Client"
      onRowClick={(row) => navigate(`/clients/${row.id}`)}
      formFields={[
        { name: 'companyName', label: 'Company Name', type: 'text', required: true },
        { name: 'industry', label: 'Industry', type: 'select', options: ['IT Company', 'Manufacturing Company', 'Healthcare Organisation', 'Logistics Company', 'Financial Services Company', 'Retail Business', 'Startup', 'Enterprise'].map((v) => ({ value: v, label: v })) },
        { name: 'contactPerson', label: 'Primary Contact', type: 'text', required: true },
        { name: 'email', label: 'Email (Demo)', type: 'email', required: true },
        { name: 'city', label: 'City', type: 'text', defaultValue: 'Coimbatore' },
        { name: 'state', label: 'State', type: 'text', defaultValue: 'Tamil Nadu' },
        { name: 'paymentTermsDays', label: 'Payment Terms (days)', type: 'number', defaultValue: 30 },
      ]}
      onCreate={async (v) => {
        const ref = await nextReference('CLI');
        const ts = nowISO();
        await db.clients.add({
          id: uid(),
          reference: ref,
          companyName: v.companyName,
          industry: v.industry,
          description: 'Fictional client record.',
          contactPerson: v.contactPerson,
          phone: '+91 44 0000 0000',
          email: v.email,
          address: v.city,
          city: v.city,
          state: v.state,
          website: 'https://example.com',
          taxReference: '33DEMO0000A1Z5',
          paymentTermsDays: Number(v.paymentTermsDays) || 30,
          accountManagerId: 'rec-00001',
          agreementStatus: 'Pending',
          branchId: 'br-00001',
          notes: '',
          createdAt: ts,
          updatedAt: ts,
        });
        await logActivity({ simulatedUser: actor, module: 'Clients', action: 'Created', relatedEntityType: 'Client', description: `Created client ${ref} (${v.companyName}).` });
      }}
      columns={[
        { accessorKey: 'reference', header: 'Client ID', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'companyName', header: 'Company Name', cell: (i) => <span className="font-semibold text-primary">{String(i.getValue())}</span> },
        { accessorKey: 'industry', header: 'Industry' },
        { accessorKey: 'city', header: 'City' },
        { accessorKey: 'contactPerson', header: 'Contact Person' },
        { accessorKey: 'paymentTermsDays', header: 'Terms', cell: (i) => `Net ${String(i.getValue())}d` },
        { accessorKey: 'agreementStatus', header: 'Agreement', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
      ]}
    />
  );
};

export const ClientContactsPage: React.FC = () => {
  const contacts = useLiveQuery(() => db.clientContacts.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const cliMap = new Map(clients.map((c) => [c.id, c.companyName]));
  return (
    <CrudModulePage
      title="Client Contacts"
      description="Authorized fictional client contacts for hiring coordination, interviews, and agreement reviews."
      data={contacts}
      exportFilename="leo-client-contacts"
      statusFilterKey="role"
      statusFilterOptions={['Human Resource Manager', 'Talent Acquisition Manager', 'Hiring Manager', 'Department Head', 'Interview Coordinator', 'Finance Contact', 'Authorized Agreement Reviewer']}
      columns={[
        { accessorKey: 'reference', header: 'Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'name', header: 'Name', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
        { accessorKey: 'clientId', header: 'Client', cell: (i) => cliMap.get(String(i.getValue())) ?? '—' },
        { accessorKey: 'role', header: 'Role' },
        { accessorKey: 'department', header: 'Department' },
        { accessorKey: 'email', header: 'Email (Demo)', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
      ]}
    />
  );
};

export const ProposalsPage: React.FC = () => {
  const proposals = useLiveQuery(() => db.proposals.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const cliMap = new Map(clients.map((c) => [c.id, c.companyName]));
  return (
    <CrudModulePage
      title="Recruitment Proposals"
      description="Commercial recruitment service proposals with configurable fictional fee models and replacement terms."
      data={proposals}
      exportFilename="leo-proposals"
      statusFilterKey="status"
      statusFilterOptions={['Draft', 'Under Review', 'Issued', 'Negotiation', 'Approved', 'Rejected', 'Expired', 'Converted']}
      columns={[
        { accessorKey: 'reference', header: 'Proposal Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'clientId', header: 'Client', cell: (i) => cliMap.get(String(i.getValue())) ?? '—' },
        { accessorKey: 'engagementType', header: 'Engagement' },
        { accessorKey: 'feeModel', header: 'Fee Model' },
        { accessorKey: 'expectedVacancyCount', header: 'Vacancies', cell: (i) => <span className="font-mono">{String(i.getValue())}</span> },
        { accessorKey: 'validityDate', header: 'Valid Until', cell: (i) => formatDate(String(i.getValue())) },
        { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
      ]}
    />
  );
};

export const AgreementsPage: React.FC = () => {
  const agreements = useLiveQuery(() => db.agreements.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const cliMap = new Map(clients.map((c) => [c.id, c.companyName]));
  return (
    <CrudModulePage
      title="Recruitment Agreements"
      description="Active and historical commercial agreement snapshots preserving fee and replacement terms used for placements."
      data={agreements}
      exportFilename="leo-agreements"
      statusFilterKey="status"
      statusFilterOptions={['Draft', 'Review Pending', 'Issued', 'Recorded Accepted', 'Active', 'Expired', 'Suspended', 'Completed', 'Cancelled']}
      columns={[
        { accessorKey: 'reference', header: 'Agreement Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'clientId', header: 'Client', cell: (i) => cliMap.get(String(i.getValue())) ?? '—' },
        { accessorKey: 'feeModel', header: 'Fee Model' },
        { accessorKey: 'billingTrigger', header: 'Billing Trigger' },
        { accessorKey: 'replacementPeriodDays', header: 'Guarantee', cell: (i) => `${String(i.getValue())}d` },
        { accessorKey: 'endDate', header: 'End Date', cell: (i) => formatDate(String(i.getValue())) },
        { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
      ]}
    />
  );
};

export const DepartmentsPage: React.FC = () => {
  const departments = useLiveQuery(() => db.departments.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const cliMap = new Map(clients.map((c) => [c.id, c.companyName]));
  return (
    <CrudModulePage
      title="Hiring Departments"
      description="Department structures linked to job requisitions and openings across fictional client accounts."
      data={departments}
      exportFilename="leo-departments"
      columns={[
        { accessorKey: 'code', header: 'Code', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'name', header: 'Department', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
        { accessorKey: 'clientId', header: 'Client', cell: (i) => cliMap.get(String(i.getValue())) ?? '—' },
        { accessorKey: 'departmentHead', header: 'Department Head' },
        { accessorKey: 'hiringManager', header: 'Hiring Manager' },
      ]}
    />
  );
};

export const RequisitionsPage: React.FC = () => {
  const data = useLiveQuery(() => db.requisitions.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const cliMap = new Map(clients.map((c) => [c.id, c.companyName]));
  const actor = useActor();
  return (
    <CrudModulePage
      title="Job Requisitions"
      description="Controlled hiring request workflow. Only approved requisitions can be converted into live job openings (duplicate prevention enabled)."
      data={data}
      exportFilename="leo-job-requisitions"
      statusFilterKey="status"
      statusFilterOptions={['Draft', 'Submitted', 'Under Review', 'Approved', 'Rejected', 'Converted to Opening', 'Cancelled']}
      columns={[
        { accessorKey: 'reference', header: 'Req Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'title', header: 'Position Title', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
        { accessorKey: 'clientId', header: 'Client', cell: (i) => cliMap.get(String(i.getValue())) ?? '—' },
        { accessorKey: 'requestedVacancies', header: 'Vacancies', cell: (i) => <span className="font-mono">{String(i.getValue())}</span> },
        { accessorKey: 'employmentType', header: 'Type' },
        { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
        {
          id: 'actions',
          header: 'Workflow',
          cell: ({ row }) => {
            const req = row.original;
            if (req.convertedJobId) return <span className="text-[11px] text-emerald-700">Opening Created</span>;
            if (req.status === 'Approved') {
              return (
                <button
                  type="button"
                  onClick={async (e) => {
                    e.stopPropagation();
                    try {
                      const job = await convertRequisitionToJobOpening(req.id, actor);
                      toast.success(`Created opening ${job.reference}.`);
                    } catch (err: any) {
                      toast.error(err?.message);
                    }
                  }}
                  className="rounded border border-primary/40 bg-surface-secondary px-2 py-1 text-[11px] font-medium text-primary hover:bg-primary hover:text-white"
                >
                  Convert → Opening
                </button>
              );
            }
            if (req.status === 'Submitted' || req.status === 'Under Review' || req.status === 'Draft') {
              return (
                <button
                  type="button"
                  onClick={async (e) => {
                    e.stopPropagation();
                    await db.requisitions.update(req.id, { status: 'Approved', approvedBy: actor, approvedAt: nowISO() });
                    await logActivity({ simulatedUser: actor, module: 'Requisitions', action: 'Approved', relatedEntityType: 'JobRequisition', relatedEntityId: req.id, description: `Approved requisition ${req.reference}.` });
                    toast.success(`Approved ${req.reference}.`);
                  }}
                  className="rounded border border-emerald-300 bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-800 hover:bg-emerald-600 hover:text-white"
                >
                  Approve
                </button>
              );
            }
            return null;
          },
        },
      ]}
    />
  );
};

export const JobOpeningsPage: React.FC = () => {
  const navigate = useNavigate();
  const data = useLiveQuery(() => db.jobOpenings.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const cliMap = new Map(clients.map((c) => [c.id, c.companyName]));
  const actor = useActor();
  return (
    <CrudModulePage
      title="Job Openings"
      description="Live role openings with approved vacancy capacity, job-related skills, and target closure dates. Click any row for the job workspace."
      data={data}
      exportFilename="leo-job-openings"
      statusFilterKey="status"
      statusFilterOptions={['Draft', 'Open', 'Sourcing', 'Interviewing', 'Offer Stage', 'On Hold', 'Partially Filled', 'Filled', 'Closed', 'Cancelled']}
      createLabel="Create Job Opening"
      onRowClick={(row) => navigate(`/job-openings/${row.id}`)}
      formFields={[
        { name: 'title', label: 'Position Title', type: 'text', required: true },
        { name: 'clientId', label: 'Client Company', type: 'select', options: clients.map((c) => ({ value: c.id, label: c.companyName })) },
        { name: 'approvedVacancies', label: 'Approved Vacancies', type: 'number', defaultValue: 2, required: true },
        { name: 'location', label: 'Location', type: 'text', defaultValue: 'Coimbatore' },
        { name: 'employmentType', label: 'Employment Type', type: 'select', options: ['Full-Time', 'Part-Time', 'Contract', 'Internship', 'Consultancy'].map((v) => ({ value: v, label: v })) },
        { name: 'workArrangement', label: 'Work Arrangement', type: 'select', options: ['On-site', 'Hybrid', 'Remote'].map((v) => ({ value: v, label: v })) },
        { name: 'skills', label: 'Required Skills (comma-separated)', type: 'text', defaultValue: 'React, TypeScript' },
        { name: 'description', label: 'Job Description', type: 'textarea', required: true },
      ]}
      onCreate={async (v) => {
        const ref = await nextReference('JOB');
        const ts = nowISO();
        await db.jobOpenings.add({
          id: uid(),
          reference: ref,
          title: v.title,
          clientId: v.clientId || clients[0]?.id || 'cli-00001',
          departmentId: 'dep-00001',
          category: 'Software Development',
          description: v.description,
          approvedVacancies: Number(v.approvedVacancies) || 1,
          cancelledVacancies: 0,
          employmentType: v.employmentType || 'Full-Time',
          workArrangement: v.workArrangement || 'Hybrid',
          location: v.location || 'Coimbatore',
          qualifications: 'Relevant degree or equivalent practical experience.',
          requiredSkills: String(v.skills || '').split(',').map((s) => s.trim()).filter(Boolean),
          preferredSkills: [],
          minExperienceYears: 1,
          maxExperienceYears: 5,
          minSalaryPaise: 30000000,
          maxSalaryPaise: 60000000,
          startDate: todayISO(),
          targetClosureDate: todayISO(),
          assignedRecruiterIds: ['rec-00001'],
          hiringManager: 'Senthil Kumar',
          interviewStages: ['Screening', 'Technical Interview', 'Hiring Manager Interview', 'HR Discussion'],
          branchId: 'br-00001',
          status: 'Open',
          createdAt: ts,
          updatedAt: ts,
        });
        await logActivity({ simulatedUser: actor, module: 'Job Openings', action: 'Created', relatedEntityType: 'JobOpening', description: `Created job opening ${ref} (${v.title}).` });
      }}
      columns={[
        { accessorKey: 'reference', header: 'Job Code', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'title', header: 'Position Title', cell: (i) => <span className="font-semibold text-primary">{String(i.getValue())}</span> },
        { accessorKey: 'clientId', header: 'Client', cell: (i) => cliMap.get(String(i.getValue())) ?? '—' },
        { accessorKey: 'location', header: 'Location' },
        { accessorKey: 'approvedVacancies', header: 'Vacancies', cell: (i) => <span className="font-mono tabular-nums">{String(i.getValue())}</span> },
        { accessorKey: 'employmentType', header: 'Type' },
        { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
      ]}
    />
  );
};

export const JDTemplatesPage: React.FC = () => {
  const data = useLiveQuery(() => db.jdTemplates.toArray(), []) ?? [];
  return (
    <CrudModulePage
      title="Job Description Templates"
      description="Reusable role templates containing strictly job-related competencies. Require human review before creating an opening."
      data={data}
      exportFilename="leo-jd-templates"
      columns={[
        { accessorKey: 'reference', header: 'Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'name', header: 'Template Name', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
        { accessorKey: 'category', header: 'Category' },
        { accessorKey: 'workArrangement', header: 'Arrangement' },
        { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
      ]}
    />
  );
};

export const VacanciesPage: React.FC = () => {
  const raw = useLiveQuery(async () => {
    const [jobs, offers, placements, clients] = await Promise.all([
      db.jobOpenings.toArray(),
      db.offers.toArray(),
      db.placements.toArray(),
      db.clients.toArray(),
    ]);
    const cliMap = new Map(clients.map((c) => [c.id, c.companyName]));
    return jobs.map((j) => {
      const vb = calculateVacancyBreakdown(j, offers, placements);
      return {
        id: j.id,
        reference: j.reference,
        title: j.title,
        client: cliMap.get(j.clientId) ?? '—',
        ...vb,
        status: j.status,
      };
    });
  }, []) ?? [];

  return (
    <CrudModulePage
      title="Vacancy Management"
      description="Independent capacity tracking: approved vacancies, offer reservations, confirmed fills (joined), and remaining open capacity."
      data={raw}
      exportFilename="leo-vacancies"
      columns={[
        { accessorKey: 'reference', header: 'Job Code', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'title', header: 'Position Title', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
        { accessorKey: 'client', header: 'Client' },
        { accessorKey: 'approved', header: 'Approved', cell: (i) => <span className="font-mono font-semibold">{String(i.getValue())}</span> },
        { accessorKey: 'reservedByOffers', header: 'Reserved (Offers)', cell: (i) => <span className="font-mono text-amber-700">{String(i.getValue())}</span> },
        { accessorKey: 'filled', header: 'Filled (Joined)', cell: (i) => <span className="font-mono text-emerald-700">{String(i.getValue())}</span> },
        { accessorKey: 'remaining', header: 'Remaining', cell: (i) => <span className="font-mono font-bold text-primary">{String(i.getValue())}</span> },
        { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
      ]}
    />
  );
};

export const RecruitmentProjectsPage: React.FC = () => {
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const cliMap = new Map(clients.map((c) => [c.id, c.companyName]));
  return (
    <CrudModulePage
      title="Recruitment Projects"
      description="Bulk and multi-position recruitment drives linked to client agreements and team targets."
      data={projects}
      exportFilename="leo-recruitment-projects"
      statusFilterKey="status"
      statusFilterOptions={['Planning', 'Active', 'On Hold', 'Completed', 'Cancelled']}
      columns={[
        { accessorKey: 'reference', header: 'Project Ref', cell: (i) => <span className="font-mono text-xs">{String(i.getValue())}</span> },
        { accessorKey: 'name', header: 'Project Name', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
        { accessorKey: 'clientId', header: 'Client', cell: (i) => cliMap.get(String(i.getValue())) ?? '—' },
        { accessorKey: 'targetVacancies', header: 'Target', cell: (i) => <span className="font-mono">{String(i.getValue())}</span> },
        { accessorKey: 'targetCompletionDate', header: 'Target Date', cell: (i) => formatDate(String(i.getValue())) },
        { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
      ]}
    />
  );
};
