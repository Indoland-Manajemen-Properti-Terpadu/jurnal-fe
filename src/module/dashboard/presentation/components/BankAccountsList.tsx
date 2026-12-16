import { Box, Progress, Skeleton, Stack, Text, UnstyledButton } from '@mantine/core';
import { IconChevronRight } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { sumPositive } from '@/module/dashboard/domain/dashboardTotals';
import type { BalanceSheetLine } from '@/module/dashboard/domain/dashboardTypes';
import styles from './Details.module.css';
import { DashboardPager, useDashboardPage } from './DashboardPager';
import classes from './dashboard.module.css';
import { EmptyHint } from './EmptyHint';
import { formatIDR } from './dashboardFormat';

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
  const { t, currentLanguage } = useTranslation('dashboard');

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
  const percent = new Intl.NumberFormat(currentLanguage === 'id' ? 'id-ID' : 'en-US', {
    style: 'percent',
    maximumFractionDigits: 1,
  });
  return (
    <Stack gap="sm">
      {negative > 0 && (
        <Text size="xs" c="red.8">
          {t('negativeAccounts', { count: negative })}
        </Text>
      )}
      <Box>
        {rows.map((account) => {
          const ratio = totalBalance > 0 ? Math.max(0, account.balance) / totalBalance : 0;
          return (
            <UnstyledButton
              key={account.accountId ?? account.accountNumber ?? account.accountName}
              className={styles.account}
              onClick={() => onOpenAccount?.(account)}
            >
              <Box miw={0}>
                <Text size="sm" fw={600} truncate title={account.accountName}>
                  {account.accountName}
                </Text>
                <Text size="xs" c="dimmed">
                  {account.accountNumber ?? t('bankAccountFallback')}
                </Text>
              </Box>
              <Box className={styles.share}>
                <Progress
                  size={6}
                  value={ratio * 100}
                  color="blue.6"
                  aria-label={account.accountName}
                />
                <Text size="xs" ta="right" c="dimmed">
                  {ratio > 0 && ratio < 0.001 ? `<${percent.format(0.001)}` : percent.format(ratio)}
                </Text>
              </Box>
              <Text
                ta="right"
                className={classes.numeric}
                size="sm"
                fw={700}
                c={account.balance < 0 ? 'red.8' : undefined}
              >
                {formatIDR(account.balance)}
              </Text>
              <IconChevronRight size={15} />
            </UnstyledButton>
          );
        })}
      </Box>
      <DashboardPager {...pager} onChange={setPage} />
    </Stack>
  );
}
