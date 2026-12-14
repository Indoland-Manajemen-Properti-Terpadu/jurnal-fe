export type SaleTaxBreakdown = {
  tax: string;
  name: string;
  rate: number;
  effect: 'add' | 'deduct';
  amount: number;
};
