import { afterEach, describe, expect, it, vi } from 'vitest';
import { getPurchaseSignature, SignatureNotFoundError } from './purchaseSignatureApi';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('public purchase signature lookup', () => {
  it('fetches the signed record without authorization headers', async () => {
    const record = {
      number: 'FPPBJ/2026/12/0001',
      action: 'Disetujui',
      name: 'Asep',
      title: 'Chief Finance',
      at: '2026-12-08T12:00:00.000Z',
    };
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ data: record }) });
    vi.stubGlobal('fetch', fetchMock);

    await expect(getPurchaseSignature('a/b')).resolves.toEqual(record);
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls[0][0]).toContain('/v1/purchase-signatures/a%2Fb');
    expect(fetchMock.mock.calls[0]).toHaveLength(1);
  });

  it('distinguishes an invalid token from a service error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status: 404, ok: false }));
    await expect(getPurchaseSignature('expired')).rejects.toBeInstanceOf(SignatureNotFoundError);

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status: 503, ok: false }));
    await expect(getPurchaseSignature('valid')).rejects.toThrow('503');
  });
});
