export const submitter = {
  title: 'Dibuat oleh',
  name: 'Edi Firman Asep Santoso',
  role: 'Pengaju',
  signedAt: '2026-11-17T09:40:23.587Z',
  state: 'signed',
  image: { filePath: 'uploads/sig.png', mimeType: 'image/png' },
};

export const pending = {
  id: 'r1',
  number: 'BA/ASET/2026/11/0002',
  asset: 'a1',
  type: 'scrapped',
  status: 'PENDING_APPROVAL',
  incidentDate: '2026-11-10T00:00:00.000Z',
  description: 'Mesin dihapuskan karena sudah tidak layak pakai.',
  attachments: [
    { id: 'f1', filePath: 'uploads/ev.png', fileName: 'ev.png', mimeType: 'image/png' },
  ],
  proceedsAmount: 0,
  snapshot: {
    code: 'ZZ-TEST/009',
    name: 'Mesin Uji',
    acquisitionDate: '2026-10-15T00:00:00.000Z',
    acquisitionCost: 13000000,
    accumulatedDepreciation: 229166.67,
    bookValue: 12770833.33,
    estimatedGainLoss: -12770833.33,
  },
  createdBy: { id: 'u1', name: 'Edi Firman Asep Santoso' },
  submittedAt: '2026-11-17T09:40:23.576Z',
  pendingApprovers: [{ roles: [{ name: 'Chief Finance', approved: false }] }],
  canDecide: true,
  signatures: [
    submitter,
    {
      title: 'Disetujui oleh',
      name: null,
      role: 'Chief Finance',
      signedAt: null,
      state: 'waiting',
    },
  ],
};

export const approved = {
  ...pending,
  status: 'APPROVED',
  canDecide: false,
  pendingApprovers: [],
  result: { accumulatedDepreciation: 229166.67, bookValue: 12770833.33, gainLoss: -12770833.33 },
  approvals: [{ at: '2026-11-17T09:42:42.493Z' }],
  signatures: [
    submitter,
    {
      title: 'Disetujui oleh',
      name: 'Raga',
      role: 'Chief Finance',
      signedAt: '2026-11-17T09:42:42.493Z',
      state: 'signed',
    },
  ],
};

export const rejected = (reason: string) => ({
  ...pending,
  status: 'REJECTED',
  canDecide: false,
  pendingApprovers: [],
  rejectedAt: '2026-11-17T09:42:31.295Z',
  signatures: [
    submitter,
    {
      title: 'Ditolak oleh',
      name: 'Raga',
      role: 'Penyetuju',
      signedAt: '2026-11-17T09:42:31.295Z',
      state: 'rejected',
      note: reason,
    },
  ],
});
