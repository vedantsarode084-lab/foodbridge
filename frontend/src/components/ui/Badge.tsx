import React from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'emerald' | 'amber' | 'red' | 'blue' | 'slate';
  className?: string;
}

export default function Badge({ children, variant = 'slate', className }: BadgeProps) {
  const variants = {
    emerald: 'bg-[#10B9811A] text-[#059669] border-transparent',
    amber: 'bg-[#FEF3C7] text-[#F59E0B] border-transparent',
    red: 'bg-[#FEE2E2] text-[#EF4444] border-transparent',
    blue: 'bg-blue-50 text-blue-600 border-transparent',
    slate: 'bg-[#F3F4F6] text-[#6B7280] border-transparent',
  };

  return (
    <span className={cn(
      'px-2.5 py-1 rounded-full text-[0.75rem] font-semibold capitalize',
      variants[variant],
      className
    )}>
      {children}
    </span>
  );
}
