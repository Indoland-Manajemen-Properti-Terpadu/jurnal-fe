import { useEffect, useState, type ReactNode } from 'react';
import {
  ActionIcon,
  Badge,
  Button,
  Divider,
  Group,
  Menu,
  NumberInput,
  Paper,
  SimpleGrid,
  Stack,
  Table,
  Text,
} from '@mantine/core';
import {
  IconBuildingStore,
  IconDots,
  IconEdit,
  IconEye,
  IconPlus,
  IconTrash,
} from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import {
  hasSplitSchedule,
  TermScheduleTable,
} from '@/module/purchases/presentation/components/procurement/TermScheduleTable';
import {
  isRejectedVendor,
  type Procurement,
  type Quote,
} from '@/module/purchases/domain/procurement';
import type { RequestItem } from '@/module/purchases/domain/purchaseRequest';
import { RejectedVendorNote } from '@/module/purchases/presentation/components/procurement/RejectedVendorNote';
import { SectionCard } from '@/module/purchases/presentation/components/shared/SectionCard';
import tableClasses from '@/module/purchases/presentation/components/shared/Table.module.css';
import { MoneyRows } from '@/module/purchases/presentation/components/shared/MoneyRows';
import {
  formatAmount,
  formatQuantity,
} from '@/module/purchases/presentation/components/shared/format';

const MONEY = {
  decimalScale: 2,
  thousandSeparator: '.',
  decimalSeparator: ',',
  hideControls: true,
} as const;

const STATUS_COLOR = {
  DRAFT: 'gray',
  SUBMITTED: 'orange',
  APPROVED: 'cyan',
  REJECTED: 'red',
} as const;

interface SingleVendorFormProps {
  procurement: Procurement;
  items: RequestItem[];
  editable: boolean;
  busy: boolean;
  onAdd: () => void;
  onEdit: (quote: Quote) => void;
  onView: (quote: Quote) => void;
  onRemove: (quote: Quote) => void;
  /** Saves the final price of one item; null means the quoted price stands. */
  onFinalPrice: (quote: Quote, requestItemId: string, finalPrice: number | null) => void;
  /** Reasons, evidence, submit and approval, inside the same card. */
  children?: ReactNode;
}

const fact = (label: string, value: string) => (
  <div>
    <Text size="xs" c="dimmed">
      {label}
    </Text>
    <Text size="sm" fw={600}>
      {value || '-'}
    </Text>
  </div>
);

/**
 * The single-vendor procurement as the reference draws it: one card that starts with "upload the
 * quote", then shows the vendor, the price per item with the final price to set, the amounts, and
 * carries the notes and submit below.
 */
export const SingleVendorForm = ({
  procurement,
  items,
  editable,
  busy,
  onAdd,
  onEdit,
  onView,
  onRemove,
  onFinalPrice,
  children,
}: Readonly<SingleVendorFormProps>) => {
  const { t } = useTranslation('purchases');
  // The quote of the chosen vendor; before one is chosen, the first quote entered.
  const quote =
    procurement.quotes.find((entry) => entry.vendor.id === procurement.winnerId) ??
    procurement.quotes[0] ??
    null;
  const totals = quote ? procurement.totals[quote.id] : undefined;
  const rejected = quote ? isRejectedVendor(procurement, quote.vendor.id) : false;
  const [drafts, setDrafts] = useState<Record<string, number | ''>>({});

  // A refreshed quote replaces what was typed: the saved final price is the truth.
  useEffect(() => {
    if (!quote) return;
    setDrafts(
      Object.fromEntries(
        quote.lines.map((line) => [line.requestItemId, line.finalPrice ?? line.unitPrice])
      )
    );
  }, [quote]);

  const header = quote ? (
    <Group gap="xs" wrap="nowrap">
      <Badge variant="light" radius="sm" color={STATUS_COLOR[procurement.status]}>
        {t(`procurement.bidding.status.${procurement.status}`)}
      </Badge>
      {editable && (
        <Button size="xs" variant="default" radius="md" onClick={() => onEdit(quote)}>
          {t('procurement.single.edit')}
        </Button>
      )}
      <Menu position="bottom-end" withinPortal shadow="md" radius="md">
        <Menu.Target>
          <ActionIcon
            variant="subtle"
            color="gray"
            aria-label={t('procurement.menuAria', { vendor: quote.vendor.name })}
          >
            <IconDots size={16} />
          </ActionIcon>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item leftSection={<IconEye size={14} />} onClick={() => onView(quote)}>
            {t('procurement.menu.view')}
          </Menu.Item>
          {editable && (
            <>
              <Menu.Item leftSection={<IconEdit size={14} />} onClick={() => onEdit(quote)}>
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
  ) : (
    editable && (
      <Button size="sm" leftSection={<IconPlus size={14} />} onClick={onAdd}>
        {t('procurement.single.upload')}
      </Button>
    )
  );

  return (
    <SectionCard
      icon={IconBuildingStore}
      title={t('procurement.single.title')}
      subtitle={t(quote ? 'procurement.single.subtitle' : 'procurement.single.subtitleEmpty')}
      action={header || undefined}
    >
      {!quote ? (
        <Text size="sm" c="dimmed">
          {t('procurement.empty.SINGLE')}
        </Text>
      ) : (
        <Stack gap="md">
          {totals?.rejected && (
            <RejectedVendorNote procurement={procurement} vendorId={quote.vendor.id} />
          )}
          <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="md">
            {fact(t('procurement.detail.vendorLabel'), quote.vendor.name)}
            {fact(t('procurement.detail.number'), quote.number)}
            {fact(t('procurement.detail.term'), quote.term?.name ?? '')}
            {fact(
              t('procurement.single.lead'),
              quote.leadDays === null ? '' : t('procurement.days', { count: quote.leadDays })
            )}
          </SimpleGrid>

          <Paper withBorder radius="md" p={0} style={{ overflow: 'hidden' }}>
            <Table.ScrollContainer type="native" minWidth={640}>
              <Table className={tableClasses.table} verticalSpacing="md" horizontalSpacing="md">
                <Table.Thead bg="var(--jurnal-color-table-header)">
                  <Table.Tr>
                    <Table.Th w="50%">{t('procurement.detail.item')}</Table.Th>
                    <Table.Th w="25%" ta="right">
                      {t('procurement.single.quotedPrice')}
                    </Table.Th>
                    <Table.Th w="25%" ta="right">
                      {t('procurement.single.finalPrice')}
                    </Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {quote.lines.map((line) => {
                    const item = items.find((entry) => entry.id === line.requestItemId);
                    return (
                      <Table.Tr key={line.requestItemId}>
                        <Table.Td>
                          <Text size="sm">
                            {item ? (item.product?.name ?? item.description) : '-'}
                          </Text>
                          <Text size="xs" c="dimmed">
                            {item
                              ? `${formatQuantity(item.quantity)} ${item.unit?.name ?? ''}`
                              : ''}
                          </Text>
                        </Table.Td>
                        <Table.Td ta="right">
                          <Text size="sm" fw={600}>
                            {formatAmount(line.unitPrice)}
                          </Text>
                          <Text size="xs" c="dimmed">
                            {line.taxName
                              ? t('procurement.single.beforeTax')
                              : t('procurement.detail.noTax')}
                          </Text>
                        </Table.Td>
                        <Table.Td ta="right" style={{ fontVariantNumeric: 'tabular-nums' }}>
                          {editable ? (
                            <NumberInput
                              size="xs"
                              radius="md"
                              prefix="Rp "
                              min={0}
                              allowNegative={false}
                              {...MONEY}
                              disabled={busy || rejected}
                              aria-label={t('procurement.single.finalPriceAria')}
                              value={drafts[line.requestItemId] ?? ''}
                              onChange={(value) =>
                                setDrafts((current) => ({
                                  ...current,
                                  [line.requestItemId]: value === '' ? '' : Number(value),
                                }))
                              }
                              onBlur={() => {
                                const draft = drafts[line.requestItemId];
                                const next = draft === '' || draft === undefined ? null : draft;
                                const current = line.finalPrice ?? line.unitPrice;
                                if (next !== null && next !== current) {
                                  onFinalPrice(
                                    quote,
                                    line.requestItemId,
                                    next === line.unitPrice ? null : next
                                  );
                                }
                              }}
                            />
                          ) : (
                            <Text size="sm" fw={600}>
                              {formatAmount(line.finalPrice ?? line.unitPrice)}
                            </Text>
                          )}
                        </Table.Td>
                      </Table.Tr>
                    );
                  })}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          </Paper>

          {totals && hasSplitSchedule(totals.schedule) ? (
            <TermScheduleTable
              schedule={totals.schedule}
              summary={{
                subtotal: totals.subtotal,
                taxAmount: totals.taxAmount,
                total: totals.total,
              }}
            />
          ) : totals ? (
            <Stack ml="auto" w={{ base: '100%', sm: 360 }}>
              <MoneyRows
                rows={[
                  {
                    label: t('procurement.detail.subtotal'),
                    amount: formatAmount(totals.subtotal),
                  },
                  ...(totals.taxAmount > 0
                    ? [
                        {
                          label: t('procurement.detail.taxAmount'),
                          amount: formatAmount(totals.taxAmount),
                        },
                      ]
                    : []),
                  {
                    label: t('procurement.detail.total'),
                    amount: formatAmount(totals.total),
                    emphasis: 'total',
                  },
                ]}
              />
            </Stack>
          ) : null}

          {children && (
            <>
              <Divider />
              {children}
            </>
          )}
        </Stack>
      )}
    </SectionCard>
  );
};
