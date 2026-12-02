export type SessionRecord = {
  date: string;
  description: string;
  amountPence: number;
  reference: string;
  sourceFile: string;
};

export type BankTransaction = {
  date: string;
  description: string;
  amountPence: number;
  sourceFile: string;
};

export type ReconcileResult = {
  unpaidSessions: SessionRecord[];
  unmatchedPayments: BankTransaction[];
  matchedCount: number;
};