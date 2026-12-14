import type { RouteObject } from 'react-router-dom';
import CashAdvancePage from '@/module/cash-advance/presentation/pages/CashAdvancePage';
import { routes } from '../routes';

export const cashAdvanceRoutes: RouteObject[] = [
  { path: routes.cashAdvances.main, element: <CashAdvancePage /> },
  { path: routes.cashAdvances.detail, element: <CashAdvancePage /> },
];
