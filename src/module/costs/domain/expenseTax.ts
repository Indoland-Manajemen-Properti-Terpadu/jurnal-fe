export interface ConfiguredTax {
  id?: string;
  name: string;
  rate: number;
  purchaseAccount?: string | { id?: string } | null;
}

/** The current expense API only represents the configured 11% VAT as a boolean. */
export const findConfiguredExpensePpn = <T extends ConfiguredTax>(taxes: readonly T[]): T | null =>
  taxes.find((tax) => tax.rate === 11 && /ppn|vat/i.test(tax.name)) ?? null;

export const findConfiguredExpensePph = <T extends ConfiguredTax>(taxes: readonly T[]): T[] =>
  taxes.filter(
    (tax) => Boolean(tax.id) && /pph/i.test(tax.name) && Number.isFinite(tax.rate) && tax.rate >= 0
  );

export const configuredExpensePpnLabel = (tax: ConfiguredTax): string => {
  const ratePattern = new RegExp(`${tax.rate}(?:\\.0+)?\\s*%`);
  return ratePattern.test(tax.name) ? tax.name : `${tax.name} ${tax.rate}%`;
};

export const configuredExpensePphLabel = (tax: ConfiguredTax): string => {
  const ratePattern = new RegExp(`${tax.rate}(?:\\.0+)?\\s*%`);
  return ratePattern.test(tax.name) ? tax.name : `${tax.name} ${tax.rate}%`;
};
