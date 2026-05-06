import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Generate serial numbers for requests e.g. DA-2026-001
export function generateRequestNumber(currentYearCount: number, year: number): string {
  const countStr = String(currentYearCount + 1).padStart(3, '0');
  return `DA-${year}-${countStr}`;
}
