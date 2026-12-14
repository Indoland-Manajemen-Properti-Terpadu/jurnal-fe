export interface ConfiguredTax {
  id?: string;
  name: string;
  rate: number;
  dppNumerator?: number;
  dppDenominator?: number;
  isActive?: boolean;
  taxType?: 'ppn' | 'other' | 'pph';
  purchaseAccount?: string | { id?: string } | null;
}

export const configuredExpenseTaxType = (tax: ConfiguredTax): 'ppn' | 'other' => {
  if (tax.taxType === 'ppn') return 'ppn';
  if (tax.taxType === 'other' || tax.taxType === 'pph') return 'other';
  return /pph/i.test(tax.name) ? 'other' : 'ppn';
};

export const findConfiguredExpenseTaxes = <T extends ConfiguredTax>(
  taxes: readonly T[],
  taxType: 'ppn' | 'other'
): T[] =>
  taxes.filter(
    (tax) =>
      Boolean(tax.id) &&
      tax.isActive !== false &&
      configuredExpenseTaxType(tax) === taxType &&
      Number.isFinite(tax.rate) &&
      tax.rate >= 0 &&
      tax.rate <= 100
  );

/** Kept for older callers that only need a single default VAT. */
export const findConfiguredExpensePpn = <T extends ConfiguredTax>(taxes: readonly T[]): T | null =>
  findConfiguredExpenseTaxes(taxes, 'ppn')[0] ?? null;

export const findConfiguredExpensePph = <T extends ConfiguredTax>(taxes: readonly T[]): T[] =>
  findConfiguredExpenseTaxes(taxes, 'other');

export const buildExpenseTaxSelectors = (taxes: readonly ConfiguredTax[]) => {
  const ppnTaxes = findConfiguredExpenseTaxes(taxes, 'ppn');
  const additionalTaxes = findConfiguredExpenseTaxes(taxes, 'other');
  const toOption = (tax: ConfiguredTax) => ({
    value: tax.id as string,
    label: configuredExpenseTaxOptionLabel(tax),
  });

  return {
    ppnOptions: ppnTaxes.map(toOption),
    additionalTaxOptions: additionalTaxes.map(toOption),
    hasPpnTax: taxes.some((tax) => configuredExpenseTaxType(tax) === 'ppn'),
    hasAdditionalTax: taxes.some((tax) => configuredExpenseTaxType(tax) === 'other'),
  };
};

export const restoreLegacyExpenseTaxSelections = <TLine extends { ppnTax: string; pphTax: string }>(
  lines: TLine[],
  storedPpnLines: readonly boolean[],
  withholdingTaxCode: string,
  taxes: readonly ConfiguredTax[]
): TLine[] => {
  const defaultPpnId = findConfiguredExpensePpn(taxes)?.id;
  const restored = lines.map((line, index) =>
    storedPpnLines[index] && !line.ppnTax && defaultPpnId ? { ...line, ppnTax: defaultPpnId } : line
  );
  if (!withholdingTaxCode || restored.some((line) => line.pphTax)) return restored;
  const taxCode = withholdingTaxCode.trim().toLocaleLowerCase();
  const legacyTax = findConfiguredExpensePph(taxes).find((tax) =>
    tax.name.trim().toLocaleLowerCase().startsWith(taxCode)
  );
  return legacyTax?.id
    ? restored.map((line) => ({ ...line, pphTax: legacyTax.id as string }))
    : restored;
};

export const configuredExpenseTaxLabel = (tax: ConfiguredTax): string => {
  const ratePattern = new RegExp(`${tax.rate}(?:\\.0+)?\\s*%`);
  return ratePattern.test(tax.name) ? tax.name : `${tax.name} ${tax.rate}%`;
};

export const configuredExpenseTaxOptionLabel = (tax: ConfiguredTax): string =>
  `${configuredExpenseTaxLabel(tax)} (${configuredExpenseTaxType(tax) === 'ppn' ? '+' : '−'}${tax.rate}%)`;

export const configuredExpensePpnLabel = configuredExpenseTaxLabel;

export const configuredExpensePphLabel = configuredExpenseTaxLabel;
