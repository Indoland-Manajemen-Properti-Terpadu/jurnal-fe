export const billSummaryTaxLabel = (name: string, rate: number, language: string): string => {
  const formattedRate = new Intl.NumberFormat(language, { maximumFractionDigits: 2 }).format(rate);
  const rateSuffix = name.match(/\s*\(?\s*(\d+(?:[.,]\d+)?)\s*%\)?\s*$/);
  const nameRate = rateSuffix?.[1] ? Number(rateSuffix[1].replace(',', '.')) : null;
  const baseName = nameRate === rate ? name.slice(0, rateSuffix?.index).trim() : name.trim();
  const localizedName = language === 'en' && /^ppn(?:\s|$)/i.test(baseName) ? 'VAT' : baseName;

  return localizedName ? `${localizedName} ${formattedRate}%` : `${formattedRate}%`;
};
