import React, { useState } from 'react';
import { BRAND } from '@/config/brand';
import { cn } from '@/utils/cn';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  inverted?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className,
  size = 'md',
  showText = false,
  inverted = false,
}) => {
  const [src, setSrc] = useState<string>(BRAND.localLogoPath);

  const heightClass =
    size === 'sm' ? 'h-7' : size === 'lg' ? 'h-12' : 'h-9';

  return (
    <div className={cn('flex items-center gap-2.5 shrink-0', className)}>
      <img
        src={src}
        alt={BRAND.companyName}
        onError={() => {
          if (src !== BRAND.officialLogoUrl) {
            setSrc(BRAND.officialLogoUrl);
          }
        }}
        className={cn(heightClass, 'w-auto object-contain shrink-0')}
        loading="eager"
      />
      {showText && (
        <div className="min-w-0 leading-tight">
          <div
            className={cn(
              'font-heading font-semibold text-sm truncate',
              inverted ? 'text-white' : 'text-foreground'
            )}
          >
            {BRAND.shortName}
          </div>
          <div
            className={cn(
              'text-[10px] truncate',
              inverted ? 'text-sidebar-muted' : 'text-muted-foreground'
            )}
          >
            {BRAND.companyName}
          </div>
        </div>
      )}
    </div>
  );
};
