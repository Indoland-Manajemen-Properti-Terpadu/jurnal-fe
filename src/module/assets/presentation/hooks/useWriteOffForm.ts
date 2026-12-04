import { useEffect, useMemo, useState } from 'react';
import dayjs from 'dayjs';
import { t } from '@/i18n';
import type { AssetItem } from '@/module/assets/domain/asset';
import type { WriteOffDraft, WriteOffSignature } from '@/module/assets/domain/writeOff';
import {
  canBeFullyDepreciated,
  documentTitleKey,
  receivedAmount,
  validateWriteOffDraft,
  writeOffChecklist,
  type WriteOffField,
} from '@/module/assets/domain/writeOffRules';
import type { WriteOffSheetModel } from '@/module/assets/presentation/components/WriteOffSheet';
import { useDisposalPreview } from '@/module/assets/presentation/hooks/useAssetQueries';
import { useApprovalRules } from '@/module/settings';
import { useMyGrants } from '@/module/user-management';

const EMPTY_DRAFT: WriteOffDraft = {
  type: null,
  incidentDate: '',
  description: '',
  hasProceeds: false,
  proceedsAmount: 0,
  proceedsAccount: '',
  gainLossAccount: '',
  evidence: [],
  documentSource: 'GENERATED',
  companyDocumentNumber: '',
  documentFile: null,
  uploadedDocumentConfirmed: false,
  signature: null,
};

const isImage = (file: File) => file.type.startsWith('image/');

/** State, checks and the live document of the report form for one asset. */
export const useWriteOffForm = (asset: AssetItem, submitterName: string) => {
  const { can } = useMyGrants();
  const approvalRules = useApprovalRules(can('JP-SETT-AF', 'read'));
  const [today] = useState(() => dayjs().format('YYYY-MM-DD'));
  // The incident usually happened today; an asset acquired after today has no valid date yet.
  const [draft, setDraft] = useState<WriteOffDraft>(() => ({
    ...EMPTY_DRAFT,
    incidentDate: asset.acquisitionDate <= today ? today : '',
  }));
  const [touched, setTouched] = useState<Set<WriteOffField>>(new Set());
  const [showAll, setShowAll] = useState(false);

  const ctx = useMemo(
    () => ({ today, acquisitionDate: asset.acquisitionDate }),
    [today, asset.acquisitionDate]
  );

  const set = <K extends keyof WriteOffDraft>(key: K, value: WriteOffDraft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setTouched((current) => new Set(current).add(key as WriteOffField));
  };

  // The preview needs a valid date first; whether "fully depreciated" fits depends on the preview.
  const received = receivedAmount(draft);
  const dateReady = Boolean(draft.incidentDate) && !validateWriteOffDraft(draft, ctx).incidentDate;
  const preview = useDisposalPreview(asset.id, dateReady ? draft.incidentDate : '', received);
  const bookValue = preview.data?.bookValue ?? asset.netBookValue;
  const fullyDepreciatedAllowed = canBeFullyDepreciated(bookValue, asset.residualValue);
  const fullCtx = { ...ctx, fullyDepreciatedAllowed };

  const allErrors = validateWriteOffDraft(draft, fullCtx);
  // A field shows its error once the user has worked on it, or after a submit attempt.
  const errors = Object.fromEntries(
    Object.entries(allErrors).filter(([key]) => showAll || touched.has(key as WriteOffField))
  ) as Partial<Record<WriteOffField, string>>;
  const checklist = writeOffChecklist(draft, fullCtx);
  const ready = checklist.every((row) => row.done);

  const evidenceUrls = useMemo(
    () => draft.evidence.map((file) => (isImage(file) ? URL.createObjectURL(file) : null)),
    [draft.evidence]
  );
  const signatureUrl = useMemo(
    () => (draft.signature ? URL.createObjectURL(draft.signature) : null),
    [draft.signature]
  );
  useEffect(
    () => () => evidenceUrls.forEach((url) => url && URL.revokeObjectURL(url)),
    [evidenceUrls]
  );
  useEffect(
    () => () => {
      if (signatureUrl) URL.revokeObjectURL(signatureUrl);
    },
    [signatureUrl]
  );

  const tr = (key: string) => t(key, undefined, 'assetWriteOffs');

  // The backend copies these levels into the report, filtering by the book value on the incident date.
  const approvalStep = approvalRules.data?.find((item) => item.step.key === 'ASSET_WRITE_OFF');
  const levels =
    approvalStep?.step.enabled !== false
      ? approvalStep?.rule.levels.filter(
          (level) => preview.data && level.minAmount <= preview.data.bookValue
        )
      : undefined;

  const signatures: WriteOffSignature[] = [
    {
      title: tr('signSubmitter'),
      name: submitterName || null,
      role: tr('roleSubmitter'),
      signedAt: draft.signature ? today : null,
      state: draft.signature ? 'signed' : 'waiting',
      imageUrl: signatureUrl,
      note: null,
    },
    ...(levels ?? []).map((level, index, applicable) => ({
      title:
        applicable.length > 1
          ? `${tr('signApprover')} (${level.name || t('approvalLevel', { number: index + 1 }, 'assetWriteOffs')})`
          : tr('signApprover'),
      name: null,
      role:
        level.roles
          .map((role) => role.name)
          .filter(Boolean)
          .join(' / ') || tr('roleApprover'),
      signedAt: null,
      state: 'waiting' as const,
      imageUrl: null,
      note: null,
    })),
  ];

  const previewModel: WriteOffSheetModel = {
    titleKey: draft.type ? documentTitleKey(draft.type) : 'docTitleDraft',
    number: null,
    status: null,
    snapshot: {
      code: asset.code,
      name: asset.name,
      categoryName: asset.categoryName,
      location: asset.location,
      brand: asset.brand,
      modelType: asset.modelType,
      serialNumber: asset.serialNumber,
      acquisitionDate: asset.acquisitionDate,
      acquisitionCost: asset.acquisitionCost,
    },
    incidentDate: draft.incidentDate,
    description: draft.description,
    figures: preview.data
      ? {
          bookValue: preview.data.bookValue,
          catchUp: preview.data.catchUpDepreciation,
          received,
          gainLoss: preview.data.gainLoss,
          estimate: true,
        }
      : null,
    figuresLoading: preview.isFetching || preview.waiting,
    attachments: draft.evidence.map((file, index) => ({
      name: file.name,
      url: evidenceUrls[index],
      isImage: isImage(file),
    })),
    signatures,
    approvalHint: levels?.length ? null : tr('approvalPreviewUnavailable'),
  };

  return {
    draft,
    set,
    today,
    ctx,
    errors,
    allErrors,
    checklist,
    ready,
    previewModel,
    fullyDepreciatedAllowed,
    revealErrors: () => setShowAll(true),
    isDirty: () => touched.size > 0,
  };
};
