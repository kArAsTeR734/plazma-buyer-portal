export type ProcessingStage =
  'received' | 'matching' | 'complete' | 'payment' | 'payment-complete';

type UnmatchedItemStatus = 'pending' | 'matching' | 'unavailable';

export type ItemStatus = UnmatchedItemStatus | 'matched';

type RequestedItem = {
  id: number;
  clientName: string;
  quantity: number;
  unit: string;
};

export type MatchedOrderItem = RequestedItem & {
  status: 'matched';
  supplierName: string;
  supplierSku: string | null;
  unitPriceKopecks: number;
  lineTotalKopecks: number;
  shippingEta: string | null;
};

export type OrderItem =
  MatchedOrderItem | (RequestedItem & { status: UnmatchedItemStatus });

export type OrderPayer = {
  name: string;
  inn: string;
  kpp: string;
  address: string;
  email: string;
  isFictional: boolean;
  note: string;
};

export type InvoicePaymentStatus = 'unpaid' | 'processing' | 'paid';

export type Payment =
  | { status: 'not-issued'; heading: string; label: string }
  | {
      status: InvoicePaymentStatus;
      heading: string;
      label: string;
      note: string;
    };

type OrderDocument = {
  filename: string;
  url: string;
  original: boolean;
};

export type OrderSnapshot = {
  stage: ProcessingStage;
  nextStep: string;
  number: string;
  currency: string;
  payer: OrderPayer;
  items: readonly OrderItem[];
  matchedCount: number;
  totalCount: number;
  totalKopecks: number;
  totalLabel: string;
  totalNote: string | null;
  payment: Payment;
  document: OrderDocument;
};
