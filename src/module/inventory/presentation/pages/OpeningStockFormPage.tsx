import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  ActionIcon,
  Button,
  Group,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Textarea,
} from '@mantine/core';
import { IconPackage, IconPlus, IconTrash } from '@tabler/icons-react';
import { generatePath, useNavigate } from 'react-router-dom';
import { NumberInput } from '@/components/NumberInput/NumberInput';
import { useTranslation } from '@/i18n';
import { routes } from '@/router/routes';
import { toApiError } from '@/lib/http/apiError';
import { useMyGrants } from '@/module/user-management';
import { formatCurrency } from '@/utils/formatCurrency';
import {
  openingOptions,
  submitOpening,
  type OpeningLine,
} from '@/module/inventory/infrastructure/openingStockApi';
import { FormHeader, PageFrame } from '../components/shared/DetailFrame';
import { DateField } from '../components/shared/DateField';
import { inventoryKeys, useInventoryScope } from '../hooks/inventoryKeys';

const blank = (): OpeningLine => ({ product: '', quantity: '', unitCost: '' });
const back = `${routes.inventory.stockMovements}?tab=opening`;
const today = () =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(new Date());

export default function OpeningStockFormPage() {
  const { t } = useTranslation('stockMovements');
  const navigate = useNavigate();
  const client = useQueryClient();
  const scope = useInventoryScope();
  const { can, grants, isReady } = useMyGrants();
  const allowed = isReady && (can('JP-STOCK-OPEN', 'create') || grants.isSuperAdmin);
  const [date, setDate] = useState(today);
  const [warehouse, setWarehouse] = useState('');
  const [lines, setLines] = useState<OpeningLine[]>([blank()]);
  const [note, setNote] = useState('');
  const options = useQuery({
    queryKey: [...inventoryKeys.all(scope), 'opening-options'],
    queryFn: openingOptions,
    enabled: allowed,
  });
  const save = useMutation({
    mutationFn: () => submitOpening(date, warehouse, lines, note),
    onSuccess: async ({ data }) => {
      await client.invalidateQueries({ queryKey: inventoryKeys.all(scope) });
      const id = data.data.documentIds?.[0];
      navigate(id ? generatePath(routes.inventory.openingStockDetail, { id }) : back);
    },
  });
  const products = options.data?.products ?? [];
  const change = (index: number, patch: Partial<OpeningLine>) =>
    setLines((current) => current.map((line, i) => (i === index ? { ...line, ...patch } : line)));
  const total = lines.reduce(
    (sum, line) => sum + Number(line.quantity || 0) * Number(line.unitCost || 0),
    0
  );
  const valid =
    date &&
    warehouse &&
    lines.every((line) => line.product && Number(line.quantity) > 0 && Number(line.unitCost) > 0);
  const failure = save.isError ? toApiError(save.error) : null;

  return (
    <PageFrame backTo={back} backLabel={t('openingStock.back')}>
      <FormHeader
        icon={IconPackage}
        title={t('openingStock.title')}
        description={t('openingStock.description')}
      />
      {!allowed && isReady && <Alert color="red">{t('openingStock.noAccess')}</Alert>}
      {options.isError && <Alert color="red">{t('openingStock.failed')}</Alert>}
      <Paper withBorder radius="lg" p="lg" bg="white">
        <Stack gap="md">
          <Text fw={700}>{t('openingStock.documentInfo')}</Text>
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            <DateField
              label={t('openingStock.date')}
              required
              value={date}
              maxDate={today()}
              onChange={setDate}
            />
            <Select
              label={t('openingStock.warehouse')}
              placeholder={t('openingStock.pickWarehouse')}
              required
              searchable
              data={options.data?.warehouses ?? []}
              value={warehouse || null}
              onChange={(value) => setWarehouse(value ?? '')}
            />
          </SimpleGrid>
        </Stack>
      </Paper>
      <Paper withBorder radius="lg" p="lg" bg="white">
        <Stack gap="md">
          <Group justify="space-between">
            <Text fw={700}>{t('openingStock.itemsTitle')}</Text>
            <Button
              variant="light"
              leftSection={<IconPlus size={16} />}
              onClick={() => setLines([...lines, blank()])}
            >
              {t('openingStock.more')}
            </Button>
          </Group>
          <Table.ScrollContainer minWidth={700}>
            <Table withTableBorder style={{ tableLayout: 'fixed' }}>
              <Table.Thead bg="gray.0">
                <Table.Tr>
                  <Table.Th w={220}>{t('openingStock.product')}</Table.Th>
                  <Table.Th w={105}>{t('openingStock.quantity')}</Table.Th>
                  <Table.Th w={65}>{t('openingStock.unit')}</Table.Th>
                  <Table.Th w={145}>{t('openingStock.price')}</Table.Th>
                  <Table.Th w={120} ta="right">
                    {t('openingStock.value')}
                  </Table.Th>
                  <Table.Th w={45} />
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {lines.map((line, index) => {
                  const selected = products.find((product) => product.value === line.product);
                  return (
                    <Table.Tr key={index}>
                      <Table.Td>
                        <Select
                          aria-label={t('openingStock.product')}
                          searchable
                          placeholder={t('openingStock.pickProduct')}
                          data={products.filter(
                            (product) =>
                              product.value === line.product ||
                              !lines.some((item) => item.product === product.value)
                          )}
                          value={line.product || null}
                          onChange={(value) => change(index, { product: value ?? '' })}
                        />
                      </Table.Td>
                      <Table.Td>
                        <NumberInput
                          aria-label={t('openingStock.quantity')}
                          min={0}
                          decimalScale={4}
                          thousandSeparator="."
                          decimalSeparator=","
                          value={line.quantity}
                          onChange={(quantity) => change(index, { quantity })}
                        />
                      </Table.Td>
                      <Table.Td>{selected?.label.split(' · ').at(-1) || '—'}</Table.Td>
                      <Table.Td>
                        <NumberInput
                          aria-label={t('openingStock.price')}
                          min={0}
                          decimalScale={4}
                          thousandSeparator="."
                          decimalSeparator=","
                          value={line.unitCost}
                          onChange={(unitCost) => change(index, { unitCost })}
                        />
                      </Table.Td>
                      <Table.Td ta="right" style={{ whiteSpace: 'nowrap' }}>
                        {formatCurrency(Number(line.quantity || 0) * Number(line.unitCost || 0))}
                      </Table.Td>
                      <Table.Td>
                        <ActionIcon
                          aria-label={t('openingStock.remove')}
                          color="red"
                          variant="subtle"
                          disabled={lines.length === 1}
                          onClick={() => setLines(lines.filter((_, i) => i !== index))}
                        >
                          <IconTrash size={16} />
                        </ActionIcon>
                      </Table.Td>
                    </Table.Tr>
                  );
                })}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
          <Group justify="end" gap="md">
            <Text>{t('openingStock.total')}</Text>
            <Text fw={700}>{formatCurrency(total)}</Text>
          </Group>
          <Textarea
            label={t('openingStock.note')}
            value={note}
            maxLength={1000}
            onChange={(event) => setNote(event.currentTarget.value)}
            minRows={2}
          />
        </Stack>
      </Paper>
      {lines.some((line) =>
        products.some((product) => product.value === line.product && product.warning)
      ) && <Alert color="yellow">{t('openingStock.warn')}</Alert>}
      {failure && (
        <Alert color="red">
          {failure.serverMessage || failure.validationMessage || t('openingStock.failed')}
        </Alert>
      )}
      <Group justify="end">
        <Button variant="default" onClick={() => navigate(back)}>
          {t('openingStock.cancelForm')}
        </Button>
        <Button
          loading={save.isPending}
          disabled={!allowed || !valid}
          onClick={() => save.mutate()}
        >
          {t('openingStock.submitForm')}
        </Button>
      </Group>
    </PageFrame>
  );
}
