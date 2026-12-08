interface ConfiguredTax {
  name: string;
  rate: number;
}

/** The current expense API only represents the configured 11% VAT as a boolean. */
export const findConfiguredExpensePpn = <T extends ConfiguredTax>(taxes: readonly T[]): T | null =>
  taxes.find((tax) => tax.rate === 11 && /ppn|vat/i.test(tax.name)) ?? null;

export const configuredExpensePpnLabel = (tax: ConfiguredTax): string => {
  const ratePattern = new RegExp(`${tax.rate}(?:\\.0+)?\\s*%`);
  return ratePattern.test(tax.name) ? tax.name : `${tax.name} ${tax.rate}%`;
};
