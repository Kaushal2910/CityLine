import { format, formatDistanceToNowStrict, isThisYear, parseISO } from 'date-fns';

const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const currencyPrecise = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const money = (value: number | null | undefined) => currency.format(Number(value ?? 0));

export const moneyPrecise = (value: number | null | undefined) => currencyPrecise.format(Number(value ?? 0));

export const compactMoney = (value: number | null | undefined) => {
  const amount = Number(value ?? 0);
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(1)}Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(1)}k`;
  return `₹${Math.round(amount)}`;
};

export const dateShort = (iso: string | null | undefined) => {
  if (!iso) return '—';
  const date = parseISO(iso);
  return isThisYear(date) ? format(date, 'd MMM') : format(date, 'd MMM yyyy');
};

export const dateFull = (iso: string | null | undefined) => {
  if (!iso) return '—';
  return format(parseISO(iso), 'd MMMM yyyy');
};

export const dateTime = (iso: string | null | undefined) => {
  if (!iso) return '—';
  return format(parseISO(iso), 'd MMM, HH:mm');
};

export const timeOnly = (iso: string | null | undefined) => {
  if (!iso) return '—';
  return format(parseISO(iso), 'HH:mm');
};

export const relative = (iso: string | null | undefined) => {
  if (!iso) return '—';
  return formatDistanceToNowStrict(parseISO(iso), { addSuffix: true });
};

export const percent = (value: number) => `${Math.round(value * 100)}%`;

export const titleCase = (value: string) =>
  value
    .toLowerCase()
    .split(/[\s_]+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

export const initialsOf = (name: string) => {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const dayOfWeek = (iso: string | null | undefined) => {
  if (!iso) return '';
  return format(parseISO(iso), 'EEEE');
};

export const monthYear = (iso: string) => format(parseISO(iso), 'MMM yyyy');
