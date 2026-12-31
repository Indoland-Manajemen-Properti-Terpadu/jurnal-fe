/** Parse day-first dates entered with either displayed or typed separators. */
export const parseDayFirstDate = (value: string): Date | null => {
  const match = /^(\d{2})([/-])(\d{2})\2(\d{4})$/.exec(value.trim());
  if (!match) return null;
  const [, dayText, , monthText, yearText] = match;
  const day = Number(dayText);
  const month = Number(monthText);
  const year = Number(yearText);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
    ? date
    : null;
};
