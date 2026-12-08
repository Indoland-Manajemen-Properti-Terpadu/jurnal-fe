import { BASE_URL } from '@/lib/http/endpoints';

export interface PurchaseSignature {
  number: string;
  action: string;
  name: string;
  title: string;
  at: string;
}

export class SignatureNotFoundError extends Error {}

/** Public QR destination: deliberately uses no authenticated API client or site header. */
export const getPurchaseSignature = async (token: string): Promise<PurchaseSignature> => {
  const response = await fetch(`${BASE_URL}/v1/purchase-signatures/${encodeURIComponent(token)}`);
  if (response.status === 404) throw new SignatureNotFoundError();
  if (!response.ok) throw new Error(`Signature lookup failed: ${response.status}`);
  const body = (await response.json()) as { data: PurchaseSignature };
  return body.data;
};
