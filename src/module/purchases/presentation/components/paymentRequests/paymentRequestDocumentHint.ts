interface DocumentHintInput {
  vendorNames: string[];
  isAdvance: boolean;
  orderNumber?: string;
  billNumbers: string[];
  noDocumentSelected: string;
  vendorCount: (count: number) => string;
}

export const paymentRequestDocumentHint = ({
  vendorNames,
  isAdvance,
  orderNumber,
  billNumbers,
  noDocumentSelected,
  vendorCount,
}: DocumentHintInput) => ({
  title:
    vendorNames.length === 1
      ? vendorNames[0]
      : vendorNames.length > 1
        ? vendorCount(vendorNames.length)
        : undefined,
  hint: isAdvance
    ? orderNumber || noDocumentSelected
    : billNumbers.length > 0
      ? billNumbers.join(', ')
      : noDocumentSelected,
});
