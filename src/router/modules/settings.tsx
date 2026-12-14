import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import type { RouteObject } from 'react-router-dom';
import {
  AccountMappingPage,
  ApprovalFlowPage,
  CompanySettingPage,
  DepartmentPage,
  GeneralSettingPage,
  NumberFormatPage,
  PaymentMethodPage,
  PaymentTermFormPage,
  PaymentTermPage,
  SitesPage,
  TagSettingPage,
  TaxSettingPage,
} from '@/module/settings';
import { ProfilePage } from '@/module/profile';
import { AppShellLayout } from '@/components/AppShellLayout';
import { OpnameAccountsSection } from '@/module/inventory';
import { defaultSettingsPath } from '@/components/Navbar/settingsMenu';
import { routes } from '../routes';

function AccountMappingSettingsRoute() {
  const [opnameCount, setOpnameCount] = useState(0);

  return (
    <AccountMappingPage
      opnameCount={opnameCount}
      opnameSection={(search) => (
        <OpnameAccountsSection onCountChange={setOpnameCount} search={search} />
      )}
    />
  );
}

export const settingsRoutes: RouteObject[] = [
  // No settings landing page: each category is a sub-menu in the sidebar.
  { path: routes.settings.main, element: <Navigate to={defaultSettingsPath} replace /> },
  { path: routes.settings.general, element: <GeneralSettingPage /> },
  { path: routes.settings.company, element: <CompanySettingPage /> },
  { path: routes.settings.sites, element: <SitesPage /> },
  { path: routes.settings.approvalFlow, element: <ApprovalFlowPage /> },
  {
    path: routes.settings.accountMapping,
    element: <AccountMappingSettingsRoute />,
  },
  { path: routes.settings.taxes, element: <TaxSettingPage /> },
  { path: routes.settings.paymentTerms, element: <PaymentTermPage /> },
  // Forms use the full width, so they sit in the app shell without the settings side menu.
  {
    path: routes.settings.paymentTermNew,
    element: (
      <AppShellLayout>
        <PaymentTermFormPage />
      </AppShellLayout>
    ),
  },
  {
    path: routes.settings.paymentTermEdit,
    element: (
      <AppShellLayout>
        <PaymentTermFormPage />
      </AppShellLayout>
    ),
  },
  { path: routes.settings.paymentMethods, element: <PaymentMethodPage /> },
  { path: routes.settings.numberFormats, element: <NumberFormatPage /> },
  { path: routes.settings.tags, element: <TagSettingPage /> },
  { path: routes.settings.departments, element: <DepartmentPage /> },
  {
    path: routes.profile,
    element: <ProfilePage />,
  },
  { path: routes.profileAccount, element: <ProfilePage section="account" /> },
  { path: routes.profileSecurity, element: <ProfilePage section="security" /> },
  { path: routes.profileAccess, element: <ProfilePage section="access" /> },
];
