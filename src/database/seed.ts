import { addDays, format, subDays } from 'date-fns';
import { db, DEFAULT_SETTINGS } from './db';
import { calculateInvoiceTotals, calculatePlacementFeePaise } from '@/domain/calculations';
import type {
  ActivityLog,
  ApplicationStage,
  Assessment,
  AssessmentCategory,
  Branch,
  Candidate,
  CandidateApplication,
  CandidateSourceCategory,
  CandidateSourceRecord,
  CandidateSubmission,
  Client,
  ClientCategory,
  ClientContact,
  ClientContactRole,
  ClientPayment,
  DataUsePermissionState,
  DocumentRecord,
  EmploymentType,
  EngagementType,
  Expense,
  FeeModel,
  HiringDecision,
  HiringDecisionState,
  HiringDepartment,
  Interview,
  InterviewFeedback,
  InterviewPanel,
  InterviewStatus,
  InterviewType,
  Invoice,
  JobDescriptionTemplate,
  JobOpening,
  JobRequisition,
  JobStatus,
  JoiningRecord,
  LeadStatus,
  NotificationItem,
  NumberSequence,
  NumberSequenceKey,
  Offer,
  OfferApproval,
  OfferNegotiation,
  OnboardingRecord,
  PaymentMethod,
  Placement,
  Recruiter,
  RecruiterTask,
  RecruitmentAgreement,
  RecruitmentLead,
  RecruitmentProject,
  RecruitmentProposal,
  RecruitmentTeam,
  ReplacementRequest,
  ResumeVersion,
  ScreeningRecord,
  TalentPool,
  TaskCategory,
  TimesheetEntry,
  Vendor,
  VendorPayment,
  WorkArrangement,
} from '@/types/entities';

// Simple deterministic PRNG (Mulberry32) so seed data is reproducible & fast
function createRng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = createRng(20261223);
const pick = <T,>(arr: T[]): T => arr[Math.floor(rng() * arr.length)];
const randInt = (min: number, max: number) => Math.floor(rng() * (max - min + 1)) + min;
const pad = (n: number, len = 4) => String(n).padStart(len, '0');
const fmtDate = (d: Date) => format(d, 'yyyy-MM-dd');
const makeId = (prefix: string, idx: number) => `${prefix}-${pad(idx, 5)}`;

const BASE_TODAY = new Date();
const relDate = (offsetDays: number) => fmtDate(offsetDays >= 0 ? addDays(BASE_TODAY, offsetDays) : subDays(BASE_TODAY, -offsetDays));
const relISO = (offsetDays: number) =>
  (offsetDays >= 0 ? addDays(BASE_TODAY, offsetDays) : subDays(BASE_TODAY, -offsetDays)).toISOString();

const CITIES = [
  'Coimbatore',
  'Erode',
  'Tiruppur',
  'Gobichettipalayam',
  'Salem',
  'Chennai',
  'Bengaluru',
  'Hyderabad',
  'Madurai',
  'Kochi',
  'Pune',
];

const FIRST_NAMES = [
  'Aarav', 'Karthik', 'Priya', 'Divya', 'Senthil', 'Anitha', 'Vikram', 'Nandhini',
  'Arjun', 'Kavya', 'Suresh', 'Deepa', 'Prakash', 'Meena', 'Naveen', 'Revathi',
  'Harish', 'Swathi', 'Balaji', 'Janani', 'Dinesh', 'Shruthi', 'Manoj', 'Bhuvana',
  'Ramesh', 'Gayathri', 'Saravanan', 'Pavithra', 'Vignesh', 'Keerthana', 'Ajith', 'Nithya',
  'Surya', 'Sowmya', 'Gokul', 'Ramya', 'Kishore', 'Ishwarya', 'Murali', 'Sandhya',
];

const LAST_NAMES = [
  'Subramanian', 'Krishnan', 'Rajan', 'Narayanan', 'Venkatesh', 'Sundaram', 'Murugan',
  'Natarajan', 'Balakrishnan', 'Palaniappan', 'Shanmugam', 'Govindan', 'Srinivasan',
  'Palanisamy', 'Chandran', 'Kandasamy', 'Selvam', 'Anand', 'Mohan', 'Raman',
  'Raghavan', 'Prasad', 'Reddy', 'Nair', 'Menon', 'Patel', 'Kulkarni', 'Verma',
];

const CLIENT_SEED: { name: string; industry: ClientCategory; city: string; state: string }[] = [
  { name: 'Bluecrest Software Solutions', industry: 'IT Company', city: 'Coimbatore', state: 'Tamil Nadu' },
  { name: 'Kongu Engineering Industries', industry: 'Manufacturing Company', city: 'Erode', state: 'Tamil Nadu' },
  { name: 'Emerald Healthcare Services', industry: 'Healthcare Organisation', city: 'Chennai', state: 'Tamil Nadu' },
  { name: 'Horizon Logistics Group', industry: 'Logistics Company', city: 'Bengaluru', state: 'Karnataka' },
  { name: 'Silverline Financial Services', industry: 'Financial Services Company', city: 'Hyderabad', state: 'Telangana' },
  { name: 'Greenfield Educational Systems', industry: 'Educational Institution', city: 'Coimbatore', state: 'Tamil Nadu' },
  { name: 'Metroline Retail Solutions', industry: 'Retail Business', city: 'Madurai', state: 'Tamil Nadu' },
  { name: 'Western Valley Technologies', industry: 'IT Company', city: 'Bengaluru', state: 'Karnataka' },
  { name: 'Royal Hospitality Services', industry: 'Hospitality Business', city: 'Kochi', state: 'Kerala' },
  { name: 'Sunrise Manufacturing Works', industry: 'Manufacturing Company', city: 'Tiruppur', state: 'Tamil Nadu' },
  { name: 'Apex Industrial Components', industry: 'Manufacturing Company', city: 'Salem', state: 'Tamil Nadu' },
  { name: 'Crescent Business Solutions', industry: 'Professional Services Firm', city: 'Pune', state: 'Maharashtra' },
  { name: 'Noyyal Textile Exports', industry: 'Manufacturing Company', city: 'Tiruppur', state: 'Tamil Nadu' },
  { name: 'Bhavani Agro Processing', industry: 'Enterprise', city: 'Gobichettipalayam', state: 'Tamil Nadu' },
  { name: 'Cauvery Precision Tools', industry: 'Manufacturing Company', city: 'Erode', state: 'Tamil Nadu' },
  { name: 'Marudham Cloud Systems', industry: 'Startup', city: 'Coimbatore', state: 'Tamil Nadu' },
  { name: 'Deccan FinTech Labs', industry: 'Startup', city: 'Hyderabad', state: 'Telangana' },
  { name: 'Coromandel Freight Corp', industry: 'Logistics Company', city: 'Chennai', state: 'Tamil Nadu' },
  { name: 'Nilgiri Organic Retail', industry: 'Retail Business', city: 'Coimbatore', state: 'Tamil Nadu' },
  { name: 'Malabar Care Hospitals', industry: 'Healthcare Organisation', city: 'Kochi', state: 'Kerala' },
  { name: 'Pallava Digital Media', industry: 'Professional Services Firm', city: 'Chennai', state: 'Tamil Nadu' },
  { name: 'Chola Systems & Infra', industry: 'Enterprise', city: 'Bengaluru', state: 'Karnataka' },
  { name: 'Palar Consumer Goods', industry: 'Retail Business', city: 'Salem', state: 'Tamil Nadu' },
  { name: 'Vaigai Diagnostic Labs', industry: 'Healthcare Organisation', city: 'Madurai', state: 'Tamil Nadu' },
  { name: 'Sahyadri Auto Ancillaries', industry: 'Manufacturing Company', city: 'Pune', state: 'Maharashtra' },
  { name: 'Kovai Embedded Labs', industry: 'IT Company', city: 'Coimbatore', state: 'Tamil Nadu' },
  { name: 'Vellore Smart Mobility', industry: 'Startup', city: 'Chennai', state: 'Tamil Nadu' },
  { name: 'Trichy Heavy Fabricators', industry: 'Manufacturing Company', city: 'Salem', state: 'Tamil Nadu' },
  { name: 'Pearl Harbour Hospitality', industry: 'Hospitality Business', city: 'Kochi', state: 'Kerala' },
  { name: 'Sterling Wealth Advisory', industry: 'Financial Services Company', city: 'Bengaluru', state: 'Karnataka' },
  { name: 'Zenith Learning Academy', industry: 'Educational Institution', city: 'Erode', state: 'Tamil Nadu' },
  { name: 'Aurelia Design Studio', industry: 'Startup', city: 'Pune', state: 'Maharashtra' },
  { name: 'Vindhya Supply Chain', industry: 'Logistics Company', city: 'Hyderabad', state: 'Telangana' },
  { name: 'Kaveri MedTech Systems', industry: 'Healthcare Organisation', city: 'Coimbatore', state: 'Tamil Nadu' },
  { name: 'Saffron Foods & Retail', industry: 'Retail Business', city: 'Erode', state: 'Tamil Nadu' },
  { name: 'Indus Consulting Partners', industry: 'Professional Services Firm', city: 'Bengaluru', state: 'Karnataka' },
  { name: 'Beacon Data Analytics', industry: 'IT Company', city: 'Hyderabad', state: 'Telangana' },
  { name: 'Polaris Electricals', industry: 'Manufacturing Company', city: 'Coimbatore', state: 'Tamil Nadu' },
  { name: 'Summit Capital Services', industry: 'Financial Services Company', city: 'Pune', state: 'Maharashtra' },
  { name: 'Coastal Express Carriers', industry: 'Logistics Company', city: 'Kochi', state: 'Kerala' },
  { name: 'Harmony Health Clinics', industry: 'Healthcare Organisation', city: 'Madurai', state: 'Tamil Nadu' },
  { name: 'Pinnacle Polytech Group', industry: 'Educational Institution', city: 'Gobichettipalayam', state: 'Tamil Nadu' },
  { name: 'Meridian Apparel Group', industry: 'Manufacturing Company', city: 'Tiruppur', state: 'Tamil Nadu' },
  { name: 'Veridian Clean Energy', industry: 'Enterprise', city: 'Chennai', state: 'Tamil Nadu' },
  { name: 'Aurora Business Parks', industry: 'Enterprise', city: 'Bengaluru', state: 'Karnataka' },
];

const JOB_PROFILES: {
  title: string;
  category: string;
  minSal: number;
  maxSal: number;
  skills: string[];
  dept: string;
}[] = [
  { title: 'Frontend Developer', category: 'Software Development', minSal: 300000, maxSal: 600000, skills: ['React', 'TypeScript', 'Tailwind CSS', 'REST APIs'], dept: 'Engineering' },
  { title: 'Full Stack Developer', category: 'Software Development', minSal: 450000, maxSal: 900000, skills: ['React', 'Node.js', 'PostgreSQL', 'TypeScript'], dept: 'Engineering' },
  { title: 'UI/UX Designer', category: 'Graphic Design', minSal: 300000, maxSal: 650000, skills: ['Figma', 'Design Systems', 'Prototyping', 'Wireframing'], dept: 'Marketing' },
  { title: 'Video Editor', category: 'Graphic Design', minSal: 240000, maxSal: 480000, skills: ['Premiere Pro', 'After Effects', 'Storyboarding', 'Color Grading'], dept: 'Marketing' },
  { title: 'Digital Marketing Executive', category: 'Digital Marketing', minSal: 240000, maxSal: 450000, skills: ['SEO', 'Google Ads', 'Content Strategy', 'Analytics'], dept: 'Marketing' },
  { title: 'QA Engineer', category: 'Software Development', minSal: 300000, maxSal: 600000, skills: ['Playwright', 'Manual Testing', 'API Testing', 'Jira'], dept: 'Quality Assurance' },
  { title: 'Mechanical Design Engineer', category: 'Mechanical Engineering', minSal: 360000, maxSal: 700000, skills: ['SolidWorks', 'AutoCAD', 'GD&T', 'DFM'], dept: 'Manufacturing' },
  { title: 'Civil Site Engineer', category: 'Civil Engineering', minSal: 300000, maxSal: 600000, skills: ['Site Supervision', 'AutoCAD', 'BOQ', 'Quality Control'], dept: 'Operations' },
  { title: 'Accounts Executive', category: 'Accounting', minSal: 240000, maxSal: 420000, skills: ['Tally Prime', 'GST Filing', 'Reconciliation', 'Excel'], dept: 'Finance' },
  { title: 'Business Development Executive', category: 'Sales', minSal: 280000, maxSal: 550000, skills: ['B2B Sales', 'CRM', 'Lead Generation', 'Negotiation'], dept: 'Sales' },
  { title: 'Customer Support Executive', category: 'Customer Support', minSal: 210000, maxSal: 400000, skills: ['Client Communication', 'Ticketing Tools', 'Problem Solving', 'CRM'], dept: 'Customer Support' },
  { title: 'HR Recruiter', category: 'Human Resources', minSal: 240000, maxSal: 480000, skills: ['Sourcing', 'Interview Coordination', 'Screening', 'Stakeholder Management'], dept: 'Human Resources' },
];

const POOL_NAMES = [
  'Frontend Developers', 'Full Stack Developers', 'Graphic Designers', 'Video Editors',
  'Digital Marketing Professionals', 'Accountants', 'Sales Executives', 'Mechanical Engineers',
  'Civil Engineers', 'Manufacturing Technicians', 'Customer Support Professionals',
  'Entry-Level Graduates', 'QA & Automation Specialists', 'HR & Talent Specialists',
  'Logistics & Supply Chain', 'Healthcare Coordinators', 'Hospitality Operations',
  'Project & Operations Managers',
];

const SOURCE_CATEGORIES: CandidateSourceCategory[] = [
  'Direct Application',
  'Employee Referral',
  'Client Referral',
  'Internal Talent Pool',
  'Recruitment Partner',
  'Sample Job Portal Record',
  'Campus Recruitment',
  'Career Event',
  'Other Configured Source',
];

const ENGAGEMENT_TYPES: EngagementType[] = [
  'Permanent Recruitment',
  'Executive Search',
  'Contract Staffing Coordination',
  'Campus Recruitment',
  'Bulk Hiring',
  'Recruitment Process Support',
];

const EMPLOYMENT_TYPES: EmploymentType[] = [
  'Full-Time', 'Full-Time', 'Full-Time', 'Contract', 'Part-Time', 'Internship', 'Consultancy',
];

const WORK_ARRANGEMENTS: WorkArrangement[] = ['On-site', 'Hybrid', 'Remote'];

const CONTACT_ROLES: ClientContactRole[] = [
  'Human Resource Manager',
  'Talent Acquisition Manager',
  'Hiring Manager',
  'Department Head',
  'Interview Coordinator',
  'Finance Contact',
  'Authorized Agreement Reviewer',
];

const TASK_CATEGORIES: TaskCategory[] = [
  'Candidate Follow-up',
  'Client Follow-up',
  'Job Requirement Clarification',
  'Resume Review',
  'Interview Coordination',
  'Feedback Collection',
  'Offer Discussion',
  'Joining Confirmation',
  'Replacement Review',
  'Invoice Follow-up',
];

const FEE_MODELS: FeeModel[] = [
  'Fixed Placement Fee',
  'Percentage of Annual Compensation',
  'Fixed Project Recruitment Fee',
  'Retainer Fee',
  'Milestone-Based Fee',
];

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (seedPromise) return seedPromise;
  seedPromise = (async () => {
    const count = await db.clients.count();
    if (count > 0) return;
    await runFullSeed();
  })();
  try {
    await seedPromise;
  } finally {
    seedPromise = null;
  }
}

export async function runFullSeed(): Promise<void> {
  const now = relISO(0);

  // 1. Settings
  await db.settings.put({ ...DEFAULT_SETTINGS, updatedAt: now });

  // 2. Branches (3)
  const branches: Branch[] = [
    {
      id: makeId('br', 1),
      code: 'CBE',
      name: 'Coimbatore Head Office',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      address: 'Race Course Road, Coimbatore (Demo)',
      phone: '+91 422 000 0101',
      email: 'cbe@example.com',
      active: true,
      createdAt: relISO(-365),
      updatedAt: now,
    },
    {
      id: makeId('br', 2),
      code: 'CHN',
      name: 'Chennai Regional Office',
      city: 'Chennai',
      state: 'Tamil Nadu',
      address: 'Guindy Industrial Estate, Chennai (Demo)',
      phone: '+91 44 0000 0202',
      email: 'chn@example.com',
      active: true,
      createdAt: relISO(-300),
      updatedAt: now,
    },
    {
      id: makeId('br', 3),
      code: 'BLR',
      name: 'Bengaluru Delivery Hub',
      city: 'Bengaluru',
      state: 'Karnataka',
      address: 'Indiranagar 100ft Road, Bengaluru (Demo)',
      phone: '+91 80 0000 0303',
      email: 'blr@example.com',
      active: true,
      createdAt: relISO(-260),
      updatedAt: now,
    },
  ];

  // 3. Recruiters (25) & Teams (8)
  const recruiters: Recruiter[] = [];
  const specializations = [
    'IT Recruitment',
    'Non-IT Recruitment',
    'Executive Search',
    'Manufacturing Recruitment',
    'Sales Recruitment',
    'Campus Recruitment',
    'Bulk Hiring',
    'Contract Staffing Coordination',
  ];
  for (let i = 1; i <= 25; i++) {
    const fn = FIRST_NAMES[(i * 3) % FIRST_NAMES.length];
    const ln = LAST_NAMES[(i * 5) % LAST_NAMES.length];
    const branch = branches[(i - 1) % branches.length];
    const teamIdx = ((i - 1) % 8) + 1;
    recruiters.push({
      id: makeId('rec', i),
      reference: `LEO-REC-${pad(i)}`,
      fullName: `${fn} ${ln}`,
      phone: `+91 90000 ${pad(1000 + i, 5)}`,
      email: `${fn.toLowerCase()}.${ln.toLowerCase()}${i}@example.com`,
      branchId: branch.id,
      teamId: makeId('team', teamIdx),
      designation:
        i <= 4 ? 'Senior Recruitment Lead' : i <= 10 ? 'Senior Recruiter' : i <= 20 ? 'Talent Acquisition Executive' : 'Associate Recruiter',
      specializations: [specializations[i % specializations.length], specializations[(i + 2) % specializations.length]],
      experienceYears: randInt(2, 12),
      assignedClientIds: [],
      workingHoursPerWeek: 40,
      hourlyCostPaise: randInt(350, 900) * 100,
      availability: i === 22 ? 'On Leave' : i % 6 === 0 ? 'Partial' : 'Available',
      notes: 'Fictional demonstration staff record.',
      createdAt: relISO(-240 + i * 3),
      updatedAt: now,
    });
  }

  const teamNames = [
    'Technology & Product Hiring',
    'Manufacturing & Core Engineering',
    'Healthcare & Life Sciences',
    'BFSI & Corporate Finance',
    'Sales & Retail Growth',
    'Executive Search Practice',
    'Campus & Graduate Programs',
    'Bulk & Contract Coordination',
  ];
  const teams: RecruitmentTeam[] = teamNames.map((name, idx) => {
    const members = recruiters.filter((_, ri) => ri % 8 === idx).map((r) => r.id);
    return {
      id: makeId('team', idx + 1),
      reference: `LEO-TEAM-${pad(idx + 1)}`,
      name,
      branchId: branches[idx % branches.length].id,
      teamLeadId: members[0] ?? recruiters[0].id,
      memberIds: members,
      supportedCategories: [JOB_PROFILES[idx % JOB_PROFILES.length].category],
      assignedClientIds: [],
      workingHours: '09:30–18:30 IST (Mon–Fri)',
      status: 'Active',
      createdAt: relISO(-220),
      updatedAt: now,
    };
  });

  // 4. Clients (45)
  const clients: Client[] = CLIENT_SEED.map((c, idx) => {
    const i = idx + 1;
    const manager = recruiters[idx % recruiters.length];
    manager.assignedClientIds.push(makeId('cli', i));
    const branch = branches[idx % branches.length];
    return {
      id: makeId('cli', i),
      reference: `LEO-CLI-${pad(i)}`,
      companyName: c.name,
      industry: c.industry,
      description: `Fictional demonstration ${c.industry.toLowerCase()} operating from ${c.city}, ${c.state}.`,
      contactPerson: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
      phone: `+91 44 0000 ${pad(1000 + i)}`,
      email: `hr@${c.name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12)}.example.com`,
      address: `${randInt(10, 240)} Business Park Avenue, ${c.city}`,
      city: c.city,
      state: c.state,
      website: `https://${c.name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12)}.example.com`,
      taxReference: `33DEMO${pad(i)}A1Z5`,
      paymentTermsDays: pick([15, 30, 45]),
      accountManagerId: manager.id,
      agreementStatus: i <= 35 ? 'Active' : i <= 40 ? 'Pending' : 'None',
      branchId: branch.id,
      notes: 'Fictional client account for demonstration purposes.',
      createdAt: relISO(-210 + i * 2),
      updatedAt: now,
    };
  });

  // 5. Client Contacts (100)
  const clientContacts: ClientContact[] = [];
  for (let i = 1; i <= 100; i++) {
    const client = clients[(i - 1) % clients.length];
    const fn = pick(FIRST_NAMES);
    const ln = pick(LAST_NAMES);
    const role = CONTACT_ROLES[i % CONTACT_ROLES.length];
    clientContacts.push({
      id: makeId('cnt', i),
      reference: `LEO-CNT-${pad(i)}`,
      clientId: client.id,
      name: `${fn} ${ln}`,
      designation: role,
      department: pick(['Human Resources', 'Engineering', 'Operations', 'Finance', 'Administration']),
      role,
      phone: `+91 90001 ${pad(2000 + i, 5)}`,
      email: `${fn.toLowerCase()}.${ln.toLowerCase()}${i}@example.com`,
      approvalResponsibility: role.includes('Agreement') ? 'Contract & Fee Approval' : role.includes('Finance') ? 'Invoice Clearance' : 'Interview & Requirement Coordination',
      isPrimary: i <= clients.length,
      notes: 'Fictional authorized client contact.',
      createdAt: relISO(-180 + i),
      updatedAt: now,
    });
  }

  // 6. Recruitment Leads (65)
  const leadStatuses: LeadStatus[] = [
    'New', 'Contacted', 'Qualified', 'Requirements Recorded', 'Proposal Prepared', 'Negotiation', 'Won', 'Lost', 'On Hold',
  ];
  const leads: RecruitmentLead[] = [];
  for (let i = 1; i <= 65; i++) {
    const status = leadStatuses[i % leadStatuses.length];
    const converted = status === 'Won' && i <= 45;
    leads.push({
      id: makeId('rld', i),
      reference: `LEO-RLD-${pad(i)}`,
      companyName: converted ? clients[i - 1].companyName : `${pick(['Nova', 'Vertex', 'Surya', 'Kovai', 'Prime', 'Vanguard', 'Optima', 'Nexus'])} ${pick(['Tech', 'Systems', 'Industries', 'Foods', 'Care', 'Exports', 'Retail'])} ${i}`,
      contactPerson: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
      phone: `+91 90002 ${pad(3000 + i, 5)}`,
      email: `bd.lead${i}@example.com`,
      industry: pick(CLIENT_SEED).industry,
      location: pick(CITIES),
      requirement: `Seeking ${randInt(2, 12)} professionals across ${pick(JOB_PROFILES).category}.`,
      potentialOpenings: randInt(2, 15),
      urgency: pick(['Low', 'Medium', 'High', 'Urgent']),
      engagementType: pick(ENGAGEMENT_TYPES),
      estimatedValuePaise: randInt(60, 450) * 100000,
      source: pick(['Website Inquiry (Demo)', 'Referral', 'Industry Event', 'Cold Outreach', 'Existing Client Expansion']),
      assignedExecutiveId: recruiters[i % 10].id,
      followUpDate: relDate(randInt(-10, 21)),
      status,
      convertedClientId: converted ? clients[i - 1].id : undefined,
      notes: 'Fictional agency business development lead.',
      createdAt: relISO(-120 + i),
      updatedAt: now,
    });
  }

  // 7. Proposals (40) & Agreements (35)
  const proposals: RecruitmentProposal[] = [];
  for (let i = 1; i <= 40; i++) {
    const client = clients[i - 1];
    const feeModel = FEE_MODELS[i % FEE_MODELS.length];
    const isPct = feeModel === 'Percentage of Annual Compensation';
    proposals.push({
      id: makeId('prp', i),
      reference: `LEO-PRP-${pad(i)}`,
      clientId: client.id,
      leadId: leads[i - 1]?.id,
      engagementType: pick(ENGAGEMENT_TYPES),
      hiringRequirements: `Structured sourcing, screening, and interview coordination for ${randInt(3, 10)} fictional positions.`,
      expectedVacancyCount: randInt(3, 12),
      scope: 'End-to-end human-reviewed talent coordination from sourcing to joining follow-up.',
      deliveryProcess: 'Requirement Intake → Sourcing → Human Screening → Submission → Interview Coordination → Offer & Joining Support.',
      feeModel,
      feeAmountPaise: isPct ? 0 : pick([2000000, 3500000, 7500000, 12000000]),
      feePercentage: isPct ? pick([8, 8.33, 10]) : undefined,
      paymentTermsDays: client.paymentTermsDays,
      replacementPeriodDays: pick([60, 90]),
      exclusions: 'External background verification, travel reimbursements, and statutory fees excluded unless explicitly agreed.',
      reportingFrequency: pick(['Weekly', 'Bi-weekly']),
      validityDate: relDate(randInt(-15, 45)),
      status: i <= 35 ? 'Converted' : pick(['Draft', 'Issued', 'Negotiation', 'Approved', 'Under Review']),
      convertedAgreementId: i <= 35 ? makeId('agr', i) : undefined,
      notes: 'Fictional commercial terms for demonstration.',
      createdAt: relISO(-150 + i * 2),
      updatedAt: now,
    });
  }

  const agreements: RecruitmentAgreement[] = [];
  for (let i = 1; i <= 35; i++) {
    const prop = proposals[i - 1];
    const feeModel = prop.feeModel;
    const isPct = feeModel === 'Percentage of Annual Compensation';
    agreements.push({
      id: makeId('agr', i),
      reference: `LEO-AGR-${pad(i)}`,
      clientId: prop.clientId,
      proposalId: prop.id,
      engagementCategory: prop.engagementType,
      startDate: relDate(-180 + i * 2),
      endDate: relDate(i <= 3 ? 12 : randInt(90, 360)),
      coveredCategories: [pick(JOB_PROFILES).category, pick(JOB_PROFILES).category],
      feeModel,
      fixedFeePaise: isPct ? 2000000 : prop.feeAmountPaise,
      feePercentage: isPct ? prop.feePercentage ?? 8 : 8,
      billingTrigger: feeModel === 'Retainer Fee' ? 'Monthly Retainer' : feeModel === 'Milestone-Based Fee' ? 'Milestone Completion' : 'On Joining',
      paymentTermsDays: prop.paymentTermsDays,
      replacementPeriodDays: prop.replacementPeriodDays,
      replacementTerms: 'One replacement search subject to explicit human eligibility review under recorded contract terms.',
      exclusions: 'No automatic refunds or guaranteed hiring outcomes.',
      accountManagerId: clients[i - 1].accountManagerId,
      acceptanceReference: `DEMO-ACC-${pad(i)}`,
      status: i === 35 ? 'Review Pending' : 'Active',
      notes: 'Historical agreement terms snapshot.',
      createdAt: relISO(-145 + i * 2),
      updatedAt: now,
    });
  }

  // 8. Hiring Departments (25)
  const deptList = ['Engineering', 'Information Technology', 'Human Resources', 'Finance', 'Sales', 'Marketing', 'Operations', 'Manufacturing', 'Quality Assurance', 'Customer Support', 'Administration', 'Logistics'];
  const departments: HiringDepartment[] = [];
  for (let i = 1; i <= 25; i++) {
    const name = deptList[(i - 1) % deptList.length];
    const client = clients[(i - 1) % clients.length];
    departments.push({
      id: makeId('dep', i),
      reference: `LEO-DEP-${pad(i)}`,
      clientId: client.id,
      name,
      code: `${name.slice(0, 3).toUpperCase()}-${pad(i, 2)}`,
      departmentHead: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
      hiringManager: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
      approvalRoles: ['Hiring Manager', 'Recruitment Manager'],
      active: true,
      createdAt: relISO(-200),
      updatedAt: now,
    });
  }

  // 9. JD Templates (12)
  const jdTemplates: JobDescriptionTemplate[] = JOB_PROFILES.map((jp, idx) => ({
    id: makeId('jdt', idx + 1),
    reference: `LEO-JDT-${pad(idx + 1)}`,
    name: `${jp.title} — Standard Template`,
    category: jp.category,
    roleSummary: `Fictional reusable role template for ${jp.title} focused purely on job-related responsibilities and competencies.`,
    responsibilities: `• Execute core ${jp.title} deliverables.\n• Collaborate with cross-functional teams.\n• Maintain documented quality standards and timelines.`,
    requiredSkills: jp.skills.slice(0, 3),
    preferredSkills: jp.skills.slice(3),
    qualifications: 'Relevant degree, diploma, or demonstrable equivalent work experience.',
    workArrangement: pick(WORK_ARRANGEMENTS),
    interviewStages: ['Screening', 'Technical / Role Interview', 'Hiring Manager Interview', 'HR Discussion'],
    notes: 'Requires human review before converting to a live job opening.',
    status: 'Active',
    createdAt: relISO(-250),
    updatedAt: now,
  }));

  // 10. Recruitment Projects (20)
  const projects: RecruitmentProject[] = [];
  for (let i = 1; i <= 20; i++) {
    const client = clients[i - 1];
    projects.push({
      id: makeId('prj', i),
      reference: `LEO-PRJ-${pad(i)}`,
      name: `${client.companyName.split(' ')[0]} ${pick(['Q1', 'Q2', 'Annual', 'Expansion', 'Campus'])} Hiring Drive`,
      clientId: client.id,
      agreementId: agreements[i - 1]?.id,
      targetVacancies: randInt(5, 18),
      projectManagerId: recruiters[i % 8].id,
      teamId: teams[i % teams.length].id,
      startDate: relDate(-90 + i * 2),
      targetCompletionDate: relDate(randInt(15, 120)),
      reportingRequirements: 'Weekly vacancy progress and human-reviewed funnel summary.',
      feeConfigSummary: agreements[i - 1]?.feeModel ?? 'Fixed Placement Fee',
      status: i <= 16 ? 'Active' : pick(['Planning', 'On Hold', 'Completed']),
      notes: 'Multi-position recruitment project.',
      createdAt: relISO(-95 + i * 2),
      updatedAt: now,
    });
  }

  // 11. Job Requisitions (100) & Job Openings (85)
  const requisitions: JobRequisition[] = [];
  for (let i = 1; i <= 100; i++) {
    const jp = JOB_PROFILES[(i - 1) % JOB_PROFILES.length];
    const client = clients[(i - 1) % clients.length];
    const dept = departments[(i - 1) % departments.length];
    const isConverted = i <= 85;
    requisitions.push({
      id: makeId('req', i),
      reference: `LEO-REQ-${pad(i)}`,
      clientId: client.id,
      departmentId: dept.id,
      title: jp.title,
      employmentType: pick(EMPLOYMENT_TYPES),
      requestedVacancies: randInt(2, 4),
      positionType: i % 5 === 0 ? 'Replacement' : 'New Position',
      location: client.city,
      workArrangement: pick(WORK_ARRANGEMENTS),
      responsibilities: `Core deliverables for ${jp.title} within the ${jp.dept} team.`,
      requiredSkills: jp.skills.slice(0, 3),
      preferredSkills: jp.skills.slice(3),
      minExperienceYears: randInt(0, 3),
      maxExperienceYears: randInt(4, 8),
      minSalaryPaise: jp.minSal * 100,
      maxSalaryPaise: jp.maxSal * 100,
      requestedHiringDate: relDate(randInt(15, 90)),
      hiringManager: dept.hiringManager,
      requestReason: i % 5 === 0 ? 'Backfill for planned departure.' : 'Business expansion and project delivery capacity.',
      approvalNotes: isConverted ? 'Approved by demonstration Hiring Manager.' : '',
      approvedBy: isConverted ? 'Senthil Kumar' : undefined,
      approvedAt: isConverted ? relISO(-100 + i) : undefined,
      convertedJobId: isConverted ? makeId('job', i) : undefined,
      status: isConverted ? 'Converted to Opening' : i <= 93 ? 'Under Review' : i <= 97 ? 'Submitted' : 'Draft',
      createdAt: relISO(-110 + i),
      updatedAt: now,
    });
  }

  const jobOpenings: JobOpening[] = [];
  const jobStatuses: JobStatus[] = ['Open', 'Sourcing', 'Interviewing', 'Offer Stage', 'Partially Filled', 'Open', 'Sourcing', 'Interviewing'];
  for (let i = 1; i <= 85; i++) {
    const req = requisitions[i - 1];
    const jp = JOB_PROFILES[(i - 1) % JOB_PROFILES.length];
    const client = clients[(i - 1) % clients.length];
    const assignedRec = recruiters[i % recruiters.length];
    const backupRec = recruiters[(i + 5) % recruiters.length];
    jobOpenings.push({
      id: makeId('job', i),
      reference: `LEO-JOB-${pad(i)}`,
      title: req.title,
      clientId: req.clientId,
      departmentId: req.departmentId,
      requisitionId: req.id,
      projectId: i <= 20 ? projects[i - 1].id : undefined,
      category: jp.category,
      description: `Fictional job opening for ${req.title} at ${client.companyName}. All selection criteria strictly job-related.`,
      approvedVacancies: req.requestedVacancies,
      cancelledVacancies: 0,
      employmentType: req.employmentType,
      workArrangement: req.workArrangement,
      location: req.location,
      qualifications: 'Relevant academic qualification or practical equivalent experience.',
      requiredSkills: req.requiredSkills,
      preferredSkills: req.preferredSkills,
      minExperienceYears: req.minExperienceYears,
      maxExperienceYears: req.maxExperienceYears,
      minSalaryPaise: req.minSalaryPaise,
      maxSalaryPaise: req.maxSalaryPaise,
      startDate: relDate(-95 + (i % 70)),
      targetClosureDate: relDate(randInt(-5, 65)),
      assignedRecruiterIds: [assignedRec.id, backupRec.id],
      hiringManager: req.hiringManager,
      interviewStages: ['Screening', 'Technical Interview', 'Hiring Manager Interview', 'HR Discussion'],
      branchId: client.branchId,
      status: jobStatuses[i % jobStatuses.length],
      createdAt: relISO(-100 + (i % 75)),
      updatedAt: now,
    });
  }

  // 12. Candidates (450)
  const candidates: Candidate[] = [];
  const permissionStates: DataUsePermissionState[] = [
    'Fictional Permission Recorded', 'Fictional Permission Recorded', 'Fictional Permission Recorded',
    'Fictional Permission Recorded', 'Review Required', 'Restricted', 'Withdrawn',
  ];
  for (let i = 1; i <= 450; i++) {
    const fn = FIRST_NAMES[(i * 7 + 3) % FIRST_NAMES.length];
    const ln = LAST_NAMES[(i * 11 + 1) % LAST_NAMES.length];
    const jp = JOB_PROFILES[i % JOB_PROFILES.length];
    const perm = i <= 400 ? 'Fictional Permission Recorded' : permissionStates[i % permissionStates.length];
    const city = CITIES[i % CITIES.length];
    const exp = randInt(0, 10);
    candidates.push({
      id: makeId('can', i),
      reference: `LEO-CAN-${pad(i)}`,
      fullName: `${fn} ${ln}`,
      anonymousId: `ANON-CAN-${pad(i)}`,
      email: `${fn.toLowerCase()}.${ln.toLowerCase()}.${i}@example.com`,
      phone: `+91 90003 ${pad(1000 + i, 5)}`,
      headline: `${jp.title} · ${exp} yrs experience`,
      city,
      preferredLocations: [city, CITIES[(i + 2) % CITIES.length]],
      qualifications: pick(['B.E. / B.Tech', 'B.Sc / M.Sc', 'B.Com / M.Com', 'MBA', 'BCA / MCA', 'Diploma']),
      employmentHistory: [
        {
          company: `${pick(['Sample Tech', 'Demo Corp', 'Example Industries', 'Fictional Systems'])} Pvt Ltd`,
          title: jp.title,
          duration: `${Math.max(1, exp)} yr(s)`,
          summary: `Hands-on work with ${jp.skills.slice(0, 2).join(' and ')}.`,
        },
      ],
      educationHistory: [
        {
          institution: 'Demonstration Institute of Technology',
          qualification: pick(['B.E.', 'B.Tech', 'MBA', 'B.Com', 'MCA', 'B.Sc']),
          year: String(2024 - Math.min(12, exp + 1)),
        },
      ],
      skills: jp.skills,
      experienceYears: exp,
      preferredRole: jp.title,
      expectedCompensationPaise: Math.round((jp.minSal + (jp.maxSal - jp.minSal) * rng()) / 10000) * 1000000,
      noticePeriodDays: pick([0, 15, 30, 45, 60]),
      availabilityDate: relDate(randInt(0, 45)),
      preferredEmploymentType: pick(EMPLOYMENT_TYPES),
      preferredWorkArrangement: pick(WORK_ARRANGEMENTS),
      portfolioPlaceholder: `https://portfolio.example.com/can-${pad(i)}`,
      source: SOURCE_CATEGORIES[i % SOURCE_CATEGORIES.length],
      permissionState: perm,
      assignedRecruiterId: recruiters[i % recruiters.length].id,
      profileStatus: perm === 'Withdrawn' ? 'Withdrawn' : perm === 'Archived' ? 'Archived' : i <= 70 ? 'Placed' : 'Active',
      notes: 'Fictional candidate profile for demonstration.',
      createdAt: relISO(-120 + (i % 100)),
      updatedAt: now,
    });
  }

  // 13. Resumes (500)
  const resumes: ResumeVersion[] = [];
  for (let i = 1; i <= 500; i++) {
    const can = candidates[(i - 1) % candidates.length];
    const ver = i > 450 ? 'v2.0' : 'v1.0';
    resumes.push({
      id: makeId('res', i),
      reference: `LEO-RES-${pad(i)}`,
      candidateId: can.id,
      title: `${can.preferredRole} Resume (${ver})`,
      version: ver,
      fileType: i % 5 === 0 ? 'DOCX' : 'PDF',
      fileName: `fictional_resume_${can.reference.toLowerCase()}_${ver}.pdf`,
      uploadDate: relDate(-randInt(5, 95)),
      source: can.source,
      summary: `Fictional resume listing skills: ${can.skills.join(', ')}.`,
      reviewerId: can.assignedRecruiterId,
      status: ver === 'v2.0' ? 'Active' : i <= 50 ? 'Superseded' : 'Active',
      notes: 'Sample local resume metadata (no real personal file).',
      createdAt: relISO(-90 + (i % 80)),
      updatedAt: now,
    });
  }

  // 14. Talent Pools (18)
  const talentPools: TalentPool[] = POOL_NAMES.map((name, idx) => ({
    id: makeId('tpl', idx + 1),
    reference: `LEO-TPL-${pad(idx + 1)}`,
    name,
    description: `Curated fictional candidate pool for ${name.toLowerCase()} opportunities.`,
    skillTags: JOB_PROFILES[idx % JOB_PROFILES.length].skills,
    assignedRecruiterId: recruiters[idx % recruiters.length].id,
    memberCandidateIds: candidates
      .filter((c, ci) => ci % 18 === idx && c.permissionState !== 'Withdrawn')
      .map((c) => c.id),
    lastReviewDate: relDate(-randInt(1, 20)),
    permissionState: 'Fictional Permission Recorded',
    status: 'Active',
    createdAt: relISO(-160),
    updatedAt: now,
  }));

  // 15. Applications (600) — respecting unique [candidateId + jobOpeningId]
  const applications: CandidateApplication[] = [];
  const sourceRecords: CandidateSourceRecord[] = [];
  const usedPairs = new Set<string>();

  const stageForIndex = (i: number): ApplicationStage => {
    if (i <= 70) return 'Joined';
    if (i <= 90) return 'Offer Accepted';
    if (i <= 120) return 'Offer Recorded';
    if (i <= 160) return 'Decision Pending';
    if (i <= 210) return 'Assessment Pending';
    if (i <= 280) return 'Interview Review';
    if (i <= 340) return 'Interview Scheduled';
    if (i <= 400) return 'Submitted to Client — Demo';
    if (i <= 460) return 'Screening Recorded';
    if (i <= 510) return 'Screening Pending';
    if (i <= 550) return 'Applied';
    if (i <= 575) return 'Not Selected';
    return 'Withdrawn';
  };

  for (let i = 1; i <= 600; i++) {
    let canIdx = (i - 1) % candidates.length;
    let jobIdx = (i - 1) % jobOpenings.length;
    let key = `${candidates[canIdx].id}:${jobOpenings[jobIdx].id}`;
    let guard = 0;
    while (usedPairs.has(key) && guard < 200) {
      jobIdx = (jobIdx + 1) % jobOpenings.length;
      key = `${candidates[canIdx].id}:${jobOpenings[jobIdx].id}`;
      guard++;
    }
    usedPairs.add(key);

    const can = candidates[canIdx];
    const job = jobOpenings[jobIdx];
    const stage = stageForIndex(i);
    const appDate = relDate(-randInt(10, 85));

    const history: { fromStage: ApplicationStage | null; toStage: ApplicationStage; changedAt: string; changedBy: string; reason?: string }[] = [{ fromStage: null, toStage: 'Applied', changedAt: relISO(-85), changedBy: 'System Demo' }];
    if (stage !== 'Applied') {
      history.push({ fromStage: 'Applied', toStage: stage, changedAt: relISO(-randInt(1, 30)), changedBy: 'Priya Venkatesh', reason: 'Simulated human-reviewed stage progression' });
    }

    const app: CandidateApplication = {
      id: makeId('app', i),
      reference: `LEO-APP-${pad(i)}`,
      candidateId: can.id,
      jobOpeningId: job.id,
      clientId: job.clientId,
      applicationDate: appDate,
      source: can.source,
      assignedRecruiterId: job.assignedRecruiterIds[0] ?? recruiters[0].id,
      resumeVersionId: resumes[canIdx]?.id,
      interestConfirmed: stage !== 'Withdrawn',
      stage,
      stageHistory: history,
      availabilityNotes: `Notice period: ${can.noticePeriodDays} days`,
      compensationNotes: 'Compensation expectations discussed during demonstration screening.',
      followUpDate: relDate(randInt(-5, 14)),
      notes: 'Fictional application record.',
      createdAt: relISO(-85 + (i % 70)),
      updatedAt: now,
    };
    applications.push(app);

    if (i <= 450) {
      sourceRecords.push({
        id: makeId('src', i),
        reference: `LEO-SRC-${pad(i)}`,
        candidateId: can.id,
        sourceCategory: can.source,
        applicationId: app.id,
        recordedDate: appDate,
        assignedRecruiterId: app.assignedRecruiterId,
        sourceReference: `SRC-REF-${pad(i)}`,
        permissionState: can.permissionState,
        notes: 'Fictional sourcing record.',
        createdAt: app.createdAt,
        updatedAt: now,
      });
    }
  }

  // 16. Screening Records (400)
  const screenings: ScreeningRecord[] = [];
  for (let i = 1; i <= 400; i++) {
    const app = applications[i - 1];
    screenings.push({
      id: makeId('scr', i),
      reference: `LEO-SCR-${pad(i)}`,
      candidateId: app.candidateId,
      applicationId: app.id,
      jobOpeningId: app.jobOpeningId,
      recruiterId: app.assignedRecruiterId,
      screeningDate: relDate(-randInt(5, 65)),
      experienceEvidence: 'Candidate described relevant project deliverables matching core role requirements.',
      skillReviewStatus: i <= 320 ? 'Evidence Recorded' : 'Clarification Required',
      availabilityConfirmed: true,
      preferredArrangement: pick(WORK_ARRANGEMENTS),
      interestLevel: 'Confirmed interest in role scope',
      compensationDiscussion: 'Discussed configured role range transparently.',
      clarificationQuestions: 'Verify preferred joining timeline and notice buyout options.',
      concerns: i % 7 === 0 ? 'Notice period slightly longer than target start date.' : '',
      reviewerNotes: 'Human-reviewed initial screening record.',
      outcome: i <= 310 ? 'Proceed to Interview' : i <= 360 ? 'Further Information Required' : 'Review Pending',
      reviewedBy: recruiters[i % recruiters.length].fullName,
      createdAt: relISO(-60 + (i % 50)),
      updatedAt: now,
    });
  }

  // 17. Candidate Submissions (300)
  const submissions: CandidateSubmission[] = [];
  for (let i = 1; i <= 300; i++) {
    const app = applications[i - 1];
    const contact = clientContacts.find((c) => c.clientId === app.clientId);
    submissions.push({
      id: makeId('sub', i),
      reference: `LEO-SUB-${pad(i)}`,
      clientId: app.clientId,
      jobOpeningId: app.jobOpeningId,
      applicationId: app.id,
      candidateId: app.candidateId,
      resumeVersionId: app.resumeVersionId,
      profileSummary: 'Structured job-related skill and experience summary prepared for demonstration review.',
      submittedDate: relDate(-randInt(3, 55)),
      recruiterId: app.assignedRecruiterId,
      clientContactId: contact?.id,
      candidatePermissionRecorded: true,
      clientFeedback: i <= 200 ? 'Reviewed; requested interview scheduling.' : '',
      nextFollowUp: relDate(randInt(-3, 10)),
      status: i <= 200 ? 'Interview Requested' : i <= 260 ? 'Client Review' : 'Submitted — Demo Record',
      createdAt: relISO(-55 + (i % 45)),
      updatedAt: now,
    });
  }

  // 18. Interview Panels (15)
  const interviewPanels: InterviewPanel[] = [];
  for (let i = 1; i <= 15; i++) {
    const client = clients[i - 1];
    interviewPanels.push({
      id: makeId('pnl', i),
      reference: `LEO-PNL-${pad(i)}`,
      name: `${client.companyName.split(' ')[0]} ${JOB_PROFILES[i % JOB_PROFILES.length].dept} Panel`,
      clientId: client.id,
      department: JOB_PROFILES[i % JOB_PROFILES.length].dept,
      jobCategory: JOB_PROFILES[i % JOB_PROFILES.length].category,
      interviewerNames: [`${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`, `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`],
      coordinatorId: recruiters[i % recruiters.length].id,
      availabilityNotes: 'Weekdays 10:00–13:00 and 14:30–17:00 IST (Demo)',
      responsibilities: 'Evaluate strictly job-related competencies and submit structured evidence.',
      status: 'Active',
      createdAt: relISO(-120),
      updatedAt: now,
    });
  }

  // 19. Interviews (350) — include several scheduled TODAY for dashboard visibility
  const interviews: Interview[] = [];
  const ivTypes: InterviewType[] = ['Initial Discussion', 'Technical Interview', 'Role-Based Interview', 'Hiring Manager Interview', 'HR Discussion', 'Final Interview'];
  const slots = ['09:30', '10:30', '11:30', '13:30', '14:30', '15:30', '16:30'];

  for (let i = 1; i <= 350; i++) {
    const app = applications[(i - 1) % 340];
    const panel = interviewPanels[(i - 1) % interviewPanels.length];
    const isToday = i >= 301 && i <= 308;
    const isFuture = i > 308;
    const scheduledDate = isToday ? relDate(0) : isFuture ? relDate(randInt(1, 21)) : relDate(-randInt(2, 55));
    const startTime = slots[i % slots.length];
    const startH = Number(startTime.split(':')[0]);
    const endTime = `${String(startH).padStart(2, '0')}:59`;
    const status: InterviewStatus = isToday || isFuture ? 'Scheduled' : i <= 300 ? 'Recorded Completed' : 'Rescheduled';

    interviews.push({
      id: makeId('int', i),
      reference: `LEO-INT-${pad(i)}`,
      applicationId: app.id,
      candidateId: app.candidateId,
      jobOpeningId: app.jobOpeningId,
      clientId: app.clientId,
      round: `Round ${(i % 3) + 1}`,
      type: ivTypes[i % ivTypes.length],
      scheduledDate,
      startTime,
      endTime,
      timezone: 'Asia/Kolkata',
      panelId: panel.id,
      interviewerNames: panel.interviewerNames,
      coordinatorId: app.assignedRecruiterId,
      locationOrMeetingPlaceholder: i % 2 === 0 ? 'Virtual Meeting Placeholder (Demo)' : 'Client Office Room B (Demo)',
      candidateAvailability: 'Confirmed',
      status,
      notes: 'Simulated interview schedule record — no real meeting link.',
      createdAt: relISO(-50 + (i % 40)),
      updatedAt: now,
    });
  }

  // 20. Interview Feedback (300)
  const feedbacks: InterviewFeedback[] = [];
  for (let i = 1; i <= 300; i++) {
    const iv = interviews[i - 1];
    feedbacks.push({
      id: makeId('fbk', i),
      reference: `LEO-FBK-${pad(i)}`,
      interviewId: iv.id,
      applicationId: iv.applicationId,
      candidateId: iv.candidateId,
      interviewerName: iv.interviewerNames[0],
      interviewDate: iv.scheduledDate,
      criteriaNotes: [
        { criterion: 'Core Technical / Role Knowledge', status: 'Evidence Recorded', evidence: 'Demonstrated practical familiarity with core workflows.' },
        { criterion: 'Communication for the Role', status: 'Evidence Recorded', evidence: 'Clear and structured explanation of past projects.' },
      ],
      recordedEvidence: 'Structured discussion focused strictly on role requirements.',
      roleStrengths: 'Strong alignment with stated responsibilities and collaborative approach.',
      clarificationRequired: i % 6 === 0 ? 'Confirm depth in reporting tools during next round.' : '',
      jobRelatedConcerns: '',
      reviewerComments: 'Submitted by simulated human interviewer for team review.',
      recommendedNextStep: i <= 200 ? 'Proceed to next round / decision review' : 'Hold for panel comparison',
      submittedDate: iv.scheduledDate,
      reviewState: i <= 265 ? 'Reviewed' : 'Submitted',
      createdAt: iv.createdAt,
      updatedAt: now,
    });
  }

  // 21. Assessments (160)
  const assessments: Assessment[] = [];
  const asmCats: AssessmentCategory[] = ['Work Sample', 'Technical Exercise', 'Design Portfolio Review', 'Written Communication Exercise', 'Role-Based Discussion', 'Practical Assignment'];
  for (let i = 1; i <= 160; i++) {
    const app = applications[i - 1];
    assessments.push({
      id: makeId('asm', i),
      reference: `LEO-ASM-${pad(i)}`,
      applicationId: app.id,
      candidateId: app.candidateId,
      jobOpeningId: app.jobOpeningId,
      category: asmCats[i % asmCats.length],
      title: `${asmCats[i % asmCats.length]} — Demonstration Task`,
      assignedDate: relDate(-randInt(8, 50)),
      dueDate: relDate(randInt(-5, 10)),
      reviewerName: interviews[i % interviews.length].interviewerNames[0],
      evaluationCriteria: 'Clarity, completeness, and adherence to stated job requirements.',
      submittedWorkReference: `DEMO-WORK-${pad(i)}`,
      reviewerEvidence: 'Human-reviewed fictional submission notes.',
      status: i <= 130 ? 'Reviewed' : i <= 145 ? 'Review Pending' : 'Assigned — Demo Record',
      notes: 'No automated suitability scoring or biometric checks.',
      createdAt: relISO(-45),
      updatedAt: now,
    });
  }

  // 22. Hiring Decisions (120)
  const hiringDecisions: HiringDecision[] = [];
  for (let i = 1; i <= 120; i++) {
    const app = applications[i - 1];
    const state: HiringDecisionState = i <= 105 ? 'Proceed to Offer Review' : i <= 112 ? 'Further Discussion Required' : 'Review Pending';
    hiringDecisions.push({
      id: makeId('dec', i),
      reference: `LEO-DEC-${pad(i)}`,
      applicationId: app.id,
      candidateId: app.candidateId,
      jobOpeningId: app.jobOpeningId,
      clientId: app.clientId,
      reviewerName: 'Senthil Kumar',
      reviewerRole: 'Hiring Manager',
      decisionDate: relDate(-randInt(2, 40)),
      decisionState: state,
      jobRelatedExplanation: 'Reviewed screening evidence, interview feedback, and assessment notes against approved role criteria.',
      evidenceSummary: 'All required core competencies have recorded evidence.',
      missingEvidenceNotes: state === 'Review Pending' ? 'Awaiting final panel clarification note.' : '',
      anonymousReviewUsed: i % 4 === 0,
      createdAt: relISO(-40),
      updatedAt: now,
    });
  }

  // 23. Offer Approvals (120) & Offers (120)
  const offerApprovals: OfferApproval[] = [];
  const offers: Offer[] = [];
  const offerNegotiations: OfferNegotiation[] = [];
  for (let i = 1; i <= 120; i++) {
    const app = applications[i - 1];
    const job = jobOpenings.find((j) => j.id === app.jobOpeningId) ?? jobOpenings[0];
    const annualComp = Math.round((job.minSalaryPaise + (job.maxSalaryPaise - job.minSalaryPaise) * 0.55) / 100000) * 100000;
    const isApproved = i <= 108;
    offerApprovals.push({
      id: makeId('ofa', i),
      reference: `LEO-OFA-${pad(i)}`,
      applicationId: app.id,
      candidateId: app.candidateId,
      jobOpeningId: job.id,
      clientId: job.clientId,
      positionTitle: job.title,
      proposedAnnualCompensationPaise: annualComp,
      employmentType: job.employmentType,
      proposedJoiningDate: relDate(randInt(5, 45)),
      workArrangement: job.workArrangement,
      approvedRangeMinPaise: job.minSalaryPaise,
      approvedRangeMaxPaise: job.maxSalaryPaise,
      additionalApprovalReason: '',
      assignedApprover: 'Priya Venkatesh',
      approvedAt: isApproved ? relISO(-randInt(2, 35)) : undefined,
      status: isApproved ? 'Approved' : 'Review Pending',
      notes: 'Simulated offer approval workflow.',
      createdAt: relISO(-38),
      updatedAt: now,
    });

    const offerStatus =
      i <= 70 ? 'Joined' :
      i <= 90 ? 'Recorded Accepted' :
      i <= 105 ? 'Issued — Demo Record' :
      i <= 112 ? 'Recorded Declined' :
      'Approval Pending';

    const base = Math.round(annualComp * 0.78);
    const variable = Math.round(annualComp * 0.12);
    const other = annualComp - base - variable;

    offers.push({
      id: makeId('ofr', i),
      reference: `LEO-OFR-${pad(i)}`,
      version: 1,
      candidateId: app.candidateId,
      applicationId: app.id,
      clientId: job.clientId,
      jobOpeningId: job.id,
      positionTitle: job.title,
      department: 'Operations & Delivery',
      employmentType: job.employmentType,
      baseSalaryPaise: base,
      variablePayPaise: variable,
      otherAllowancesPaise: other,
      annualCompensationPaise: annualComp,
      proposedJoiningDate: i <= 70 ? relDate(-randInt(5, 65)) : relDate(randInt(3, 35)),
      workLocation: job.location,
      workArrangement: job.workArrangement,
      validityDate: relDate(randInt(2, 20)),
      approvalId: makeId('ofa', i),
      reservesVacancy: offerStatus === 'Recorded Accepted' || offerStatus === 'Issued — Demo Record',
      status: offerStatus,
      notes: 'Fictional demonstration offer — not a legally binding employment contract.',
      createdAt: relISO(-35),
      updatedAt: now,
    });

    if (i <= 25) {
      offerNegotiations.push({
        id: makeId('neg', i),
        reference: `LEO-NEG-${pad(i)}`,
        offerId: makeId('ofr', i),
        applicationId: app.id,
        previousVersion: 1,
        requestedChange: 'Adjusted joining date or component split discussion.',
        candidatePreference: 'Requested 2-week joining flexibility.',
        proposedRevisionPaise: annualComp + 2000000,
        reviewerName: 'Priya Venkatesh',
        reviewDate: relDate(-randInt(1, 20)),
        status: i <= 18 ? 'Approved' : 'Under Review',
        notes: 'Historical compensation revision note.',
        createdAt: relISO(-25),
        updatedAt: now,
      });
    }
  }

  // 24. Joining Records (90) — 70 Joined, 20 Upcoming
  const joiningRecords: JoiningRecord[] = [];
  const onboardingRecords: OnboardingRecord[] = [];
  for (let i = 1; i <= 90; i++) {
    const off = offers[i - 1];
    const joined = i <= 70;
    const plannedDate = joined ? relDate(-randInt(10, 75)) : relDate(randInt(2, 28));
    joiningRecords.push({
      id: makeId('join', i),
      reference: `LEO-JOIN-${pad(i)}`,
      candidateId: off.candidateId,
      applicationId: off.applicationId,
      jobOpeningId: off.jobOpeningId,
      offerId: off.id,
      clientId: off.clientId,
      plannedJoiningDate: plannedDate,
      actualJoiningDate: joined ? plannedDate : undefined,
      recruiterId: applications[i - 1].assignedRecruiterId,
      clientCoordinator: 'Lakshmi Narasimhan',
      checklistCompletedCount: joined ? 7 : randInt(2, 6),
      checklistTotalCount: 7,
      followUpDate: relDate(joined ? -5 : randInt(1, 7)),
      status: joined ? 'Recorded Joined' : i <= 82 ? 'Confirmation Pending' : 'Documents Pending',
      notes: 'Simulated joining coordination record.',
      createdAt: relISO(-30),
      updatedAt: now,
    });

    if (i <= 70) {
      onboardingRecords.push({
        id: makeId('onb', i),
        reference: `LEO-ONB-${pad(i)}`,
        placementId: makeId('plc', i),
        candidateId: off.candidateId,
        clientId: off.clientId,
        plannedJoiningDate: plannedDate,
        coordinatorName: 'Lakshmi Narasimhan',
        items: [
          { id: '1', title: 'Candidate joining recorded', responsibleReviewer: 'HR Coordinator', dueDate: plannedDate, completed: true },
          { id: '2', title: 'Client coordinator identified', responsibleReviewer: 'Recruiter', dueDate: plannedDate, completed: true },
          { id: '3', title: 'Fictional employment document ref recorded', responsibleReviewer: 'HR Coordinator', dueDate: plannedDate, completed: i <= 60 },
          { id: '4', title: 'Department assignment recorded', responsibleReviewer: 'Hiring Manager', dueDate: plannedDate, completed: i <= 55 },
          { id: '5', title: 'Orientation status recorded', responsibleReviewer: 'HR Coordinator', dueDate: plannedDate, completed: i <= 50 },
        ],
        notes: 'No real identity or banking documents collected.',
        createdAt: relISO(-25),
        updatedAt: now,
      });
    }
  }

  // 25. Placements (70) & Replacements (20)
  const placements: Placement[] = [];
  for (let i = 1; i <= 70; i++) {
    const join = joiningRecords[i - 1];
    const off = offers[i - 1];
    const agr = agreements[(i - 1) % agreements.length];
    const feePaise = calculatePlacementFeePaise({
      feeModel: agr.feeModel,
      annualCompensationPaise: off.annualCompensationPaise,
      fixedFeePaise: agr.fixedFeePaise,
      feePercentage: agr.feePercentage,
    });
    const joinDateObj = new Date(join.plannedJoiningDate);
    const guarEnd = fmtDate(addDays(joinDateObj, agr.replacementPeriodDays));
    const isCompleted = addDays(joinDateObj, agr.replacementPeriodDays) < BASE_TODAY;
    placements.push({
      id: makeId('plc', i),
      reference: `LEO-PLC-${pad(i)}`,
      applicationId: off.applicationId,
      candidateId: off.candidateId,
      clientId: off.clientId,
      jobOpeningId: off.jobOpeningId,
      offerId: off.id,
      joiningId: join.id,
      agreementId: agr.id,
      recruiterId: join.recruiterId,
      joiningDate: join.plannedJoiningDate,
      annualCompensationPaise: off.annualCompensationPaise,
      feeModelSnapshot: agr.feeModel,
      feePercentageSnapshot: agr.feePercentage,
      calculatedFeePaise: feePaise,
      guaranteeStartDate: join.plannedJoiningDate,
      guaranteeEndDate: guarEnd,
      clientConfirmationRef: `CL-CONF-${pad(i)}`,
      billingStatus: i <= 60 ? 'Invoiced' : 'Eligible',
      status: i <= 5 ? 'Replacement Review' : isCompleted ? 'Guarantee Period Completed' : 'Guarantee Period Active',
      notes: 'Confirmed fictional placement linked to agreement snapshot.',
      createdAt: relISO(-30),
      updatedAt: now,
    });
  }

  const replacements: ReplacementRequest[] = [];
  for (let i = 1; i <= 20; i++) {
    const plc = placements[i - 1];
    replacements.push({
      id: makeId('rep', i),
      reference: `LEO-REP-${pad(i)}`,
      originalPlacementId: plc.id,
      clientId: plc.clientId,
      agreementId: plc.agreementId,
      guaranteeStartDate: plc.guaranteeStartDate,
      guaranteeEndDate: plc.guaranteeEndDate,
      recordedIssue: 'Fictional early departure recorded within guarantee window.',
      requestDate: relDate(-randInt(2, 25)),
      reasonCategory: pick(['Role Mismatch Reported', 'Candidate Relocated', 'Project Closure', 'Other Recorded Reason']),
      reviewedBy: i <= 14 ? 'Meenakshi Sundaram' : undefined,
      reviewNotes: 'Requires human review against recorded agreement terms.',
      replacementJobOpeningId: jobOpenings[i]?.id,
      status: i <= 5 ? 'Eligibility Review' : i <= 10 ? 'Approved Replacement' : i <= 14 ? 'Replacement In Progress' : 'Guarantee Active',
      createdAt: relISO(-20),
      updatedAt: now,
    });
  }

  // 26. Invoices (100) & Client Payments (130)
  const invoices: Invoice[] = [];
  const payments: ClientPayment[] = [];
  for (let i = 1; i <= 100; i++) {
    const plc = i <= 60 ? placements[i - 1] : undefined;
    const client = plc ? clients.find((c) => c.id === plc.clientId) ?? clients[0] : clients[i % clients.length];
    const unitAmt = plc ? plc.calculatedFeePaise : pick([3500000, 5000000, 7500000]);
    const items = [
      {
        description: plc
          ? `Placement Fee — ${plc.reference} (${plc.feeModelSnapshot})`
          : `Recruitment Support / Retainer Service — Cycle ${i}`,
        quantity: 1,
        unitAmountPaise: unitAmt,
        discountPaise: i % 10 === 0 ? 150000 : 0,
        taxRatePercent: 18,
      },
    ];
    const totals = calculateInvoiceTotals(items);
    const invDate = relDate(-randInt(5, 110));
    const dueDate = fmtDate(addDays(new Date(invDate), client.paymentTermsDays));
    const isOverdue = new Date(dueDate) < BASE_TODAY;
    const paidFull = i <= 55;
    const paidPartial = i > 55 && i <= 80;
    const paidPaise = paidFull ? totals.totalPaise : paidPartial ? Math.round(totals.totalPaise * 0.5) : 0;
    const status = paidFull ? 'Paid' : paidPartial ? 'Partially Paid' : isOverdue ? 'Overdue' : 'Issued';

    const inv: Invoice = {
      id: makeId('inv', i),
      reference: `LEO-INV-${pad(i)}`,
      clientId: client.id,
      agreementId: plc?.agreementId,
      placementId: plc?.id,
      billingTriggerRef: plc ? plc.reference : `RET-${pad(i)}`,
      invoiceDate: invDate,
      dueDate,
      items,
      ...totals,
      creditNotePaise: 0,
      paidPaise,
      status,
      paymentTermsDays: client.paymentTermsDays,
      notes: 'Demonstration invoice — not a real tax document.',
      createdAt: relISO(-90 + (i % 60)),
      updatedAt: now,
    };
    invoices.push(inv);

    if (plc && status === 'Paid') {
      plc.billingStatus = 'Paid';
    }

    if (paidPaise > 0) {
      payments.push({
        id: makeId('pay', payments.length + 1),
        reference: `LEO-PAY-${pad(payments.length + 1)}`,
        clientId: client.id,
        paymentDate: fmtDate(addDays(new Date(invDate), randInt(5, 25))),
        amountPaise: paidPaise,
        method: pick(['Bank Transfer', 'UPI', 'Cheque', 'Card'] as PaymentMethod[]),
        allocations: [{ invoiceId: inv.id, amountPaise: paidPaise }],
        unallocatedPaise: 0,
        transactionRef: `DEMO-TXN-${pad(payments.length + 1, 6)}`,
        recordedBy: 'Rajeshwari Mohan',
        notes: 'Fictional payment receipt.',
        createdAt: relISO(-60),
        updatedAt: now,
      });
    }
  }

  // Pad extra sample payment records up to 130 (partial installments / advances)
  while (payments.length < 130) {
    const idx = payments.length + 1;
    const client = clients[idx % clients.length];
    payments.push({
      id: makeId('pay', idx),
      reference: `LEO-PAY-${pad(idx)}`,
      clientId: client.id,
      paymentDate: relDate(-randInt(2, 90)),
      amountPaise: pick([1000000, 1500000, 2500000]),
      method: pick(['Bank Transfer', 'UPI', 'Cheque'] as PaymentMethod[]),
      allocations: [],
      unallocatedPaise: 0,
      transactionRef: `DEMO-ADV-${pad(idx, 6)}`,
      recordedBy: 'Rajeshwari Mohan',
      notes: 'Simulated advance credit / historical installment record.',
      createdAt: relISO(-45),
      updatedAt: now,
    });
  }

  // 27. Vendors (20), Expenses (100), Vendor Payments (35)
  const vendorCats: Vendor['category'][] = [
    'Job Portal Service Provider',
    'Recruitment Partner',
    'Assessment Service Provider',
    'Recruitment Event Coordinator',
    'Office Service Provider',
    'Software Subscription Provider',
  ];
  const vendors: Vendor[] = [];
  for (let i = 1; i <= 20; i++) {
    vendors.push({
      id: makeId('vnd', i),
      reference: `LEO-VND-${pad(i)}`,
      name: `${pick(['Horizon', 'Skyline', 'Apex', 'Core', 'Prime'])} ${vendorCats[i % vendorCats.length].split(' ')[0]} Services ${i}`,
      category: vendorCats[i % vendorCats.length],
      contactPerson: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
      phone: `+91 90004 ${pad(4000 + i, 5)}`,
      email: `vendor${i}@example.com`,
      address: `${randInt(5, 180)} Commercial Road, ${pick(CITIES)}`,
      paymentTermsDays: 30,
      taxReference: `33VND${pad(i)}B2Z1`,
      status: 'Active',
      notes: 'Fictional demonstration vendor.',
      createdAt: relISO(-180),
      updatedAt: now,
    });
  }

  const expCats: Expense['category'][] = [
    'Recruitment Advertisement',
    'Job Portal Subscription Record',
    'Recruitment Event',
    'Candidate Coordination',
    'Assessment Vendor',
    'Recruitment Partner Fee',
    'Recruiter Travel',
    'Office Expenses',
    'Employee Reimbursements',
    'Administrative Costs',
  ];
  const expenses: Expense[] = [];
  for (let i = 1; i <= 100; i++) {
    expenses.push({
      id: makeId('exp', i),
      reference: `LEO-EXP-${pad(i)}`,
      expenseDate: relDate(-randInt(2, 110)),
      category: expCats[i % expCats.length],
      amountPaise: randInt(25, 220) * 10000,
      clientId: i % 2 === 0 ? clients[i % clients.length].id : undefined,
      projectId: i <= 40 ? projects[i % projects.length].id : undefined,
      jobOpeningId: jobOpenings[i % jobOpenings.length].id,
      recruiterId: recruiters[i % recruiters.length].id,
      vendorId: vendors[i % vendors.length].id,
      receiptRef: `DEMO-RCPT-${pad(i)}`,
      approvalStatus: i <= 85 ? 'Posted' : 'Pending',
      notes: 'Fictional direct recruitment expense.',
      createdAt: relISO(-80 + (i % 60)),
      updatedAt: now,
    });
  }

  const vendorPayments: VendorPayment[] = [];
  for (let i = 1; i <= 35; i++) {
    const exp = expenses[i - 1];
    vendorPayments.push({
      id: makeId('vpy', i),
      reference: `LEO-VPY-${pad(i)}`,
      vendorId: exp.vendorId ?? vendors[0].id,
      paymentDate: relDate(-randInt(1, 60)),
      amountPaise: exp.amountPaise,
      method: 'Bank Transfer',
      expenseId: exp.id,
      transactionRef: `DEMO-VPAY-${pad(i, 6)}`,
      status: 'Recorded',
      notes: 'Fictional vendor payment record.',
      createdAt: relISO(-45),
      updatedAt: now,
    });
  }

  // 28. Recruiter Tasks (450)
  const tasks: RecruiterTask[] = [];
  for (let i = 1; i <= 450; i++) {
    const app = applications[(i - 1) % applications.length];
    const done = i <= 300;
    tasks.push({
      id: makeId('tsk', i),
      reference: `LEO-TSK-${pad(i)}`,
      title: `${TASK_CATEGORIES[i % TASK_CATEGORIES.length]} — ${app.reference}`,
      category: TASK_CATEGORIES[i % TASK_CATEGORIES.length],
      recruiterId: app.assignedRecruiterId,
      clientId: app.clientId,
      jobOpeningId: app.jobOpeningId,
      applicationId: app.id,
      dueDate: done ? relDate(-randInt(1, 30)) : relDate(randInt(-8, 18)),
      priority: pick(['Low', 'Medium', 'High', 'Urgent']),
      status: done ? 'Completed' : i <= 390 ? 'Pending' : 'In Progress',
      notes: 'Simulated recruitment coordination task.',
      createdAt: relISO(-40 + (i % 35)),
      updatedAt: now,
    });
  }

  // 29. Timesheets (350)
  const timesheets: TimesheetEntry[] = [];
  for (let i = 1; i <= 350; i++) {
    const rec = recruiters[i % recruiters.length];
    timesheets.push({
      id: makeId('tsh', i),
      reference: `LEO-TSH-${pad(i)}`,
      recruiterId: rec.id,
      date: relDate(-randInt(1, 60)),
      clientId: clients[i % clients.length].id,
      projectId: i % 3 === 0 ? projects[i % projects.length].id : undefined,
      jobOpeningId: jobOpenings[i % jobOpenings.length].id,
      category: pick(['Sourcing & Outreach', 'Screening Call', 'Interview Coordination', 'Client Sync', 'Offer Follow-up']),
      durationMinutes: pick([30, 60, 90, 120, 180]),
      description: 'Logged fictional recruitment activity time.',
      billable: i % 4 !== 0,
      approvalState: i <= 290 ? 'Approved' : 'Submitted',
      createdAt: relISO(-40),
      updatedAt: now,
    });
  }

  // 30. Documents (24), Notifications (12), Activity Logs (25)
  const docCats = [
    'Recruitment Proposal', 'Recruitment Agreement', 'Job Description', 'Candidate Resume',
    'Candidate Submission Summary', 'Screening Record', 'Interview Schedule', 'Offer Letter — Demo',
    'Joining Confirmation — Demo', 'Placement Report', 'Client Invoice', 'Payment Receipt',
  ];
  const documents: DocumentRecord[] = Array.from({ length: 24 }, (_, idx) => ({
    id: makeId('doc', idx + 1),
    reference: `LEO-DOC-${pad(idx + 1)}`,
    title: `${docCats[idx % docCats.length]} — Sample #${idx + 1}`,
    category: docCats[idx % docCats.length],
    relatedEntityType: 'General',
    fileName: `leo_demo_doc_${pad(idx + 1)}.pdf`,
    fileType: 'application/pdf',
    fileSizeBytes: randInt(48000, 420000),
    version: '1.0',
    uploadedBy: 'Aravind Narayanan',
    notes: 'Fictional demonstration document metadata.',
    createdAt: relISO(-idx * 2),
    updatedAt: now,
  }));

  const notifications: NotificationItem[] = [
    { id: makeId('ntf', 1), dedupKey: 'iv-today', title: 'Interviews Scheduled Today', message: '8 simulated interviews are scheduled on today’s calendar.', category: 'Interviews', priority: 'High', relatedRoute: '/interview-calendar', read: false, dismissed: false, createdAt: now, updatedAt: now },
    { id: makeId('ntf', 2), dedupKey: 'fb-pending', title: 'Interview Feedback Pending', message: '35 completed interviews are awaiting reviewed feedback.', category: 'Interviews', priority: 'Medium', relatedRoute: '/interview-feedback', read: false, dismissed: false, createdAt: now, updatedAt: now },
    { id: makeId('ntf', 3), dedupKey: 'ofr-approval', title: 'Offer Approvals Pending', message: '12 fictional offers require manager review before issuing.', category: 'Offers', priority: 'High', relatedRoute: '/offer-approvals', read: false, dismissed: false, createdAt: now, updatedAt: now },
    { id: makeId('ntf', 4), dedupKey: 'req-review', title: 'Job Requisitions Awaiting Review', message: '15 requisitions are submitted or under review.', category: 'Requisitions', priority: 'Medium', relatedRoute: '/job-requisitions', read: false, dismissed: false, createdAt: now, updatedAt: now },
    { id: makeId('ntf', 5), dedupKey: 'agr-expiry', title: 'Agreements Expiring Soon', message: '3 client recruitment agreements expire within the next 15 days.', category: 'Agreements', priority: 'High', relatedRoute: '/agreements', read: false, dismissed: false, createdAt: now, updatedAt: now },
    { id: makeId('ntf', 6), dedupKey: 'inv-overdue', title: 'Overdue Client Invoices', message: 'Follow up on overdue fictional placement invoices in Collections.', category: 'Finance', priority: 'Urgent', relatedRoute: '/collections', read: false, dismissed: false, createdAt: now, updatedAt: now },
    { id: makeId('ntf', 7), dedupKey: 'join-upcoming', title: 'Upcoming Candidate Joining', message: '20 accepted offers have planned joining dates over the next 4 weeks.', category: 'Joining', priority: 'Medium', relatedRoute: '/joining-tracker', read: true, dismissed: false, createdAt: relISO(-1), updatedAt: now },
    { id: makeId('ntf', 8), dedupKey: 'rep-review', title: 'Replacement Eligibility Reviews', message: '5 replacement requests are awaiting human contract review.', category: 'Replacements', priority: 'High', relatedRoute: '/replacements', read: false, dismissed: false, createdAt: relISO(-1), updatedAt: now },
  ];

  const activityLogs: ActivityLog[] = [
    { id: makeId('act', 1), timestamp: relISO(0), createdAt: relISO(0), updatedAt: relISO(0), simulatedUser: 'Aravind Narayanan', module: 'System', action: 'Seed Initialized', relatedEntityType: 'Database', description: 'Initialized coherent fictional demonstration dataset for LEO TalentBridge.' },
    { id: makeId('act', 2), timestamp: relISO(-1), createdAt: relISO(-1), updatedAt: relISO(-1), simulatedUser: 'Priya Venkatesh', module: 'Offers', action: 'Approved', relatedEntityType: 'Offer', description: 'Approved demonstration offer revision LEO-OFR-0095 after vacancy check.' },
    { id: makeId('act', 3), timestamp: relISO(-2), createdAt: relISO(-2), updatedAt: relISO(-2), simulatedUser: 'Senthil Kumar', module: 'Hiring Decisions', action: 'Recorded Decision', relatedEntityType: 'HiringDecision', description: 'Recorded human-reviewed decision to proceed to offer review.' },
    { id: makeId('act', 4), timestamp: relISO(-3), createdAt: relISO(-3), updatedAt: relISO(-3), simulatedUser: 'Rajeshwari Mohan', module: 'Finance', action: 'Invoice Issued', relatedEntityType: 'Invoice', description: 'Issued fictional placement fee invoice from approved agreement snapshot.' },
    { id: makeId('act', 5), timestamp: relISO(-4), createdAt: relISO(-4), updatedAt: relISO(-4), simulatedUser: 'Divya Bharathi', module: 'Candidates', action: 'Screening Recorded', relatedEntityType: 'Screening', description: 'Recorded structured human screening notes for candidate application.' },
  ];

  // 31. Persistent Number Sequences
  const sequences: NumberSequence[] = (
    [
      ['RLD', leads.length + 1], ['CLI', clients.length + 1], ['CNT', clientContacts.length + 1],
      ['PRP', proposals.length + 1], ['AGR', agreements.length + 1], ['DEP', departments.length + 1],
      ['REQ', requisitions.length + 1], ['JOB', jobOpenings.length + 1], ['JDT', jdTemplates.length + 1],
      ['PRJ', projects.length + 1], ['CAN', candidates.length + 1], ['RES', resumes.length + 1],
      ['APP', applications.length + 1], ['TPL', talentPools.length + 1], ['SRC', sourceRecords.length + 1],
      ['SCR', screenings.length + 1], ['SUB', submissions.length + 1], ['INT', interviews.length + 1],
      ['PNL', interviewPanels.length + 1], ['FBK', feedbacks.length + 1], ['ASM', assessments.length + 1],
      ['DEC', hiringDecisions.length + 1], ['OFA', offerApprovals.length + 1], ['OFR', offers.length + 1],
      ['NEG', offerNegotiations.length + 1], ['JOIN', joiningRecords.length + 1], ['ONB', onboardingRecords.length + 1],
      ['PLC', placements.length + 1], ['REP', replacements.length + 1], ['REC', recruiters.length + 1],
      ['TEAM', teams.length + 1], ['TSK', tasks.length + 1], ['FOL', 1], ['TSH', timesheets.length + 1],
      ['INV', invoices.length + 1], ['PAY', payments.length + 1], ['CRN', 1], ['EXP', expenses.length + 1],
      ['VND', vendors.length + 1], ['VPY', vendorPayments.length + 1], ['DOC', documents.length + 1],
    ] as [NumberSequenceKey, number][]
  ).map(([key, nextValue]) => ({ key, prefix: `LEO-${key}`, nextValue }));

  // Bulk insert inside a single transaction
  await db.transaction(
    'rw',
    [
      db.branches, db.teams, db.recruiters, db.leads, db.clients, db.clientContacts,
      db.proposals, db.agreements, db.departments, db.jdTemplates, db.projects,
      db.requisitions, db.jobOpenings, db.candidates, db.resumes, db.talentPools,
      db.sourceRecords, db.applications, db.screenings, db.submissions,
      db.interviewPanels, db.interviews, db.feedbacks, db.assessments,
      db.hiringDecisions, db.offerApprovals, db.offers, db.offerNegotiations,
      db.joiningRecords, db.onboardingRecords, db.placements, db.replacements,
      db.tasks, db.timesheets, db.invoices, db.payments, db.vendors, db.expenses,
      db.vendorPayments, db.documents, db.notifications, db.activityLogs, db.numberSequences,
    ],
    async () => {
      await db.branches.bulkPut(branches);
      await db.teams.bulkPut(teams);
      await db.recruiters.bulkPut(recruiters);
      await db.leads.bulkPut(leads);
      await db.clients.bulkPut(clients);
      await db.clientContacts.bulkPut(clientContacts);
      await db.proposals.bulkPut(proposals);
      await db.agreements.bulkPut(agreements);
      await db.departments.bulkPut(departments);
      await db.jdTemplates.bulkPut(jdTemplates);
      await db.projects.bulkPut(projects);
      await db.requisitions.bulkPut(requisitions);
      await db.jobOpenings.bulkPut(jobOpenings);
      await db.candidates.bulkPut(candidates);
      await db.resumes.bulkPut(resumes);
      await db.talentPools.bulkPut(talentPools);
      await db.sourceRecords.bulkPut(sourceRecords);
      await db.applications.bulkPut(applications);
      await db.screenings.bulkPut(screenings);
      await db.submissions.bulkPut(submissions);
      await db.interviewPanels.bulkPut(interviewPanels);
      await db.interviews.bulkPut(interviews);
      await db.feedbacks.bulkPut(feedbacks);
      await db.assessments.bulkPut(assessments);
      await db.hiringDecisions.bulkPut(hiringDecisions);
      await db.offerApprovals.bulkPut(offerApprovals);
      await db.offers.bulkPut(offers);
      await db.offerNegotiations.bulkPut(offerNegotiations);
      await db.joiningRecords.bulkPut(joiningRecords);
      await db.onboardingRecords.bulkPut(onboardingRecords);
      await db.placements.bulkPut(placements);
      await db.replacements.bulkPut(replacements);
      await db.tasks.bulkPut(tasks);
      await db.timesheets.bulkPut(timesheets);
      await db.invoices.bulkPut(invoices);
      await db.payments.bulkPut(payments);
      await db.vendors.bulkPut(vendors);
      await db.expenses.bulkPut(expenses);
      await db.vendorPayments.bulkPut(vendorPayments);
      await db.documents.bulkPut(documents);
      await db.notifications.bulkPut(notifications);
      await db.activityLogs.bulkPut(activityLogs);
      await db.numberSequences.bulkPut(sequences);
    }
  );
}
