import { useEffect, useMemo, useState } from 'react';
import { Alert, Button, Box, Modal, Stack, Text, Textarea } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useSearchParams } from 'react-router-dom';
import { AppShellLayout } from '@/components/AppShellLayout';
import { useTranslation } from '@/i18n';
import { useMyGrants } from '@/module/user-management';
import { budgetLinesFromPreviousActual } from '../../infrastructure/budgetActuals';
import type { BudgetLine } from '../../domain/budget';
import { mergeBudgetImportLines } from '../../domain/budgetImport';
import type { AccountBudgetAction } from '../../domain/budgetDraft';
import {
  emptyAccount,
  draftFromLines,
  draftFromPrevious,
  planTotals,
  splitAnnual,
  applyAccountBudgetAction,
} from '../../domain/budgetDraft';
import { BudgetEditor } from './BudgetEditor';
import { BudgetStatusCard } from './BudgetStatusCard';
import { BudgetLanding } from './BudgetLanding';
import { BudgetApprovalHistorySection } from './BudgetApprovalHistorySection';
import { BudgetDraftPreview } from './BudgetDraftPreview';
import { BudgetPendingReview } from './BudgetPendingReview';
import {
  useBudget,
  useBudgetAccounts,
  useBudgets,
  useSaveBudget,
  useBudgetAction,
} from '../hooks/useBudgets';
import { BudgetAccountReport } from './BudgetAccountReport';
import { useBudgetExport } from '../hooks/useBudgetExport';

export default function BudgetPlanningPage() {
  const { t, currentLanguage } = useTranslation('budgeting');
  const { can, isReady } = useMyGrants();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedYear = Number(searchParams.get('year'));
  const initialYear =
    Number.isInteger(requestedYear) && requestedYear >= 2000 && requestedYear <= 2100
      ? requestedYear
      : new Date().getFullYear();
  const read = can('JP-BUDGET', 'read');
  const create = can('JP-BUDGET', 'create');
  const update = can('JP-BUDGET', 'update');
  const importRight = can('JP-BUDGET', 'create');
  const [year, setYear] = useState(initialYear);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [lines, setLines] = useState<BudgetLine[]>([]);
  const [fillingActual, setFillingActual] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const list = useBudgets(isReady && read);
  const exists = list.data?.some((item) => item.year === year) ?? false;
  const previousExists = list.data?.some((item) => item.year === year - 1) ?? false;
  const detail = useBudget(year, isReady && read && exists);
  const previous = useBudget(year - 1, isReady && read && previousExists);
  const accounts = useBudgetAccounts(isReady && read);
  const precision = detail.data?.precision ?? accounts.data?.precision ?? 2;
  const save = useSaveBudget();
  const action = useBudgetAction();
  const exportReport = useBudgetExport();

  useEffect(() => {
    if (searchParams.get('year') === String(year)) return;
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('year', String(year));
    setSearchParams(nextParams, { replace: true });
  }, [searchParams, setSearchParams, year]);

  useEffect(() => {
    if (editing) return;
    setName(detail.data?.name ?? `Anggaran ${year}`);
    setLines(draftFromLines(detail.data?.lines ?? []));
    setNote('');
  }, [detail.data, year, editing]);

  useEffect(() => setEditing(false), [year]);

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
      minimumFractionDigits: precision,
      maximumFractionDigits: precision,
    }).format(value);
  const accountOptions = (accounts.data?.accounts ?? []).map((account) => ({
    value: account.id,
    label: `${account.accountNumber} · ${account.name}`,
  }));
  const lineGroups = Array.from({ length: Math.ceil(lines.length / 12) }, (_, index) =>
    lines.slice(index * 12, index * 12 + 12)
  );
  const { incomeTotal, expenseTotal } = planTotals(lines, accounts.data?.accounts ?? [], precision);
  const approvedAt = detail.data?.approvedVersion?.approvedAt ?? detail.data?.updatedAt;
  const approvedAtDate = approvedAt ? new Date(approvedAt) : null;
  const approvedDateLabel =
    approvedAtDate && Number.isFinite(approvedAtDate.getTime())
      ? new Intl.DateTimeFormat(currentLanguage === 'id' ? 'id-ID' : 'en-US', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }).format(approvedAtDate)
      : null;
  const changeLine = (index: number, patch: Partial<BudgetLine>) =>
    setLines((current) =>
      current.map((line, position) => (position === index ? { ...line, ...patch } : line))
    );
  const addAccount = (account: string) =>
    setLines((current) => [...current, ...emptyAccount().map((line) => ({ ...line, account }))]);
  const changeAnnual = (groupIndex: number, value: number) => {
    const monthly = splitAnnual(value, precision);
    setLines((current) =>
      current.map((line, index) =>
        Math.floor(index / 12) === groupIndex ? { ...line, amount: monthly[index % 12] } : line
      )
    );
  };
  const applyAccountAction = (groupIndex: number, accountAction: AccountBudgetAction) =>
    setLines((current) =>
      applyAccountBudgetAction(
        current,
        groupIndex,
        accountAction,
        detail.data?.approvedVersion?.lines ?? [],
        precision
      )
    );
  const fillFromPrevious = (source: 'budget' | 'actual') => {
    if (!previous.data) return;
    setLines(
      draftFromPrevious(
        previous.data,
        source,
        accountOptions.map((account) => account.value)
      )
    );
  };
  const fillFromActual = async () => {
    setFillingActual(true);
    try {
      const fromActual = await budgetLinesFromPreviousActual(
        year,
        accountOptions.map((account) => account.value),
        currentLanguage,
        t('loadFailed')
      );
      if (fromActual.length) setLines(fromActual);
      else notifications.show({ color: 'orange', message: t('noPreviousActual') });
    } catch {
      notifications.show({ color: 'red', message: t('loadFailed') });
    } finally {
      setFillingActual(false);
    }
  };
  const openEditor = () => {
    const draft = draftFromLines(detail.data?.lines ?? []);
    setLines(draft);
    setName(detail.data?.name ?? `Anggaran ${year}`);
    setNote(detail.data?.note ?? '');
    setEditing(true);
  };

  const submit = async (requestApproval = false) => {
    const keys = lines.map((line) => `${line.account}:${line.month}`);
    if (
      !name.trim() ||
      lines.some((line) => !line.account || !Number.isFinite(line.amount) || line.amount < 0) ||
      new Set(keys).size !== keys.length ||
      (requestApproval &&
        (!lines.some((line) => line.amount > 0) ||
          (!!detail.data?.approvedVersion && !note.trim())))
    ) {
      notifications.show({ color: 'orange', message: t('invalid') });
      return;
    }
    let saved = false;
    try {
      await save.mutateAsync({
        year,
        revision: detail.data?.revision,
        note,
        input: { name: name.trim(), note: note.trim(), lines },
      });
      saved = true;
      if (requestApproval) await action.mutateAsync({ year, action: 'submit' });
      setEditing(false);
      notifications.show({
        color: 'teal',
        message: requestApproval ? t('actionDone') : t('saved'),
      });
    } catch {
      if (saved && requestApproval) {
        setEditing(false);
        notifications.show({ color: 'orange', message: t('savedButSubmitFailed') });
      } else {
        notifications.show({ color: 'red', message: t('saveFailed') });
      }
    }
  };
  const runAction = async (kind: 'submit' | 'approve' | 'reject', reason = '') => {
    if (kind === 'reject' && !reason.trim()) return;
    try {
      await action.mutateAsync({ year, action: kind, note: reason?.trim() ?? '' });
      if (kind === 'reject') {
        setRejectOpen(false);
        setRejectReason('');
      }
      notifications.show({ color: 'teal', message: t('actionDone') });
    } catch {
      notifications.show({ color: 'red', message: t('actionFailed') });
    }
  };
  return (
    <AppShellLayout>
      <Box p={{ base: 'md', sm: 'xl' }} pt={0}>
        <Stack gap="lg">
          {!editing && (
            <BudgetLanding
              year={year}
              setYear={setYear}
              canCreate={read && !exists && create && !list.isError}
              onCreate={() => openEditor()}
              showEmpty={read && !exists && !list.isLoading && !list.isError}
              showApprovedActions={detail.data?.status === 'APPROVED'}
              canRevise={update && Boolean(detail.data?.canEdit)}
              onRevise={() => openEditor()}
              onExport={(format) => exportReport(year, format)}
            />
          )}
          {(!isReady || list.isLoading || (exists && detail.isLoading)) && (
            <Text>{t('loading')}</Text>
          )}
          {isReady && !read && <Alert color="orange">{t('noAccess')}</Alert>}
          {(list.isError || detail.isError || accounts.isError) && (
            <Alert color="red">{t('loadFailed')}</Alert>
          )}
          {editing && (exists ? update : create) && (
            <BudgetEditor
              year={year}
              exists={exists}
              name={name}
              setName={setName}
              note={note}
              setNote={setNote}
              incomeTotal={incomeTotal}
              expenseTotal={expenseTotal}
              money={money}
              precision={precision}
              lineGroups={lineGroups}
              approvedLines={detail.data?.approvedVersion?.lines ?? []}
              approvedRevision={detail.data?.approvedVersion?.revision ?? null}
              addAccount={addAccount}
              hasPrevious={!!previous.data}
              fillFromPrevious={fillFromPrevious}
              fillFromActual={fillFromActual}
              fillingActual={fillingActual}
              restoreApproved={() =>
                setLines(draftFromLines(detail.data?.approvedVersion?.lines ?? []))
              }
              accounts={accounts.data?.accounts ?? []}
              changeAnnual={changeAnnual}
              applyAccountAction={applyAccountAction}
              months={months}
              changeLine={changeLine}
              monthLabel={monthLabel}
              removeAccount={(groupIndex) =>
                setLines((current) =>
                  current.filter((_, position) => Math.floor(position / 12) !== groupIndex)
                )
              }
              savePending={save.isPending}
              onSubmit={() => submit(false)}
              onSubmitApproval={() => submit(true)}
              requiresRevisionReason={
                !!detail.data?.approvedVersion || detail.data?.status === 'APPROVED'
              }
              onCancel={() => setEditing(false)}
              canImport={
                importRight &&
                !!accounts.data &&
                (!exists ||
                  (Boolean(detail.data?.canEdit) && detail.data?.status !== 'PENDING_APPROVAL'))
              }
              revision={detail.data?.revision ?? 0}
              lines={lines}
              onImport={(imported) =>
                setLines((current) => mergeBudgetImportLines(current, imported))
              }
            />
          )}
          {detail.data && detail.data.status === 'PENDING_APPROVAL' && !editing && (
            <BudgetPendingReview
              budget={detail.data}
              accounts={accounts.data?.accounts ?? []}
              monthLabel={monthLabel}
              money={money}
              currentLanguage={currentLanguage}
              actionPending={action.isPending}
              onApprove={() => runAction('approve')}
              onReject={() => setRejectOpen(true)}
            />
          )}
          {detail.data && detail.data.status !== 'PENDING_APPROVAL' && !editing && (
            <BudgetStatusCard
              budget={detail.data}
              year={year}
              approvedDateLabel={approvedDateLabel}
              update={update}
              actionPending={action.isPending}
              onEdit={openEditor}
              onSubmit={() => runAction('submit')}
              onApprove={() => runAction('approve')}
              onReject={() => setRejectOpen(true)}
            />
          )}
          {detail.data && ['DRAFT', 'REJECTED'].includes(detail.data.status) && !editing && (
            <BudgetDraftPreview
              lines={detail.data.lines}
              accounts={accountOptions}
              monthLabel={monthLabel}
              money={money}
              precision={precision}
            />
          )}
          {detail.data &&
            (detail.data.status === 'APPROVED' || detail.data.approvedVersion) &&
            !editing && (
              <BudgetAccountReport
                key={detail.data.id}
                budget={
                  detail.data.approvedVersion
                    ? {
                        ...detail.data,
                        name: detail.data.approvedVersion.name,
                        revision: detail.data.approvedVersion.revision,
                      }
                    : detail.data
                }
                months={months}
                monthLabel={monthLabel}
                money={money}
              />
            )}
          <BudgetApprovalHistorySection
            budget={detail.data}
            hidden={editing}
            accountOptions={accountOptions}
            money={money}
            currentLanguage={currentLanguage}
          />
          <Modal
            opened={rejectOpen}
            onClose={() => setRejectOpen(false)}
            title={t('returnBudgetReason')}
          >
            <Stack>
              <Textarea
                label={t('returnBudgetReason')}
                value={rejectReason}
                onChange={(event) => setRejectReason(event.currentTarget.value)}
                required
              />
              <Button
                color="red"
                loading={action.isPending}
                disabled={!rejectReason.trim()}
                onClick={() => runAction('reject', rejectReason)}
              >
                {t('returnBudget')}
              </Button>
            </Stack>
          </Modal>
        </Stack>
      </Box>
    </AppShellLayout>
  );
}
