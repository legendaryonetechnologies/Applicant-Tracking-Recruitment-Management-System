import React from 'react';
import { ExternalLink, ShieldCheck } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { BrandLogo } from '@/components/branding/BrandLogo';
import { DeveloperCredit } from '@/components/branding/DeveloperCredit';
import { PageHeader } from '@/components/common/PageHeader';

export const AboutPage: React.FC = () => {
  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title={`About ${BRAND.shortName}`}
        description={BRAND.tagline}
        badge={`v${BRAND.version}`}
      />

      <div className="rounded-card border border-border bg-surface p-6 shadow-card flex flex-col sm:flex-row items-start gap-6">
        <BrandLogo size="lg" />
        <div className="space-y-2">
          <h2 className="font-heading text-xl font-bold text-foreground">{BRAND.fullName}</h2>
          <p className="text-sm text-muted-foreground">
            {BRAND.companyName} — <em>{BRAND.companyTagline}</em>
          </p>
          <p className="text-sm text-foreground/90 leading-relaxed">
            LEO TalentBridge is a centralized, frontend-only enterprise recruitment management demonstration platform built for staffing agencies, executive search firms, HR consultancies, and corporate talent acquisition departments.
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-4 text-xs">
            <a
              href={BRAND.website}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
            >
              Visit {BRAND.companyName} <ExternalLink className="h-3 w-3" />
            </a>
            <DeveloperCredit subtle={false} />
          </div>
        </div>
      </div>

      <div className="rounded-card border border-amber-200 bg-surface-warm p-5 space-y-2">
        <div className="flex items-center gap-2 font-heading font-semibold text-sm text-[#5C3A2E] dark:text-[#FFD6C6]">
          <ShieldCheck className="h-4 w-4" />
          Demonstration Environment &amp; Responsible Use Notice
        </div>
        <ul className="list-disc pl-5 text-xs text-[#5C3A2E]/90 dark:text-[#FFD6C6]/90 space-y-1">
          <li>All candidate profiles, job openings, resumes, interviews, offers, and financial records are strictly fictional.</li>
          <li>No backend server, external database, API keys, email/SMS/WhatsApp delivery, or payment processing is used.</li>
          <li>No hiring, screening, rejection, or offer decisions are automated — human review is required at every decision point.</li>
          <li>Local browser IndexedDB storage is designed for demonstration only and is unsuitable for sensitive production recruitment data.</li>
          <li>Role-based permissions in the header are simulated for demonstration purposes, not production-grade security.</li>
        </ul>
      </div>

      <div className="rounded-card border border-border bg-surface p-5">
        <h3 className="font-heading text-base font-semibold mb-3">Technology Stack</h3>
        <div className="flex flex-wrap gap-2 text-xs">
          {[
            'React 19', 'TypeScript (Strict)', 'Vite', 'Tailwind CSS', 'Radix UI', 'Lucide React',
            'React Router', 'Recharts', 'Zustand', 'Dexie.js (IndexedDB)', 'TanStack Table',
            'dnd-kit', 'date-fns', 'jsPDF & AutoTable', 'ExcelJS', 'Sonner', 'Vitest',
          ].map((tech) => (
            <span key={tech} className="rounded-full bg-surface-secondary border border-border px-3 py-1 font-medium text-primary">
              {tech}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
