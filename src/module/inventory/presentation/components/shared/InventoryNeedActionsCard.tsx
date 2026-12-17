import dialogClasses from '@/components/NeedActionsDialog/NeedActionsDialog.module.css';
import { useState } from 'react';
import {
  Alert,
  Badge,
  Box,
  Button,
  Group,
  Modal,
  Pagination,
  Paper,
  SegmentedControl,
  Skeleton,
  Stack,
  Text,
  ThemeIcon,
} from '@mantine/core';
import { IconAlertCircle, IconBell } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import {
  inventoryNeedActionCategory,
  inventoryNeedActionWaitingDays,
  type InventoryNeedActionFilter,
} from '@/module/inventory/domain/needActionCategory';
import classes from './InventoryNeedActionsCard.module.css';

const PAGE_SIZE = 5;

export interface InventoryNeedActionItem {
  key: string;
  title: string;
  reference: string;
  description: string;
  meta?: string[];
  actionLabel: string;
  href: string;
  waitingSince?: string | null;
  overdue?: boolean;
}

export interface InventoryNeedActionsCopy {
  trigger: string;
  title: string;
  subtitle: string;
  close: string;
  loadFailed: string;
  retry: string;
  emptyTitle: string;
  emptyBody: string;
  emptyFilterTitle: string;
  emptyFilterBody: string;
  filterLabel: string;
  filters: Record<InventoryNeedActionFilter, (count: number) => string>;
  waitingToday: string;
  waitingDays: (count: number) => string;
  paginationLabel: string;
  showing: (from: number, to: number, total: number) => string;
}

interface Props {
  items: readonly InventoryNeedActionItem[];
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  copy: InventoryNeedActionsCopy;
}

export function InventoryNeedActionsCard({
  items,
  loading,
  failed,
  onRetry,
  copy,
}: Readonly<Props>) {
  const [opened, setOpened] = useState(false);
  const [filter, setFilter] = useState<InventoryNeedActionFilter>('all');
  const [page, setPage] = useState(1);
  const now = Date.now();
  const counts: Record<InventoryNeedActionFilter, number> = {
    all: items.length,
    longRunning: items.filter((item) => inventoryNeedActionCategory(item, now) === 'longRunning')
      .length,
    overdue: items.filter((item) => inventoryNeedActionCategory(item, now) === 'overdue').length,
    new: items.filter((item) => inventoryNeedActionCategory(item, now) === 'new').length,
  };
  const filteredItems =
    filter === 'all'
      ? items
      : items.filter((item) => inventoryNeedActionCategory(item, now) === filter);
  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visible = filteredItems.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const from = filteredItems.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const to = from + visible.length - 1;
  const segmentOptions = (['all', 'longRunning', 'overdue', 'new'] as const).map((value) => ({
    value,
    label: copy.filters[value](counts[value]),
  }));
  const actionColor = items.length > 0 ? 'red' : 'primary';

  if (!loading && !failed && items.length === 0) return null;

  return (
    <>
      <Button
        variant="light"
        color={actionColor}
        leftSection={<IconBell size={18} />}
        loading={loading}
        onClick={() => {
          setFilter('all');
          setPage(1);
          setOpened(true);
        }}
      >
        {copy.trigger}
        {items.length > 0 && (
          <Badge ml="xs" size="sm" color={actionColor} variant="filled">
            {items.length}
          </Badge>
        )}
      </Button>

      <Modal
        opened={opened}
        onClose={() => setOpened(false)}
        centered
        size="lg"
        title={
          <Group gap="sm" wrap="nowrap">
            <ThemeIcon size={32} radius="md" color="primary" variant="light">
              <IconBell size={16} />
            </ThemeIcon>
            <Box>
              <Text size="sm" fw={700}>
                {copy.title}
              </Text>
              <Text size="xs" c="dimmed">
                {copy.subtitle}
              </Text>
            </Box>
          </Group>
        }
        classNames={{ header: dialogClasses.modalHeader }}
        styles={{ body: { paddingTop: 'var(--mantine-spacing-md)' } }}
        closeButtonProps={{ 'aria-label': copy.close }}
      >
        {!loading && !failed && items.length > 0 && (
          <SegmentedControl
            fullWidth
            size="sm"
            data={segmentOptions}
            value={filter}
            aria-label={copy.filterLabel}
            onChange={(value) => {
              setFilter(value as InventoryNeedActionFilter);
              setPage(1);
            }}
            mb="md"
          />
        )}

        <div className={classes.list}>
          {loading && (
            <Stack gap="xs">
              <Skeleton height={92} />
              <Skeleton height={92} />
            </Stack>
          )}
          {failed && (
            <Alert
              color="red"
              variant="light"
              icon={<IconAlertCircle size={18} />}
              title={copy.loadFailed}
            >
              <Button size="xs" variant="light" color="red" onClick={onRetry}>
                {copy.retry}
              </Button>
            </Alert>
          )}
          {!loading && !failed && filteredItems.length === 0 && (
            <Box py="md">
              <Text size="sm" fw={600}>
                {items.length === 0 ? copy.emptyTitle : copy.emptyFilterTitle}
              </Text>
              <Text size="sm" c="dimmed">
                {items.length === 0 ? copy.emptyBody : copy.emptyFilterBody}
              </Text>
            </Box>
          )}
          {!loading && !failed && visible.length > 0 && (
            <Stack gap="xs">
              {visible.map((item) => (
                <Paper
                  className={classes.row}
                  data-severity={
                    inventoryNeedActionCategory(item, now) === 'overdue'
                      ? 'overdue'
                      : inventoryNeedActionCategory(item, now) === 'longRunning'
                        ? 'stale'
                        : 'ok'
                  }
                  key={item.key}
                  p="md"
                >
                  <Group justify="space-between" align="center" gap="md" wrap="nowrap">
                    <Stack gap={4} className={classes.text}>
                      <Text size="sm" fw={600}>
                        {item.title}
                      </Text>
                      <Text size="xs" c="primary.7" fw={600} className={classes.reference}>
                        {item.reference}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {item.description}
                      </Text>
                      {item.meta?.map((entry) => (
                        <Text size="xs" c="dimmed" key={entry}>
                          {entry}
                        </Text>
                      ))}
                      {inventoryNeedActionWaitingDays(item, now) !== null && (
                        <Text
                          size="xs"
                          c={
                            item.overdue
                              ? 'red.8'
                              : inventoryNeedActionCategory(item, now) === 'longRunning'
                                ? 'orange.8'
                                : 'dimmed'
                          }
                        >
                          {inventoryNeedActionWaitingDays(item, now) === 0
                            ? copy.waitingToday
                            : copy.waitingDays(inventoryNeedActionWaitingDays(item, now) ?? 0)}
                        </Text>
                      )}
                    </Stack>
                    <Group className={classes.action}>
                      <Button
                        component={Link}
                        to={item.href}
                        color={
                          inventoryNeedActionCategory(item, now) === 'overdue'
                            ? 'red'
                            : inventoryNeedActionCategory(item, now) === 'longRunning'
                              ? 'orange'
                              : 'primary'
                        }
                        size="compact-xs"
                        onClick={() => setOpened(false)}
                      >
                        {item.actionLabel}
                      </Button>
                    </Group>
                  </Group>
                </Paper>
              ))}
            </Stack>
          )}
        </div>

        {!loading && !failed && items.length > 0 && (
          <Group className={dialogClasses.footer} justify="space-between" mt="md" wrap="wrap">
            <Text size="xs" c="dimmed">
              {copy.showing(from, to, filteredItems.length)}
            </Text>
            {totalPages > 1 && (
              <Pagination
                total={totalPages}
                value={currentPage}
                onChange={setPage}
                size="sm"
                radius="md"
                aria-label={copy.paginationLabel}
              />
            )}
          </Group>
        )}
      </Modal>
    </>
  );
}
