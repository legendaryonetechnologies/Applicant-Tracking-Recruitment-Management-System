import React from 'react';
import { BRAND } from '@/config/brand';
import { cn } from '@/utils/cn';

interface DeveloperCreditProps {
  className?: string;
  subtle?: boolean;
}

export const DeveloperCredit: React.FC<DeveloperCreditProps> = ({
  className,
  subtle = true,
}) => {
  return (
    <span
      className={cn(
        'text-xs inline-flex items-center gap-1',
        subtle ? 'text-muted-foreground' : 'text-foreground',
        className
      )}
    >
      <span>Powered by</span>
      <a
        href={BRAND.website}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium underline underline-offset-2 decoration-current/40 hover:decoration-current transition-colors"
      >
        {BRAND.companyName}
      </a>
    </span>
  );
};
