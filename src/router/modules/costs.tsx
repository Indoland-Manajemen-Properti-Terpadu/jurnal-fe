import type { RouteObject } from 'react-router-dom';
import CostPage from '@/module/costs/presentation/pages/CostPage';
import { routes } from '../routes';

export const costsRoutes: RouteObject[] = [
  { path: routes.costs.main, element: <CostPage /> },
  { path: routes.costs.add, element: <CostPage /> },
  { path: routes.costs.detail, element: <CostPage /> },
  { path: routes.costs.edit, element: <CostPage /> },
];
