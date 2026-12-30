import { useRef, useState } from 'react';
import { Box, Button, Drawer, Group, Skeleton, Text, TextInput } from '@mantine/core';
import { IconSearch } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { SaleSummary } from '../../domain/dashboardTypes';
import { DashboardPager, useDashboardPage } from './DashboardPager';
import { RecentInvoices } from './RecentInvoices';
import styles from './Details.module.css';

type Props = {
  title: string;
  opened: boolean;
  onClose: () => void;
  scope: string;
  error: boolean;
  loading: boolean;
  items: SaleSummary[];
  mode: 'remaining' | 'net' | 'total';
  onOpen: (item: SaleSummary) => void;
  onViewSales: () => void;
};
export function InvoiceDrawer({
  title,
  opened,
  onClose,
  scope,
  error,
  loading,
  items,
  mode,
  onOpen,
  onViewSales,
}: Readonly<Props>) {
  const { t } = useTranslation('dashboard');
  const [search, setSearch] = useState('');
  const list = useRef<HTMLDivElement>(null);
  const query = search.trim().toLowerCase();
  const filtered = query
    ? items.filter((item) =>
        [item.customerName || t('generalCustomer'), item.transactionNumber].some((field) =>
          field.toLowerCase().includes(query)
        )
      )
    : items;
  const { rows, pager, setPage } = useDashboardPage(filtered, 10);
  const changePage = (value: number) => {
    setPage(value);
    if (list.current) list.current.scrollTop = 0;
  };
  return (
    <Drawer.Root
      position="right"
      size="lg"
      opened={opened}
      onClose={onClose}
      padding={0}
      classNames={{ content: styles.drawer }}
    >
      <Drawer.Overlay />
      <Drawer.Content p={0} radius={0}>
        <Drawer.Header className={styles.drawerHeader}>
          <Drawer.Title className={styles.drawerTitle}>{title}</Drawer.Title>
          <Drawer.CloseButton aria-label={t('close')} />
        </Drawer.Header>
        <div className={styles.drawerDivider} aria-hidden="true" />
        <Drawer.Body className={styles.drawerBody}>
          <Box className={styles.tools}>
            <Text size="xs" c="dimmed">
              {error ? t('dataErrorDescription') : scope}
            </Text>
            {!error && (
              <TextInput
                mt="sm"
                type="search"
                aria-label={t('invoiceSearch')}
                placeholder={t('invoiceSearch')}
                leftSection={<IconSearch size={16} />}
                value={search}
                onChange={(e) => {
                  setSearch(e.currentTarget.value);
                  changePage(1);
                }}
              />
            )}
          </Box>
          <Box ref={list} className={styles.invoiceList}>
            {loading && <Skeleton h={280} radius="md" />}
            {!error &&
              !loading &&
              (query && !rows.length ? (
                <Text ta="center" py="xl" size="sm" c="dimmed">
                  {t('noMatches')}
                </Text>
              ) : (
                <RecentInvoices expanded mode={mode} items={rows} onOpen={onOpen} />
              ))}
          </Box>
        </Drawer.Body>
        <div className={styles.drawerDivider} aria-hidden="true" />
        <Box className={styles.drawerFooter}>
          {!error && <DashboardPager {...pager} onChange={changePage} />}
          <Group justify="flex-end" mt={error || !rows.length ? 0 : 'sm'}>
            <Button size="xs" variant="filled" color="primary" onClick={onViewSales}>
              {t('btnViewAllSales')}
            </Button>
          </Group>
        </Box>
      </Drawer.Content>
    </Drawer.Root>
  );
}
