import { useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { Paper, Stack, Tabs } from '@mantine/core';
import {
  IconBook2,
  IconCash,
  IconChartBar,
  IconReceipt2,
  IconScale,
  IconWallet,
} from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { usePettyCashAccess } from '@/module/petty-cash/presentation/hooks/usePettyCashAccess';
import type { PettyCashFund } from '@/module/petty-cash/domain/pettyCashEntities';
import { AdvanceDetailDrawer } from '@/module/petty-cash/presentation/components/AdvanceDetailDrawer';
import { AdvanceStatusBanner } from '@/module/petty-cash/presentation/components/AdvanceStatusBanner';
import { AdvanceList } from '@/module/petty-cash/presentation/components/AdvanceList';
import { CashBookPanel } from '@/module/petty-cash/presentation/components/CashBookPanel';
import { CountDetailDrawer } from '@/module/petty-cash/presentation/components/CountDetailDrawer';
import { CountList } from '@/module/petty-cash/presentation/components/CountList';
import { FundOverview } from '@/module/petty-cash/presentation/components/FundOverview';
import { RecordCountButton } from '@/module/petty-cash/presentation/components/RecordCountButton';
import { ReplenishmentDetailDrawer } from '@/module/petty-cash/presentation/components/ReplenishmentDetailDrawer';
import { ReplenishmentList } from '@/module/petty-cash/presentation/components/ReplenishmentList';
import { ReportsPanel } from '@/module/petty-cash/presentation/components/ReportsPanel';
import { RequestAdvanceButton } from '@/module/petty-cash/presentation/components/RequestAdvanceButton';
import { RequestReplenishmentButton } from '@/module/petty-cash/presentation/components/RequestReplenishmentButton';
import { VoucherDetailDrawer } from '@/module/petty-cash/presentation/components/VoucherDetailDrawer';
import { VoucherList } from '@/module/petty-cash/presentation/components/VoucherList';
import classes from '@/module/petty-cash/presentation/pages/PettyCashPage.module.css';

interface Selection {
  id: string;
  open: boolean;
}

const closeSelection = (current: Selection | null): Selection | null =>
  current ? { ...current, open: false } : null;

/** Anyone with a part in the advance workflow sees the tab; the others would only get a refusal. */
const ADVANCE_MENUS = ['JP-PC', 'JP-PC-ADV', 'JP-PC-CST', 'JP-PC-APR', 'JP-PC-CTL'] as const;

const TABS = ['vouchers', 'counts', 'replenishments', 'advances', 'cashBook', 'reports'];

/**
 * Everything about one fund: position, rules, vouchers, cash counts, replenishments and the cash
 * book. Each drawer keeps its last id while it slides closed, so its body does not blank out.
 */
export function PettyCashWorkspace({
  fund,
  initialTab,
  initialAction,
  initialActionType,
  onCloseAction,
  switcher,
}: Readonly<{
  fund: PettyCashFund;
  initialTab?: string | null;
  initialAction?: string | null;
  initialActionType?: string | null;
  onCloseAction?: () => void;
  switcher?: ReactNode;
}>) {
  const { t } = useTranslation('pettyCash');
  const access = usePettyCashAccess();
  const canReadReports = access.can('JP-PC', 'read');
  const canSeeAdvances = ADVANCE_MENUS.some(
    (menu) => access.can(menu, 'read') || access.can(menu, 'update') || access.can(menu, 'create')
  );
  const [tab, setTab] = useState<string | null>(
    initialTab && TABS.includes(initialTab) ? initialTab : 'vouchers'
  );
  const [voucher, setVoucher] = useState<Selection | null>(
    initialActionType === 'voucher' && initialAction ? { id: initialAction, open: true } : null
  );
  const [count, setCount] = useState<Selection | null>(
    initialActionType === 'count' && initialAction ? { id: initialAction, open: true } : null
  );
  const [replenishment, setReplenishment] = useState<Selection | null>(
    initialActionType === 'replenishment' && initialAction
      ? { id: initialAction, open: true }
      : null
  );
  const [advance, setAdvance] = useState<Selection | null>(
    initialActionType === 'advance' && initialAction ? { id: initialAction, open: true } : null
  );

  const closeAction = (setter: Dispatch<SetStateAction<Selection | null>>) => {
    setter(closeSelection);
    onCloseAction?.();
  };

  return (
    <Stack gap="lg">
      <FundOverview fund={fund} switcher={switcher} />
      <AdvanceStatusBanner />
      <Paper withBorder radius="lg" p="md" bg="white">
        <Tabs
          value={
            (tab === 'reports' && !canReadReports) || (tab === 'advances' && !canSeeAdvances)
              ? 'vouchers'
              : tab
          }
          onChange={setTab}
          color="primary"
          variant="pills"
          radius="md"
          keepMounted={false}
        >
          <Tabs.List className={classes.tabsList} mb="md">
            <Tabs.Tab value="vouchers" leftSection={<IconReceipt2 size={16} />}>
              {t('workspace.tabs.vouchers')}
            </Tabs.Tab>
            <Tabs.Tab value="counts" leftSection={<IconScale size={16} />}>
              {t('workspace.tabs.counts')}
            </Tabs.Tab>
            <Tabs.Tab value="replenishments" leftSection={<IconCash size={16} />}>
              {t('workspace.tabs.replenishments')}
            </Tabs.Tab>
            {canSeeAdvances && (
              <Tabs.Tab value="advances" leftSection={<IconWallet size={16} />}>
                {t('workspace.tabs.advances')}
              </Tabs.Tab>
            )}
            <Tabs.Tab value="cashBook" leftSection={<IconBook2 size={16} />}>
              {t('workspace.tabs.cashBook')}
            </Tabs.Tab>
            {canReadReports && (
              <Tabs.Tab value="reports" leftSection={<IconChartBar size={16} />}>
                {t('workspace.tabs.reports')}
              </Tabs.Tab>
            )}
          </Tabs.List>
          <Tabs.Panel value="vouchers">
            <VoucherList
              fundId={fund.id}
              onSelectVoucher={(id) => setVoucher({ id, open: true })}
            />
          </Tabs.Panel>
          <Tabs.Panel value="counts">
            <CountList
              fundId={fund.id}
              action={<RecordCountButton fund={fund} />}
              onSelect={(id) => setCount({ id, open: true })}
            />
          </Tabs.Panel>
          <Tabs.Panel value="replenishments">
            <ReplenishmentList
              fundId={fund.id}
              action={<RequestReplenishmentButton fund={fund} />}
              onSelect={(id) => setReplenishment({ id, open: true })}
            />
          </Tabs.Panel>
          {canSeeAdvances && (
            <Tabs.Panel value="advances">
              <AdvanceList
                fundId={fund.id}
                action={<RequestAdvanceButton fund={fund} />}
                onSelect={(id) => setAdvance({ id, open: true })}
              />
            </Tabs.Panel>
          )}
          {canReadReports && (
            <Tabs.Panel value="reports">
              <ReportsPanel fundId={fund.id} />
            </Tabs.Panel>
          )}
          <Tabs.Panel value="cashBook">
            <CashBookPanel fundId={fund.id} pockets={fund.pockets} />
          </Tabs.Panel>
        </Tabs>
      </Paper>
      <VoucherDetailDrawer
        fund={fund}
        voucherId={voucher?.id ?? null}
        opened={Boolean(voucher?.open)}
        onClose={() => closeAction(setVoucher)}
      />
      <CountDetailDrawer
        countId={count?.id ?? null}
        opened={Boolean(count?.open)}
        onClose={() => closeAction(setCount)}
      />
      <ReplenishmentDetailDrawer
        replenishmentId={replenishment?.id ?? null}
        opened={Boolean(replenishment?.open)}
        onClose={() => closeAction(setReplenishment)}
      />
      <AdvanceDetailDrawer
        fund={fund}
        advanceId={advance?.id ?? null}
        opened={Boolean(advance?.open)}
        onClose={() => closeAction(setAdvance)}
      />
    </Stack>
  );
}
