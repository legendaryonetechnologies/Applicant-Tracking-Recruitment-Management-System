import React from 'react';
import { cn } from '@/utils/cn';

type Tone = 'completed' | 'scheduled' | 'pending' | 'rejected' | 'decision' | 'inactive' | 'primary';

const STATUS_TONE_MAP: Record<string, Tone> = {
  // Completed / Positive
  Active: 'completed',
  Approved: 'completed',
  'Recorded Accepted': 'completed',
  'Recorded Joined': 'completed',
  Joined: 'completed',
  Paid: 'completed',
  Completed: 'completed',
  Won: 'completed',
  Converted: 'completed',
  'Converted to Opening': 'completed',
  Posted: 'completed',
  Reviewed: 'completed',
  'Proceed to Interview': 'completed',
  'Guarantee Period Completed': 'completed',
  'Guarantee Period Active': 'completed',
  'Guarantee Active': 'completed',
  'Evidence Recorded': 'completed',
  Available: 'completed',
  Confirmed: 'completed',
  'Fictional Permission Recorded': 'completed',

  // Scheduled / Informational
  Open: 'scheduled',
  Sourcing: 'scheduled',
  Scheduled: 'scheduled',
  Issued: 'scheduled',
  'Issued — Demo Record': 'scheduled',
  'Submitted — Demo Record': 'scheduled',
  'Submitted to Client — Demo': 'scheduled',
  'Interview Scheduled': 'scheduled',
  'Interview Requested': 'scheduled',
  'In Progress': 'scheduled',
  'Assigned — Demo Record': 'scheduled',
  'Client Review': 'scheduled',
  Contacted: 'scheduled',
  Qualified: 'scheduled',
  New: 'scheduled',
  'Offer Recorded': 'scheduled',
  'Offer Accepted': 'completed',
  Eligible: 'scheduled',
  Invoiced: 'scheduled',

  // Pending / Review
  Pending: 'pending',
  'Review Pending': 'pending',
  'Under Review': 'pending',
  'Approval Pending': 'pending',
  'Screening Pending': 'pending',
  'Assessment Pending': 'pending',
  'Confirmation Pending': 'pending',
  'Documents Pending': 'pending',
  'Partially Paid': 'pending',
  'Partially Filled': 'pending',
  'Further Information Required': 'pending',
  'Clarification Required': 'pending',
  'Joining Pending': 'pending',
  Rescheduled: 'pending',
  Negotiation: 'pending',
  'Expiring Soon': 'pending',
  'Review Required': 'pending',
  Partial: 'pending',
  Medium: 'pending',
  High: 'pending',
  'Availability Pending': 'pending',

  // Decision Required
  'Decision Pending': 'decision',
  'Proceed to Offer Review': 'decision',
  'Interview Review': 'decision',
  'Offer Stage': 'decision',
  'Eligibility Review': 'decision',
  'Replacement Review': 'decision',
  'Replacement Requested': 'decision',
  'Replacement In Progress': 'decision',
  'Approved Replacement': 'decision',
  'Further Discussion Required': 'decision',
  'Requirements Recorded': 'decision',
  'Proposal Prepared': 'decision',
  'Screening Recorded': 'decision',
  Urgent: 'rejected',

  // Rejected / Withdrawn / Overdue
  Rejected: 'rejected',
  'Not Selected': 'rejected',
  'Not Selected — Recorded Decision': 'rejected',
  'Not Proceeding': 'rejected',
  Withdrawn: 'rejected',
  'Recorded Declined': 'rejected',
  Overdue: 'rejected',
  Lost: 'rejected',
  Cancelled: 'rejected',
  Voided: 'rejected',
  Expired: 'rejected',
  'No-Show Recorded': 'rejected',
  Restricted: 'rejected',

  // Inactive / Draft
  Draft: 'inactive',
  'On Hold': 'inactive',
  Inactive: 'inactive',
  Archived: 'inactive',
  Closed: 'inactive',
  None: 'inactive',
  Superseded: 'inactive',
  Low: 'inactive',
  'On Leave': 'inactive',
};

const TONE_CLASSES: Record<Tone, string> = {
  completed: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
  scheduled: 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800',
  pending: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
  rejected: 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800',
  decision: 'bg-violet-50 text-violet-800 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-800',
  inactive: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-700',
  primary: 'bg-surface-secondary text-primary border-border',
};

const DOT_CLASSES: Record<Tone, string> = {
  completed: 'bg-emerald-600',
  scheduled: 'bg-blue-600',
  pending: 'bg-amber-600',
  rejected: 'bg-red-600',
  decision: 'bg-violet-600',
  inactive: 'bg-slate-500',
  primary: 'bg-primary',
};

interface StatusBadgeProps {
  status: string;
  tone?: Tone;
  className?: string;
  hideDot?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  tone,
  className,
  hideDot = false,
}) => {
  const resolvedTone = tone ?? STATUS_TONE_MAP[status] ?? 'inactive';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11.5px] font-medium whitespace-nowrap',
        TONE_CLASSES[resolvedTone],
        className
      )}
    >
      {!hideDot && <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', DOT_CLASSES[resolvedTone])} />}
      <span>{status}</span>
    </span>
  );
};
