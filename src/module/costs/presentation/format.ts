export const formatExpenseAmount = (amount: number, language: string) =>
  new Intl.NumberFormat(language === 'en' ? 'en-US' : 'id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount || 0);

export const formatExpenseCompactAmount = (amount: number, language: string) =>
  new Intl.NumberFormat(language === 'en' ? 'en-US' : 'id-ID', {
    style: 'currency',
    currency: 'IDR',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(amount || 0);

export const formatExpenseDate = (value: string | null | undefined, language: string) =>
  value
    ? new Intl.DateTimeFormat(language === 'en' ? 'en-US' : 'id-ID', {
        timeZone: 'Asia/Jakarta',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }).format(new Date(value))
    : '—';

export const formatExpenseLongDate = (value: string | null | undefined, language: string) =>
  value
    ? new Intl.DateTimeFormat(language === 'en' ? 'en-US' : 'id-ID', {
        timeZone: 'Asia/Jakarta',
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      }).format(new Date(value))
    : '—';

export const formatExpenseDateTime = (value: string | null | undefined, language: string) =>
  value
    ? new Intl.DateTimeFormat(language === 'en' ? 'en-US' : 'id-ID', {
        timeZone: 'Asia/Jakarta',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(value))
    : '—';

const statusTones = {
  PENDING_VERIFICATION: 'orange',
  PENDING_APPROVAL: 'blue',
  RETURNED: 'orange',
  REJECTED: 'red',
  CANCELLED: 'gray',
  overdue: 'red',
  POSTED: 'teal',
  paid: 'teal',
  partial: 'orange',
  unpaid: 'blue',
} as const;

export const expenseStatusTone = (status: string) =>
  statusTones[status as keyof typeof statusTones] || 'gray';
