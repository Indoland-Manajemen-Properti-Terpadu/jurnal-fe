import { Navigate, type RouteObject } from 'react-router-dom';
import { BudgetPlanningPage } from '@/module/budgeting';
import { routes } from '../routes';

export const budgetingRoutes: RouteObject[] = [
  { path: routes.budgeting.planning, element: <BudgetPlanningPage /> },
  {
    path: routes.budgeting.budgetManagement,
    element: <Navigate to={routes.budgeting.planning} replace />,
  },
];
