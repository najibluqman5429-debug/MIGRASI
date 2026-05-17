import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Combines tailwind classes with support for conditional classes and merging
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Calculates Juzuk from Quran page number (1-604)
 */
export function calculateJuz(page: number): number {
  if (page <= 0) return 0;
  if (page > 604) return 30;
  // Approximation based on standard Mushaf (around 20 pages per juz)
  return Math.ceil(page / 20);
}

/**
 * Format date to local Malay format
 */
export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('ms-MY', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    weekday: 'long',
  }).format(date);
}
