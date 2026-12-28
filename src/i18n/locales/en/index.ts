import { common } from './common';
import { navigation } from './navigation';
import { journal } from './journal';
import { settings } from './settings';
import { settingsPages } from './settingsPages';
import { settingsDepartments } from './settingsDepartments';
import { settingsCompany } from './settingsCompany';
import { pendingChanges } from './pendingChanges';
import { assets } from './assets';
import { assetImports } from './assetImports';
import { assetWriteOffs } from './assetWriteOffs';
import { contactDetail } from './contactDetail';
import { contacts } from './contacts';
import { saleDetail } from './saleDetail';
import { sales } from './sales';
import { salesQuotes } from './salesQuotes';
import { salesOrders } from './salesOrders';
import { salesBulk } from './salesBulk';
import { salesReturns } from './salesReturns';
import { salesReceivables } from './salesReceivables';
import { dashboard } from './dashboard';
import { plannedModules } from './plannedModules';
import { landing } from './landing';
import { profile } from './profile';
import { purchases } from './purchases';
import { products } from './products';
import { warehouses } from './warehouses';
import { stockMovements } from './stockMovements';
import { stockTake } from './stockTake';
import { periodClosing } from './periodClosing';
import { beginningBalances } from './beginningBalances';
import { bankStatements } from './bankStatements';
import { journalEntries } from './journalEntries';
import { chartOfAccounts } from './chartOfAccounts';
import { reconciliation } from './reconciliation';
import { accountLedger } from './accountLedger';
import { reports } from './reports';
import { bankCash } from './bankCash';
import { bankConnection } from './bankConnection';
import { pettyCash } from './pettyCash';
import { userManagement } from './userManagement';
import { authentication } from './authentication';
import { costs } from './costs';
import { budgeting } from './budgeting';
import { needActions } from './needActions';

export const en = {
  common,
  navigation,
  journal,
  settings: { ...settings, ...settingsPages, ...settingsDepartments, ...settingsCompany },
  pendingChanges,
  assets,
  assetImports,
  assetWriteOffs,
  contactDetail,
  contacts,
  saleDetail,
  sales,
  salesQuotes,
  salesOrders,
  salesBulk,
  salesReturns,
  salesReceivables,
  dashboard,
  plannedModules,
  landing,
  profile,
  purchases,
  products,
  warehouses,
  stockMovements,
  stockTake,
  periodClosing,
  beginningBalances,
  bankStatements,
  journalEntries,
  chartOfAccounts,
  reconciliation,
  accountLedger,
  reports,
  bankCash,
  bankConnection,
  pettyCash,
  userManagement,
  authentication,
  costs,
  budgeting,
  needActions,
};

export default en;
