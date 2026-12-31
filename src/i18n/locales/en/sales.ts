import { salesCommon } from './salesCommon';
import { salesForm } from './salesForm';
import { salesList } from './salesList';
import { salesPay } from './salesPay';
import { salesPublic } from './salesPublic';
import { salesView } from './salesView';
import { salesOverview } from './salesOverview';

export const sales = {
  period: {
    label: 'Period',
    month: 'This month',
    lastMonth: 'Last month',
    quarter: 'This quarter',
    year: 'This year',
    lastYear: 'Last year',
    custom: 'Other dates',
    all: 'All dates',
    from: 'Period: from date',
    to: 'Period: to date',
    searchAll: 'Search results from all dates.',
    reversed: 'The start date cannot be after the end date.',
    since: 'Since {date}',
    until: 'Until {date}',
    outside: '{count} unpaid invoices worth {amount} outside this period.',
    salesTitle: 'Sales {period}',
    export: 'Export',
    exportFailed: 'Export failed. Try again.',
  },
  ...salesList,
  ...salesForm,
  ...salesPay,
  ...salesPublic,
  ...salesView,
  ...salesOverview,
  ...salesCommon,
};
