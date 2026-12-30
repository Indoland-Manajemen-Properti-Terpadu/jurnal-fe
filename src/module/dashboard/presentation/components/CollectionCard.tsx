import { useState } from 'react';
import { Group, SegmentedControl, Text } from '@mantine/core';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import type { SaleSummary } from '@/module/dashboard/domain/dashboardTypes';
import type { PartyBalance } from '@/module/dashboard/domain/partyBalances';
import { routes } from '@/router/routes';
import { CardHeader } from './CardHeader';
import { CardLink } from './CardLink';
import { GlassCard } from './GlassCard';
import { RecentInvoices } from './RecentInvoices';
import { TopDebtorsList } from './TopDebtorsList';

type Tab = 'debtors' | 'invoices';
type List<T> = { items: T[]; loading: boolean; error: boolean };

/** Customers to collect from and the latest invoices; a list the role may not read is left out. */
export function CollectionCard({
  debtors,
  invoices,
  onOpenDebtor,
}: Readonly<{
  debtors?: List<PartyBalance>;
  invoices?: List<SaleSummary>;
  onOpenDebtor: (party: PartyBalance) => void;
}>) {
  const navigate = useNavigate();
  const { t } = useTranslation('dashboard');
  const [chosen, setChosen] = useState<Tab>('debtors');
  const tabs = [
    ...(debtors ? [{ label: t('tabTopDebtors'), value: 'debtors' }] : []),
    ...(invoices ? [{ label: t('tabRecentInvoices'), value: 'invoices' }] : []),
  ];
  const tab = tabs.some((item) => item.value === chosen) ? chosen : tabs[0]?.value;
  const link = invoices ? (
    <CardLink label={t('btnViewAllSales')} onClick={() => navigate(routes.sales.main)} />
  ) : undefined;
  const active = tab === 'debtors' ? debtors : invoices;
  return (
    <GlassCard h="100%">
      {tabs.length > 1 ? (
        <Group justify="space-between" align="center" mb="md" wrap="wrap" gap="xs">
          <SegmentedControl
            size="xs"
            radius="md"
            value={tab}
            onChange={(value) => setChosen(value as Tab)}
            data={tabs}
          />
          {link}
        </Group>
      ) : (
        <CardHeader title={tabs[0]?.label ?? ''} right={link} />
      )}
      {active?.error && (
        <Text size="sm" c="dimmed">
          {t('dataErrorDescription')}
        </Text>
      )}
      {!active?.error && tab === 'debtors' && debtors && (
        <TopDebtorsList
          parties={debtors.items}
          loading={debtors.loading}
          emptyText={t('debtorsEmpty')}
          unit={t('invoiceUnit')}
          onOpen={onOpenDebtor}
        />
      )}
      {!active?.error && tab === 'invoices' && invoices && (
        <RecentInvoices
          items={invoices.items}
          loading={invoices.loading}
          onOpen={(sale) => navigate(routes.sales.detail.replace(':id', sale.id))}
        />
      )}
    </GlassCard>
  );
}
