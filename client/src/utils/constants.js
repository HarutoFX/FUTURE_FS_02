export const LEAD_STATUSES = ['New', 'Contacted', 'Converted'];

export const LEAD_SOURCES = [
  'Website Form',
  'Contact Page',
  'Landing Page',
  'Referral',
  'Other',
];

export const STATUS_STYLES = {
  New: {
    badge:
      'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-800',
    dot: 'bg-sky-500 dark:bg-sky-400',
  },
  Contacted: {
    badge:
      'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800',
    dot: 'bg-amber-500 dark:bg-amber-400',
  },
  Converted: {
    badge:
      'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800',
    dot: 'bg-emerald-500 dark:bg-emerald-400',
  },
};
