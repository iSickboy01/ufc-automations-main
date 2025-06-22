import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return 'Never'
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const fetcher = (...args: [any]) =>
  fetch(...args).then((res) => res.json());

export function generateId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36)
}