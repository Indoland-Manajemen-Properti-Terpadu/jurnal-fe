import { Navigate, type RouteObject } from 'react-router-dom';
import { BudgetIncomeStatementPage } from '@/module/budgeting';
import {
  AgingReportPage,
  BalanceSheetPage,
  BusinessSummaryPage,
  CashFlowPage,
  EquityChangesPage,
  GeneralLedgerPage,
  IncomeStatementPage,
  ReportCatalogPage,
  TrialBalancePage,
  TransactionAnalysisPage,
} from '@/module/reports';
import { routes } from '../routes';

export const reportsRoutes: RouteObject[] = [
  { path: routes.reports.main, element: <ReportCatalogPage /> },
  { path: routes.reports.receivableAging, element: <AgingReportPage kind="receivable" /> },
  { path: routes.reports.payableAging, element: <AgingReportPage kind="payable" /> },
  { path: routes.reports.balanceSheet, element: <BalanceSheetPage /> },
  { path: routes.reports.trialBalance, element: <TrialBalancePage /> },
  { path: routes.reports.incomeStatement, element: <IncomeStatementPage /> },
  {
    path: routes.reports.incomeStatementBudget,
    element: <BudgetIncomeStatementPage />,
  },
  { path: routes.reports.cashFlow, element: <CashFlowPage /> },
  { path: routes.reports.businessSummary, element: <BusinessSummaryPage /> },
  { path: routes.reports.generalLedger, element: <GeneralLedgerPage /> },
  { path: routes.reports.equityChanges, element: <EquityChangesPage /> },
  { path: routes.reports.salesAnalysis, element: <TransactionAnalysisPage kind="sales" /> },
  { path: routes.reports.purchaseAnalysis, element: <TransactionAnalysisPage kind="purchases" /> },
  {
    path: routes.reports.budgetManagement,
    element: <Navigate to={routes.budgeting.planning} replace />,
  },
];
