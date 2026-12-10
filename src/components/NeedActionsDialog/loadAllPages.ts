/** Fetches a complete, bounded API page sequence so the modal can paginate mixed actions locally. */
export async function loadAllPages<T>(
  fetchPage: (page: number) => Promise<{ items: T[]; pagination: { totalPages: number } }>
): Promise<T[]> {
  const first = await fetchPage(1);
  const items = [...first.items];
  for (let page = 2; page <= first.pagination.totalPages; page += 1) {
    const next = await fetchPage(page);
    items.push(...next.items);
  }
  return items;
}
