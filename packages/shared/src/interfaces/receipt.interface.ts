import type { ReceiptStatus } from '../enums/receipt-status.enum.js';

export interface Receipt {
  seq: number;
  recipient: string;
  status: ReceiptStatus;
}
