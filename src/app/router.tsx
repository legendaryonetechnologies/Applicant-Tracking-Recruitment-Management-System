import React from 'react';
import { createBrowserRouter, Navigate, useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { PipelinePage } from '@/features/pipeline/PipelinePage';
import { InterviewCalendarPage } from '@/features/interviews/InterviewCalendarPage';
import { CandidateDetailPage } from '@/features/candidates/CandidateDetailPage';
import { ClientDetailPage } from '@/features/clients/ClientDetailPage';
import { JobOpeningDetailPage } from '@/features/jobs/JobOpeningDetailPage';
import { ApplicationDetailPage } from '@/features/applications/ApplicationDetailPage';
import { ReportsPage } from '@/features/reports/ReportsPage';
import { ProfitabilityPage } from '@/features/finance/ProfitabilityPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { AboutPage } from '@/features/settings/AboutPage';
import {
  AgreementsPage,
  ClientContactsPage,
  ClientsPage,
  DepartmentsPage,
  JDTemplatesPage,
  JobOpeningsPage,
  LeadsPage,
  ProposalsPage,
  RecruitmentProjectsPage,
  RequisitionsPage,
  VacanciesPage,
} from '@/features/modules/BusinessAndHiringModules';
import {
  ActivityHistoryPage,
  ApplicationsPage,
  AssessmentsPage,
  CandidatesPage,
  CandidateSourcesPage,
  CollectionsPage,
  DocumentsPage,
  ExpensesPage,
  FollowUpsPage,
  HiringDecisionsPage,
  InterviewFeedbackPage,
  InterviewPanelsPage,
  InvoicesPage,
  JoiningTrackerPage,
  NotificationsPage,
  OfferApprovalsPage,
  OfferNegotiationsPage,
  OffersPage,
  OnboardingPage,
  PaymentsPage,
  PlacementFeesPage,
  PlacementsPage,
  RecruiterPerformancePage,
  RecruitersPage,
  ReplacementsPage,
  ResourceAllocationPage,
  ResumesPage,
  ScreeningPage,
  SubmissionsPage,
  TalentPoolsPage,
  TasksPage,
  TeamsPage,
  TimesheetsPage,
  VendorPaymentsPage,
  VendorsPage,
} from '@/features/modules/CandidateAndOpsModules';
import { EmptyState } from '@/components/common/EmptyState';

const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();
  return (
    <EmptyState
      title="Route not found"
      description="The page you requested does not exist in LEO TalentBridge."
      action={
        <button
          onClick={() => navigate('/dashboard')}
          className="h-9 rounded-input bg-primary px-4 text-xs font-medium text-primary-foreground"
        >
          Return to Dashboard
        </button>
      }
    />
  );
};

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <DashboardPage /> },
      { path: 'recruitment-leads', element: <LeadsPage /> },
      { path: 'clients', element: <ClientsPage /> },
      { path: 'clients/:id', element: <ClientDetailPage /> },
      { path: 'client-contacts', element: <ClientContactsPage /> },
      { path: 'proposals', element: <ProposalsPage /> },
      { path: 'agreements', element: <AgreementsPage /> },
      { path: 'departments', element: <DepartmentsPage /> },
      { path: 'job-requisitions', element: <RequisitionsPage /> },
      { path: 'job-openings', element: <JobOpeningsPage /> },
      { path: 'job-openings/:id', element: <JobOpeningDetailPage /> },
      { path: 'job-description-templates', element: <JDTemplatesPage /> },
      { path: 'vacancies', element: <VacanciesPage /> },
      { path: 'recruitment-projects', element: <RecruitmentProjectsPage /> },
      { path: 'candidates', element: <CandidatesPage /> },
      { path: 'candidates/:id', element: <CandidateDetailPage /> },
      { path: 'applications', element: <ApplicationsPage /> },
      { path: 'applications/:id', element: <ApplicationDetailPage /> },
      { path: 'talent-pools', element: <TalentPoolsPage /> },
      { path: 'resumes', element: <ResumesPage /> },
      { path: 'candidate-sources', element: <CandidateSourcesPage /> },
      { path: 'screening', element: <ScreeningPage /> },
      { path: 'submissions', element: <SubmissionsPage /> },
      { path: 'pipeline', element: <PipelinePage /> },
      { path: 'interview-calendar', element: <InterviewCalendarPage /> },
      { path: 'interview-panels', element: <InterviewPanelsPage /> },
      { path: 'interview-feedback', element: <InterviewFeedbackPage /> },
      { path: 'assessments', element: <AssessmentsPage /> },
      { path: 'hiring-decisions', element: <HiringDecisionsPage /> },
      { path: 'offer-approvals', element: <OfferApprovalsPage /> },
      { path: 'offers', element: <OffersPage /> },
      { path: 'offer-negotiations', element: <OfferNegotiationsPage /> },
      { path: 'joining-tracker', element: <JoiningTrackerPage /> },
      { path: 'onboarding', element: <OnboardingPage /> },
      { path: 'placements', element: <PlacementsPage /> },
      { path: 'replacements', element: <ReplacementsPage /> },
      { path: 'recruiters', element: <RecruitersPage /> },
      { path: 'teams', element: <TeamsPage /> },
      { path: 'tasks', element: <TasksPage /> },
      { path: 'follow-ups', element: <FollowUpsPage /> },
      { path: 'resource-allocation', element: <ResourceAllocationPage /> },
      { path: 'timesheets', element: <TimesheetsPage /> },
      { path: 'recruiter-performance', element: <RecruiterPerformancePage /> },
      { path: 'placement-fees', element: <PlacementFeesPage /> },
      { path: 'invoices', element: <InvoicesPage /> },
      { path: 'payments', element: <PaymentsPage /> },
      { path: 'collections', element: <CollectionsPage /> },
      { path: 'expenses', element: <ExpensesPage /> },
      { path: 'vendors', element: <VendorsPage /> },
      { path: 'vendor-payments', element: <VendorPaymentsPage /> },
      { path: 'profitability', element: <ProfitabilityPage /> },
      { path: 'reports', element: <ReportsPage /> },
      { path: 'notifications', element: <NotificationsPage /> },
      { path: 'documents', element: <DocumentsPage /> },
      { path: 'activity', element: <ActivityHistoryPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'about', element: <AboutPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
