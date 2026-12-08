/** The public endpoint may return an ISO timestamp or a time already formatted in WIB. */
export const formatSignatureTime = (value: string, language: 'id' | 'en'): string => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(language === 'id' ? 'id-ID' : 'en-US', {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: 'Asia/Jakarta',
  }).format(date);
};
