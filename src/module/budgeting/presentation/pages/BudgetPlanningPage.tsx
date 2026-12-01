import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Box,
  Group,
  NumberInput,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconChartBar, IconPlus } from '@tabler/icons-react';
import { AppShellLayout } from '@/components/AppShellLayout';
import { ModuleHeader } from '@/components/ModuleHeader/ModuleHeader';
import { useTranslation } from '@/i18n';
import { useMyGrants } from '@/module/user-management';
import type { BudgetLine } from '../../domain/budget';
import { useBudget, useBudgetAccounts, useBudgets, useSaveBudget } from '../hooks/useBudgets';
import { BudgetAccountReport } from './BudgetAccountReport';

const emptyAccount = (): BudgetLine[] =>
  Array.from({ length: 12 }, (_, index) => ({ account: '', month: index + 1, amount: 0 }));

const groupByAccount = <T extends { account: string }>(rows: T[]): T[][] => {
  const groups = new Map<string, T[]>();
  rows.forEach((row) => {
    if (!groups.has(row.account)) groups.set(row.account, []);
    groups.get(row.account)!.push(row);
  });
  return [...groups.values()];
};
const draftFromLines = (saved: BudgetLine[]): BudgetLine[] => {
  if (!saved.length) return emptyAccount();
  return groupByAccount(saved).flatMap((group) =>
    emptyAccount().map((line) => ({
      ...line,
      account: group[0].account,
      amount: group.find((savedLine) => savedLine.month === line.month)?.amount ?? 0,
    }))
  );
};

export default function BudgetPlanningPage() {
  const { t, currentLanguage } = useTranslation('budgeting');
  const { can, isReady } = useMyGrants();
  const read = can('JP-BUDGET', 'read');
  const create = can('JP-BUDGET', 'create');
  const update = can('JP-BUDGET', 'update');
  const [year, setYear] = useState(new Date().getFullYear());
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [lines, setLines] = useState<BudgetLine[]>(emptyAccount());
  const list = useBudgets(isReady && read);
  const exists = list.data?.some((item) => item.year === year) ?? false;
  const detail = useBudget(year, isReady && read && exists);
  const accounts = useBudgetAccounts(isReady && read);
  const save = useSaveBudget();

  useEffect(() => {
    setName(detail.data?.name ?? '');
    setLines(draftFromLines(detail.data?.lines ?? []));
    setNote('');
    setEditing(false);
  }, [detail.data, year]);

  const months = useMemo(
    () =>
      Array.from({ length: 12 }, (_, index) => ({
        value: String(index + 1),
        label: new Intl.DateTimeFormat(currentLanguage === 'id' ? 'id-ID' : 'en-US', {
          month: 'long',
        }).format(new Date(2026, index, 1)),
      })),
    [currentLanguage]
  );
  const monthLabel = (value: number) => months[Number(value) - 1]?.label ?? t('invalidMonth');
  const money = (value: number) =>
    new Intl.NumberFormat(currentLanguage === 'id' ? 'id-ID' : 'en-US', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: detail.data?.precision ?? 2,
      maximumFractionDigits: detail.data?.precision ?? 2,
    }).format(value);
  const accountOptions = (accounts.data?.accounts ?? []).map((account) => ({
    value: account.id,
    label: `${account.accountNumber} · ${account.name}`,
  }));
  const lineGroups = Array.from({ length: Math.ceil(lines.length / 12) }, (_, index) =>
    lines.slice(index * 12, index * 12 + 12)
  );
  const changeLine = (index: number, patch: Partial<BudgetLine>) =>
    setLines((current) =>
      current.map((line, position) => (position === index ? { ...line, ...patch } : line))
    );
  const changeAccount = (groupIndex: number, next: string) =>
    setLines((current) =>
      current.map((line, index) =>
        Math.floor(index / 12) === groupIndex ? { ...line, account: next } : line
      )
    );
  const addAccount = () => setLines((current) => [...current, ...emptyAccount()]);
  const openEditor = (add = false) => {
    const draft = draftFromLines(detail.data?.lines ?? []);
    setLines(add && detail.data ? [...draft, ...emptyAccount()] : draft);
    setName(detail.data?.name ?? '');
    setNote('');
    setEditing(true);
  };

  const submit = async () => {
    const keys = lines.map((line) => `${line.account}:${line.month}`);
    if (
      !name.trim() ||
      !lines.length ||
      lines.some((line) => !line.account || !Number.isFinite(line.amount) || line.amount < 0) ||
      new Set(keys).size !== keys.length
    ) {
      notifications.show({ color: 'orange', message: t('invalid') });
      return;
    }
    try {
      await save.mutateAsync({
        year,
        revision: detail.data?.revision,
        note,
        input: { name: name.trim(), lines },
      });
      setEditing(false);
      notifications.show({ color: 'teal', message: t('saved') });
    } catch {
      notifications.show({ color: 'red', message: t('saveFailed') });
    }
  };

  return (
    <AppShellLayout>
      <Box p={{ base: 'md', sm: 'xl' }}>
        <Stack gap="lg">
          <ModuleHeader
            icon={IconChartBar}
            title={t('title')}
            description={
              <Text size="sm" c="dimmed">
                {t('description')}
              </Text>
            }
            actions={
              <Group gap="sm">
                <NumberInput
                  label={t('year')}
                  value={year}
                  min={2000}
                  max={2100}
                  allowDecimal={false}
                  onChange={(value) => {
                    if (typeof value === 'number' && value >= 2000 && value <= 2100) setYear(value);
                  }}
                  w={130}
                />
              </Group>
            }
          />
          {(!isReady || list.isLoading || (exists && detail.isLoading)) && (
            <Text>{t('loading')}</Text>
          )}
          {isReady && !read && <Alert color="orange">{t('noAccess')}</Alert>}
          {(list.isError || detail.isError || accounts.isError) && (
            <Alert color="red">{t('loadFailed')}</Alert>
          )}
          {read && !exists && !list.isLoading && !editing && (
            <Paper withBorder radius="lg" p="lg">
              <Stack align="flex-start">
                <Text>{t('empty')}</Text>
                {create && <Button onClick={() => openEditor()}>{t('new')}</Button>}
              </Stack>
            </Paper>
          )}
          {editing && (exists ? update : create) && (
            <Paper withBorder radius="lg" p="lg">
              <Stack gap="lg">
                <div>
                  <Title order={3} fz="xl">
                    {exists ? t('edit') : t('new')}
                  </Title>
                  <Text size="sm" c="dimmed">
                    {t('editorHelp')}
                  </Text>
                </div>
                <TextInput
                  label={t('name')}
                  placeholder={t('namePlaceholder')}
                  value={name}
                  onChange={(event) => setName(event.currentTarget.value)}
                  required
                />
                <Group justify="space-between">
                  <Title order={4} fz="lg">
                    {t('lines')}
                  </Title>
                  <Button variant="light" leftSection={<IconPlus size={16} />} onClick={addAccount}>
                    {t('addAccount')}
                  </Button>
                </Group>
                {lineGroups.map((group, groupIndex) => (
                  <Paper key={groupIndex} withBorder radius="md" p="md" bg="gray.0">
                    <Stack gap="md">
                      <Group align="flex-end" wrap="wrap">
                        <Select
                          label={t('accountNumber', { number: groupIndex + 1 })}
                          placeholder={t('chooseAccount')}
                          data={accountOptions.filter(
                            (option) =>
                              option.value === group[0].account ||
                              !lineGroups.some((other) => other[0].account === option.value)
                          )}
                          searchable
                          value={group[0].account || null}
                          onChange={(value) => changeAccount(groupIndex, value ?? '')}
                          style={{ flex: 1 }}
                          required
                        />
                        <Button
                          variant="subtle"
                          color="red"
                          onClick={() =>
                            setLines((current) =>
                              current.filter(
                                (_, position) => Math.floor(position / 12) !== groupIndex
                              )
                            )
                          }
                        >
                          {t('removeAccount')}
                        </Button>
                      </Group>
                      <SimpleGrid cols={{ base: 2, sm: 3, lg: 4 }} spacing="sm">
                        {group.map((line, monthIndex) => (
                          <NumberInput
                            key={line.month}
                            label={monthLabel(line.month)}
                            value={line.amount}
                            min={0}
                            thousandSeparator="."
                            decimalSeparator=","
                            decimalScale={detail.data?.precision ?? accounts.data?.precision ?? 2}
                            onChange={(value) =>
                              changeLine(groupIndex * 12 + monthIndex, {
                                amount: typeof value === 'number' ? value : Number.NaN,
                              })
                            }
                            required
                          />
                        ))}
                      </SimpleGrid>
                    </Stack>
                  </Paper>
                ))}
                {exists && (
                  <TextInput
                    label={t('note')}
                    placeholder={t('notePlaceholder')}
                    value={note}
                    onChange={(event) => setNote(event.currentTarget.value)}
                  />
                )}
                <Group>
                  <Button loading={save.isPending} onClick={submit}>
                    {t('save')}
                  </Button>
                  <Button variant="default" onClick={() => setEditing(false)}>
                    {t('cancel')}
                  </Button>
                </Group>
              </Stack>
            </Paper>
          )}
          {detail.data && !editing && (
            <BudgetAccountReport
              key={detail.data.id}
              budget={detail.data}
              months={months}
              monthLabel={monthLabel}
              money={money}
              canEdit={update}
              onEdit={() => openEditor()}
              onAdd={() => openEditor(true)}
            />
          )}
          {detail.data && detail.data.history.length > 0 && !editing && (
            <Paper withBorder radius="lg" p="md">
              <Stack>
                <Title order={4}>{t('history')}</Title>
                {detail.data.history
                  .slice()
                  .reverse()
                  .map((entry) => (
                    <details key={entry.revision}>
                      <summary>
                        {t('revision', { revision: entry.revision })} · {entry.name} ·{' '}
                        {new Date(entry.changedAt).toLocaleString(
                          currentLanguage === 'id' ? 'id-ID' : 'en-US'
                        )}
                      </summary>
                      <Stack gap="xs" mt="sm">
                        {entry.note && <Text>{entry.note}</Text>}
                        {entry.lines.map((line) => (
                          <Group key={`${line.account}:${line.month}`} justify="space-between">
                            <Text>
                              {accountOptions.find((account) => account.value === line.account)
                                ?.label ?? line.account}{' '}
                              · {monthLabel(line.month)}
                            </Text>
                            <Text>{money(line.amount)}</Text>
                          </Group>
                        ))}
                      </Stack>
                    </details>
                  ))}
              </Stack>
            </Paper>
          )}
        </Stack>
      </Box>
    </AppShellLayout>
  );
}
