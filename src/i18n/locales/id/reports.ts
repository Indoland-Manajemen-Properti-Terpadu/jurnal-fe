import { reportsCommon } from './reportsCommon';
import { reportsCatalog } from './reportsCatalog';
import { reportsBalanceSheet } from './reportsBalanceSheet';
import { reportsLedger } from './reportsLedger';
import { reportsStatements } from './reportsStatements';
import { reportsProfitLoss } from './reportsProfitLoss';
import { reportsTrialBalance } from './reportsTrialBalance';
import { reportsAging } from './reportsAging';
import { reportsTransactionAnalysis } from './reportsTransactionAnalysis';

export const reports = {
  ...reportsCommon,
  ...reportsCatalog,
  ...reportsBalanceSheet,
  ...reportsLedger,
  ...reportsStatements,
  ...reportsProfitLoss,
  ...reportsTrialBalance,
  ...reportsAging,
  ...reportsTransactionAnalysis,
};
