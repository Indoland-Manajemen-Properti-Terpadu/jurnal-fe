export type TransactionAnalysisKind = 'sales' | 'purchases';
export type TransactionAnalysisGroup = 'party' | 'product';
export type TransactionAnalysisMetric = 'netAmount' | 'quantity' | 'documentCount';
export type TransactionAnalysisSelection = { groupBy: TransactionAnalysisGroup; name: string };

export interface TransactionAnalysisDemoLine {
  date: string;
  documentNumber: string;
  partyName: string;
  productName: string;
  grossAmount: number;
  discountAmount: number;
  returnAmount: number;
  quantity: number;
}

export interface TransactionAnalysisRankingRow {
  id: string;
  name: string;
  grossAmount: number;
  discountAmount: number;
  returnAmount: number;
  netAmount: number;
  quantity: number;
  documentCount: number;
}

export interface TransactionAnalysisSummary {
  grossAmount: number;
  netAmount: number;
  discountAmount: number;
  returnAmount: number;
  quantity: number;
  documentCount: number;
  entityCount: number;
}

export interface TransactionAnalysisReport {
  rows: TransactionAnalysisRankingRow[];
  summary: TransactionAnalysisSummary;
}

export interface TransactionAnalysisTrendRow {
  month: string;
  netAmount: number;
  discountAmount: number;
  returnAmount: number;
  documentCount: number;
}

export function buildTransactionAnalysisMonthlyTrend(
  lines: TransactionAnalysisDemoLine[]
): TransactionAnalysisTrendRow[] {
  const groups = new Map<string, TransactionAnalysisDemoLine[]>();
  for (const line of lines) {
    const month = line.date.slice(0, 7);
    const monthLines = groups.get(month) ?? [];
    monthLines.push(line);
    groups.set(month, monthLines);
  }

  return [...groups.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([month, monthLines]) => ({
      month,
      netAmount: monthLines.reduce(
        (total, line) => total + line.grossAmount - line.discountAmount - line.returnAmount,
        0
      ),
      discountAmount: monthLines.reduce((total, line) => total + line.discountAmount, 0),
      returnAmount: monthLines.reduce((total, line) => total + line.returnAmount, 0),
      documentCount: new Set(monthLines.map((line) => line.documentNumber)).size,
    }));
}

export function buildTransactionAnalysisReport(
  lines: TransactionAnalysisDemoLine[],
  groupBy: TransactionAnalysisGroup,
  metric: TransactionAnalysisMetric,
  search: string
): TransactionAnalysisReport {
  const normalizedSearch = search.trim().toLocaleLowerCase();
  const relevantLines = normalizedSearch
    ? lines.filter((line) => {
        const name = groupBy === 'party' ? line.partyName : line.productName;
        return name.toLocaleLowerCase().includes(normalizedSearch);
      })
    : lines;
  const grouped = new Map<
    string,
    Omit<TransactionAnalysisRankingRow, 'documentCount'> & { documents: Set<string> }
  >();

  for (const line of relevantLines) {
    const name = groupBy === 'party' ? line.partyName : line.productName;
    const netAmount = line.grossAmount - line.discountAmount - line.returnAmount;
    const current = grouped.get(name) ?? {
      id: name,
      name,
      grossAmount: 0,
      discountAmount: 0,
      returnAmount: 0,
      netAmount: 0,
      quantity: 0,
      documents: new Set<string>(),
    };
    current.grossAmount += line.grossAmount;
    current.discountAmount += line.discountAmount;
    current.returnAmount += line.returnAmount;
    current.netAmount += netAmount;
    current.quantity += line.quantity;
    current.documents.add(line.documentNumber);
    grouped.set(name, current);
  }

  const rows = [...grouped.values()]
    .map(({ documents, ...row }) => ({ ...row, documentCount: documents.size }))
    .sort((left, right) => {
      const valueDifference = right[metric] - left[metric];
      return valueDifference || right.netAmount - left.netAmount || left.name.localeCompare(right.name);
    });
  const summary = relevantLines.reduce<TransactionAnalysisSummary>(
    (total, line) => {
      total.grossAmount += line.grossAmount;
      total.netAmount += line.grossAmount - line.discountAmount - line.returnAmount;
      total.discountAmount += line.discountAmount;
      total.returnAmount += line.returnAmount;
      total.quantity += line.quantity;
      return total;
    },
    {
      grossAmount: 0,
      netAmount: 0,
      discountAmount: 0,
      returnAmount: 0,
      quantity: 0,
      documentCount: new Set(relevantLines.map((line) => line.documentNumber)).size,
      entityCount: grouped.size,
    }
  );

  return { rows, summary };
}
