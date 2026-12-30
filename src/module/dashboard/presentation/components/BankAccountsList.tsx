import { Box, Group, Progress, Skeleton, Stack, Text, UnstyledButton } from '@mantine/core';
import { IconChevronRight } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { ringShares, shareLabel, sumPositive } from '@/module/dashboard/domain/dashboardTotals';
import type { BalanceSheetLine } from '@/module/dashboard/domain/dashboardTypes';
import styles from './Details.module.css';
import { DashboardPager, useDashboardPage } from './DashboardPager';
import classes from './dashboard.module.css';
import { EmptyHint } from './EmptyHint';
import { formatIDR } from './dashboardFormat';

/** Dark to light by rank; accounts after the fifth share the last shade. */
const shades = ['blue.9', 'blue.6', 'blue.4', 'blue.3', 'blue.2', 'gray.4'];
const shadeOf = (rank: number) => shades[Math.min(rank, shades.length - 1)];

/* ---------- Bank & Cash Account Balances Widget ---------- */

export function BankAccountsList({
  accounts,
  loading,
  onOpenAccount,
}: Readonly<{
  accounts: BalanceSheetLine[];
  loading?: boolean;
  onOpenAccount?: (account: BalanceSheetLine) => void;
}>) {
  const { rows, pager, setPage } = useDashboardPage(accounts, 4);
  const { t } = useTranslation('dashboard');

  if (loading) {
    return (
      <Stack gap="xs">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} h={56} radius="md" />
        ))}
      </Stack>
    );
  }

  if (accounts.length === 0) {
    return <EmptyHint text={t('bankEmpty')} />;
  }

  const totalBalance = sumPositive(accounts.map((a) => a.balance));

  const negative = accounts.filter((a) => a.balance < 0).length;
  const widths = ringShares(
    accounts.map((account) => account.balance),
    1
  );
  return (
    <Stack gap="sm">
      {negative > 0 && (
        <Text size="xs" c="red.8">
          {t('negativeAccounts', { count: negative })}
        </Text>
      )}
      {totalBalance > 0 && (
        <Stack gap="sm">
          <Box>
            <Text size="xs" c="dimmed">
              {t(negative > 0 ? 'bankTotalPositive' : 'bankTotal')}
            </Text>
            <Text size="xl" fw={700} className={styles.money}>
              {formatIDR(totalBalance)}
            </Text>
          </Box>
          <Progress.Root size={10} radius="sm">
            {accounts.map((account, rank) => (
              <Progress.Section
                key={account.accountId ?? account.accountNumber ?? account.accountName}
                value={widths[rank]}
                color={shadeOf(rank)}
                aria-label={account.accountName}
                aria-valuetext={shareLabel(account.balance, totalBalance)}
              />
            ))}
          </Progress.Root>
        </Stack>
      )}
      <Box>
        {rows.map((account) => (
          <UnstyledButton
            key={account.accountId ?? account.accountNumber ?? account.accountName}
            className={`${classes.listRow} ${styles.account}`}
            onClick={() => onOpenAccount?.(account)}
          >
            <Group gap="xs" wrap="nowrap" align="baseline" miw={0}>
              <Box
                w={10}
                h={10}
                bg={account.balance > 0 ? shadeOf(accounts.indexOf(account)) : 'transparent'}
                style={{ borderRadius: 3, flexShrink: 0 }}
              />
              <Box miw={0}>
                <Text size="sm" fw={600} truncate title={account.accountName}>
                  {account.accountName}
                </Text>
                <Text size="xs" c="dimmed">
                  {account.accountNumber ?? t('bankAccountFallback')}
                </Text>
              </Box>
            </Group>
            <Box ta="right">
              <Text
                className={classes.numeric}
                size="sm"
                fw={700}
                c={account.balance < 0 ? 'red.8' : undefined}
              >
                {formatIDR(account.balance)}
              </Text>
              {account.balance > 0 && (
                <Text size="xs" c="dimmed">
                  {t('shareOfTotal', { share: shareLabel(account.balance, totalBalance) })}
                </Text>
              )}
            </Box>
            <IconChevronRight size={15} />
          </UnstyledButton>
        ))}
      </Box>
      <DashboardPager {...pager} onChange={setPage} />
    </Stack>
  );
}
