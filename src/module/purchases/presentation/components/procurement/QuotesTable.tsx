import tableClasses from '@/module/purchases/presentation/components/shared/Table.module.css';
import { ActionIcon, Badge, Group, Menu, Paper, Table, Text } from '@mantine/core';
import { IconDots, IconEdit, IconEye, IconPaperclip, IconTrash } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import {
  eligibleQuotes,
  isRejectedVendor,
  type Procurement,
  type Quote,
} from '@/module/purchases/domain/procurement';
import { formatAmount, formatDay } from '@/module/purchases/presentation/components/shared/format';

interface QuotesTableProps {
  procurement: Procurement;
  editable: boolean;
  busy: boolean;
  onView: (quote: Quote) => void;
  onEdit: (quote: Quote) => void;
  onRemove: (quote: Quote) => void;
}

/** The quotes side by side: vendor, term, lead time, score, total, with the winner marked. */
export const QuotesTable = ({
  procurement,
  editable,
  busy,
  onView,
  onEdit,
  onRemove,
}: Readonly<QuotesTableProps>) => {
  const { t, currentLanguage } = useTranslation('purchases');
  const { totals } = procurement;
  const eligibleComplete = eligibleQuotes(procurement).filter(
    (quote) => totals[quote.id]?.complete
  );
  const cheapestTotal = Math.min(
    ...eligibleComplete.map((quote) => totals[quote.id]?.total ?? Infinity)
  );

  return (
    <Paper withBorder radius="md" p={0} bg="white" style={{ overflow: 'hidden' }}>
      <Table.ScrollContainer type="native" minWidth={860}>
        <Table
          className={tableClasses.table}
          verticalSpacing="md"
          horizontalSpacing="md"
          highlightOnHover
        >
          <Table.Thead bg="var(--jurnal-color-table-header)">
            <Table.Tr>
              {['vendor', 'term', 'lead', 'warranty'].map((key, index) => (
                <Table.Th key={key} w={['30%', '20%', '13%', '13%'][index]}>
                  <Text size="xs" fw={700} c="dimmed" tt="uppercase">
                    {t(`procurement.col.${key}`)}
                  </Text>
                </Table.Th>
              ))}
              <Table.Th w="15%" ta="right">
                <Text size="xs" fw={700} c="dimmed" tt="uppercase">
                  {t('procurement.col.total')}
                </Text>
              </Table.Th>
              <Table.Th w="9%" ta="right">
                <Text size="xs" fw={700} c="dimmed" tt="uppercase">
                  {t('common.actions')}
                </Text>
              </Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {procurement.quotes.map((quote) => {
              const amounts = totals[quote.id];
              const rejected = isRejectedVendor(procurement, quote.vendor.id);
              const cheapest =
                !rejected &&
                amounts?.complete === true &&
                eligibleComplete.length > 1 &&
                amounts.total === cheapestTotal;
              const expired =
                Boolean(quote.validUntil) && (quote.validUntil as string) < todayKey();
              return (
                <Table.Tr key={quote.id}>
                  <Table.Td>
                    <Group gap={6} wrap="wrap">
                      <Text size="sm" fw={600}>
                        {quote.vendor.name}
                      </Text>
                      {amounts && !amounts.complete && (
                        <Badge size="xs" radius="sm" variant="light" color="yellow">
                          {t('procurement.incomplete')}
                        </Badge>
                      )}
                      {rejected && (
                        <Badge size="xs" radius="sm" variant="light" color="red">
                          {t('procurement.rejected.badge')}
                        </Badge>
                      )}
                      {expired && (
                        <Badge size="xs" radius="sm" variant="light" color="red">
                          {t('procurement.expired')}
                        </Badge>
                      )}
                    </Group>
                    <Text size="xs" c="dimmed">
                      {[
                        quote.number,
                        amounts && amounts.vendorOrders > 0
                          ? t('procurement.vendorOld', { count: amounts.vendorOrders })
                          : t('procurement.vendorNew'),
                        quote.validUntil
                          ? t('procurement.validUntilShort', {
                              date: formatDay(quote.validUntil, currentLanguage),
                            })
                          : '',
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm">{quote.term?.name ?? '-'}</Text>
                  </Table.Td>
                  <Table.Td style={{ whiteSpace: 'nowrap' }}>
                    <Text size="sm">
                      {quote.leadDays === null
                        ? '-'
                        : t('procurement.days', { count: quote.leadDays })}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm">{quote.warranty || '-'}</Text>
                  </Table.Td>
                  <Table.Td
                    ta="right"
                    style={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}
                  >
                    <Text size="sm" fw={600}>
                      {amounts ? formatAmount(amounts.total) : '-'}
                    </Text>
                    {cheapest && (
                      <Badge size="xs" radius="sm" variant="light" color="green">
                        {t('procurement.cheapest')}
                      </Badge>
                    )}
                  </Table.Td>
                  <Table.Td>
                    <Group justify="flex-end" wrap="nowrap">
                      <Menu position="bottom-end" withinPortal shadow="md" radius="md">
                        <Menu.Target>
                          <ActionIcon
                            variant="subtle"
                            color="gray"
                            disabled={busy}
                            aria-label={t('procurement.menuAria', { vendor: quote.vendor.name })}
                          >
                            <IconDots size={16} />
                          </ActionIcon>
                        </Menu.Target>
                        <Menu.Dropdown>
                          <Menu.Item
                            leftSection={<IconEye size={14} />}
                            onClick={() => onView(quote)}
                          >
                            {t('procurement.menu.view')}
                          </Menu.Item>
                          {quote.attachments.length > 0 && (
                            <Menu.Item
                              component="a"
                              href={quote.attachments[0].url}
                              target="_blank"
                              rel="noreferrer"
                              leftSection={<IconPaperclip size={14} />}
                            >
                              {t('procurement.openFile', { vendor: quote.vendor.name })}
                            </Menu.Item>
                          )}
                          {editable && (
                            <>
                              <Menu.Item
                                leftSection={<IconEdit size={14} />}
                                onClick={() => onEdit(quote)}
                              >
                                {t('procurement.menu.edit')}
                              </Menu.Item>
                              {!rejected && (
                                <Menu.Item
                                  color="red"
                                  leftSection={<IconTrash size={14} />}
                                  onClick={() => onRemove(quote)}
                                >
                                  {t('procurement.menu.remove')}
                                </Menu.Item>
                              )}
                            </>
                          )}
                        </Menu.Dropdown>
                      </Menu>
                    </Group>
                  </Table.Td>
                </Table.Tr>
              );
            })}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </Paper>
  );
};

const todayKey = (): string => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
};
