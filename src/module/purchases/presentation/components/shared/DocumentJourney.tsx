import { useState } from 'react';
import { Anchor, Text, ThemeIcon, UnstyledButton } from '@mantine/core';
import { IconCheck, IconChevronDown, IconChevronUp, IconEye, IconRoute } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import {
  isApprovedRequestStatus,
  isClosedStatus,
  isIssuedOrderStatus,
  type ChainDocumentCollection,
  type JourneyKind,
  type JourneyStepData,
} from '@/module/purchases/domain/documentChain';
import { StatusBadge } from '@/module/purchases/presentation/components/shared/StatusBadge';
import { SectionCard } from '@/module/purchases/presentation/components/shared/SectionCard';
import classes from '@/module/purchases/presentation/components/shared/Journey.module.css';

export type JourneyStep = JourneyStepData;
type JourneyDoc = JourneyStep['documents'][number];

/** Keep the document number prominent; the process state is secondary context. */
const DocRow = ({
  doc,
  showStatusBadge = false,
  hideStatus = false,
}: Readonly<{ doc: JourneyDoc; showStatusBadge?: boolean; hideStatus?: boolean }>) => {
  const { t, currentLanguage } = useTranslation('purchases');
  const closed = isClosedStatus(doc.status);
  const paymentRequestLabel =
    doc.statusContext === 'paymentRequest' && doc.status === 'APPROVED'
      ? t('paymentRequests.statusLabels.APPROVED')
      : doc.statusContext === 'paymentRequest' && doc.status === 'PROCESSED'
        ? t('paymentRequests.statusLabels.PROCESSED')
        : undefined;
  const label =
    paymentRequestLabel ??
    (currentLanguage === 'id' && doc.statusLabel ? doc.statusLabel : t(`status.${doc.status}`));
  return (
    <div
      className={classes.doc}
      data-current={doc.current || undefined}
      data-closed={closed || undefined}
    >
      <div className={classes.docMain}>
        <div className={classes.docIdentity}>
          <Anchor
            component={Link}
            to={doc.to}
            fz="sm"
            fw={700}
            c={closed ? 'dimmed' : undefined}
            aria-current={doc.current ? 'page' : undefined}
          >
            {doc.number}
          </Anchor>
          {showStatusBadge && (
            <StatusBadge
              status={doc.status}
              label={doc.statusLabel}
              englishLabel={paymentRequestLabel}
            />
          )}
        </div>
        {!showStatusBadge && !hideStatus && (
          <Text fz="xs" c="dimmed">
            {label}
          </Text>
        )}
      </div>
      {doc.current && (
        <span className={classes.current}>
          <IconEye size={14} stroke={1.8} aria-hidden="true" />
          {t('journey.thisDocument')}
        </span>
      )}
    </div>
  );
};

/** The documents of a step; cancelled ones fold away unless one of them is the one on screen. */
const StepDocuments = ({
  documents,
  showStatusBadge = false,
  hideStatus = false,
}: Readonly<{ documents: JourneyDoc[]; showStatusBadge?: boolean; hideStatus?: boolean }>) => {
  const { t } = useTranslation('purchases');
  const [open, setOpen] = useState(false);
  const shown = documents.filter((doc) => !isClosedStatus(doc.status) || doc.current);
  const folded = documents.filter((doc) => isClosedStatus(doc.status) && !doc.current);

  return (
    <div className={classes.docs}>
      {shown.map((doc) => (
        <DocRow key={doc.id} doc={doc} showStatusBadge={showStatusBadge} hideStatus={hideStatus} />
      ))}
      {open &&
        folded.map((doc) => (
          <DocRow
            key={doc.id}
            doc={doc}
            showStatusBadge={showStatusBadge}
            hideStatus={hideStatus}
          />
        ))}
      {folded.length > 0 && (
        <UnstyledButton className={classes.fold} onClick={() => setOpen((value) => !value)}>
          {open ? <IconChevronUp size={14} /> : <IconChevronDown size={14} />}
          <Text span fz="xs" fw={500}>
            {open
              ? t('journey.hideCancelled')
              : t('journey.showCancelled', { count: folded.length })}
          </Text>
        </UnstyledButton>
      )}
    </div>
  );
};

/**
 * The purchase flow of one document: numbered circles on a line (a check once done, a dash when
 * skipped). Each step lists its documents as quiet rows, the one on screen highlighted, and the
 * cancelled ones folded away so what still counts stands out.
 */
const GROUP_LABELS: Record<ChainDocumentCollection, string> = {
  purchaseRequests: 'request',
  purchaseOrders: 'order',
  goodsReceipts: 'receipt',
  purchaseBills: 'bill',
  paymentRequests: 'settlement',
  purchasePayments: 'voucher',
  purchaseReturns: 'return',
};

const groupLabel = (kind: JourneyKind, collection: ChainDocumentCollection): string => {
  if (collection === 'purchaseBills' && kind === 'advance') return 'advanceBill';
  if (collection === 'purchaseBills' && kind === 'receipt') return 'progressBill';
  if (collection === 'purchaseBills' && kind === 'retention') return 'retentionBill';
  return GROUP_LABELS[collection];
};

const PRIMARY_GROUP: Partial<Record<JourneyKind, ChainDocumentCollection>> = {
  request: 'purchaseRequests',
  order: 'purchaseOrders',
  receipt: 'goodsReceipts',
  bill: 'purchaseBills',
  return: 'purchaseReturns',
};

export const DocumentJourney = ({
  steps,
  flowDriven = false,
}: Readonly<{ steps: JourneyStep[]; flowDriven?: boolean }>) => {
  const { t } = useTranslation('purchases');

  if (flowDriven) {
    return (
      <SectionCard icon={IconRoute} title={t('journey.title')} subtitle={t('journey.subtitle')}>
        {steps.length === 0 ? (
          <Text fz="sm" c="dimmed" className={classes.flowEmpty}>
            {t('journey.noStages')}
          </Text>
        ) : (
          <ol className={classes.list}>
            {steps.map((step, index) => {
              const groups = step.documentGroups ?? [];
              const issuedOrder =
                step.kind === 'order' &&
                step.documents.some((doc) => isIssuedOrderStatus(doc.status));
              const approvedRequest =
                step.kind === 'request' &&
                step.documents.some((doc) => isApprovedRequestStatus(doc.status));
              const completedProcurement = step.kind === 'procurement' && step.state === 'done';
              const completedPurchase =
                step.kind === 'completion' && step.completed === true && step.state === 'done';
              const completedPaymentStage =
                (step.kind === 'advance' || step.kind === 'retention') && step.state === 'done';
              const stageStatus =
                step.state !== 'done'
                  ? undefined
                  : approvedRequest
                    ? t('journey.stageState.approved')
                    : issuedOrder
                      ? t('journey.stageState.issued')
                      : completedPurchase || completedPaymentStage
                        ? t('journey.stageState.paid')
                        : completedProcurement || step.documents.length > 0
                          ? t('journey.stageState.done')
                          : undefined;
              return (
                <li
                  key={`${step.kind}-${index}`}
                  className={classes.item}
                  data-done={step.state === 'done'}
                  data-current={step.current || undefined}
                >
                  <ThemeIcon
                    size={22}
                    radius="xl"
                    className={classes.marker}
                    variant={
                      step.state === 'done' ? 'filled' : step.state === 'next' ? 'light' : 'white'
                    }
                    color={step.state === 'todo' || step.state === 'skipped' ? 'gray' : 'primary'}
                    bd={
                      step.state === 'todo' || step.state === 'skipped'
                        ? '1px solid var(--mantine-color-gray-4)'
                        : step.state === 'next'
                          ? '1px solid var(--mantine-color-primary-3)'
                          : undefined
                    }
                  >
                    {step.state === 'done' ? (
                      <IconCheck size={12} stroke={2.5} />
                    ) : (
                      <Text fz="xs" fw={600} component="span">
                        {index + 1}
                      </Text>
                    )}
                  </ThemeIcon>
                  <div className={classes.body}>
                    <div className={classes.head}>
                      <div className={classes.stageTitle}>
                        <Text
                          fz="sm"
                          fw={700}
                          lh={1.35}
                          c={step.state === 'done' || step.state === 'next' ? 'dark.9' : 'dimmed'}
                        >
                          {step.kind === 'completion'
                            ? t('journey.completion')
                            : step.stageLabel || t(`journey.${step.kind}`)}
                        </Text>
                        {step.documents.length > 1 && (
                          <Text fz="xs" c="dimmed" className={classes.stageCount}>
                            {t('journey.docCount', { count: step.documents.length })}
                          </Text>
                        )}
                      </div>
                      <span className={classes.stageMeta}>
                        {stageStatus && (
                          <span
                            className={classes.stageState}
                            data-state={
                              approvedRequest ? 'approved' : issuedOrder ? 'issued' : step.state
                            }
                          >
                            {stageStatus}
                          </span>
                        )}
                      </span>
                    </div>
                    {step.state === 'skipped' ? (
                      <Text fz="sm" c="dimmed" className={classes.flowNote}>
                        {t('journey.notApplicable')}
                      </Text>
                    ) : step.note ? (
                      <Text fz="sm" c="dimmed" className={classes.flowNote}>
                        {step.kind === 'completion' && step.note === 'Masa pemeliharaan'
                          ? t('journey.maintenance')
                          : step.note}
                      </Text>
                    ) : null}
                    {groups.length > 0 ? (
                      <div className={classes.flowGroups}>
                        {groups.map((group) => (
                          <div key={group.collection} className={classes.flowGroup}>
                            {group.collection !== PRIMARY_GROUP[step.kind] && (
                              <Text fz="sm" fw={500} c="dimmed" className={classes.flowGroupLabel}>
                                {t(`journey.${groupLabel(step.kind, group.collection)}`)}
                              </Text>
                            )}
                            {group.documents.length > 0 ? (
                              <StepDocuments documents={group.documents} hideStatus />
                            ) : (
                              <Text fz="sm" c="dimmed">
                                {t(`journey.empty.${GROUP_LABELS[group.collection]}`)}
                              </Text>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : !step.note && step.state !== 'skipped' && step.kind !== 'completion' ? (
                      <Text fz="sm" c="dimmed">
                        {t(`journey.empty.${step.kind}`)}
                      </Text>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </SectionCard>
    );
  }

  const paymentKinds: JourneyKind[] = ['advance', 'settlement', 'voucher'];
  const paymentSteps = steps.filter((step) => paymentKinds.includes(step.kind));
  const bill = steps.find((step) => step.kind === 'bill');
  const visibleSteps = steps.filter((step) => !paymentKinds.includes(step.kind));
  const paymentState = paymentSteps.some((step) => step.kind === 'voucher' && step.state === 'done')
    ? 'done'
    : paymentSteps.some(
          (step) => step.current || (step.kind !== 'advance' && step.state === 'next')
        )
      ? 'next'
      : 'todo';
  const payment: JourneyStep = {
    kind: 'settlement',
    state: paymentState,
    documents: [],
    current: paymentSteps.some((step) => step.current),
  };
  const returnIndex = visibleSteps.findIndex((step) => step.kind === 'return');
  visibleSteps.splice(returnIndex < 0 ? visibleSteps.length : returnIndex, 0, payment);
  const receiptIndex = visibleSteps.findIndex((step) => step.kind === 'receipt');
  if (
    receiptIndex >= 0 &&
    bill?.state === 'done' &&
    visibleSteps[receiptIndex].documents.every((doc) => isClosedStatus(doc.status))
  ) {
    visibleSteps[receiptIndex] = { ...visibleSteps[receiptIndex], state: 'skipped' };
  }

  const renderPayment = () => (
    <div className={classes.payment}>
      {paymentSteps.map((step) => (
        <div key={step.kind} className={classes.paymentGroup}>
          <Text fz="sm" c="dimmed">
            {t(`journey.${step.kind}`)}
          </Text>
          {step.documents.length > 0 ? (
            <StepDocuments documents={step.documents} />
          ) : (
            <Text fz="sm" c="dimmed">
              {t(`journey.empty.${step.kind}`)}
            </Text>
          )}
        </div>
      ))}
    </div>
  );

  return (
    <SectionCard icon={IconRoute} title={t('journey.title')} subtitle={t('journey.subtitle')}>
      <ol className={classes.list}>
        {visibleSteps.map((step, index) => (
          <li key={step.kind} className={classes.item} data-done={step.state === 'done'}>
            <ThemeIcon
              size={22}
              radius="xl"
              className={classes.marker}
              variant={step.state === 'done' ? 'filled' : step.state === 'next' ? 'light' : 'white'}
              color={step.state === 'todo' || step.state === 'skipped' ? 'gray' : 'primary'}
              bd={
                step.state === 'todo' || step.state === 'skipped'
                  ? '1px solid var(--mantine-color-gray-4)'
                  : step.state === 'next'
                    ? '1px solid var(--mantine-color-primary-3)'
                    : undefined
              }
            >
              {step.state === 'done' ? (
                <IconCheck size={12} stroke={2.5} />
              ) : (
                <Text fz="xs" fw={600} component="span">
                  {index + 1}
                </Text>
              )}
            </ThemeIcon>
            <div className={classes.body}>
              <div className={classes.head}>
                <Text
                  fz="sm"
                  fw={700}
                  lh={1.35}
                  c={step.state === 'done' || step.state === 'next' ? 'dark.9' : 'dimmed'}
                >
                  {step.label === 'reorder'
                    ? t('orders.reorder.approval')
                    : t(`journey.${step.kind}`)}
                </Text>
                {step.documents.length > 1 && (
                  <Text fz="xs" c="dimmed">
                    {t('journey.docCount', { count: step.documents.length })}
                  </Text>
                )}
              </div>
              {step === payment ? (
                renderPayment()
              ) : step.documents.length > 0 ? (
                <>
                  {step.state === 'skipped' && (
                    <Text fz="sm" c="dimmed">
                      {t('journey.notApplicable')}
                    </Text>
                  )}
                  <StepDocuments documents={step.documents} />
                </>
              ) : (
                <Text fz="sm" c="dimmed">
                  {step.state === 'skipped'
                    ? t('journey.notApplicable')
                    : step.note
                      ? step.note
                      : t(
                          step.state === 'done'
                            ? `journey.done.${step.kind}`
                            : `journey.empty.${step.kind}`
                        )}
                </Text>
              )}
            </div>
          </li>
        ))}
      </ol>
    </SectionCard>
  );
};
