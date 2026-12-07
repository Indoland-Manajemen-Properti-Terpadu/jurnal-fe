export interface PaymentRequestFundingOptionsDto {
  precision: number;
  accounts: {
    account: { id: string; name?: string | null; accountNumber?: string | null };
    balance: number;
    needed: number;
    shortage: number;
    sufficient: boolean;
  }[];
}
