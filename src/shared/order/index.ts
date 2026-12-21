import order from '../../../task-data/order.json' with { type: 'json' };

export type ScenarioId =
  'received' | 'matching' | 'invoice-ready' | 'payment-processing' | 'paid';

export type ProcessingStage = 'received' | 'matching' | 'complete';

export const processingStages: readonly {
  id: ProcessingStage;
  label: string;
}[] = [
  { id: 'received', label: 'Заявка получена' },
  { id: 'matching', label: 'Подбираем товары' },
  { id: 'complete', label: 'Подбор завершён' },
];

type UnmatchedItemStatus = 'pending' | 'matching' | 'unavailable';

export type ItemStatus = UnmatchedItemStatus | 'matched';

export const itemStatusLabels: Readonly<Record<ItemStatus, string>> = {
  pending: 'Ожидает подбора',
  matching: 'В подборе',
  matched: 'Подобрана',
  unavailable: 'Нет в наличии',
};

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

type InvoicePaymentStatus = 'unpaid' | 'processing' | 'paid';

const invoicePaymentLabels: Readonly<Record<InvoicePaymentStatus, string>> = {
  unpaid: 'Не оплачено',
  processing: 'Платёж обрабатывается',
  paid: 'Оплачено',
};

export type Payment =
  | { status: 'not-issued'; heading: string; label: string }
  | {
      status: InvoicePaymentStatus;
      heading: string;
      label: string;
      invoiceNumber: string;
      note: string;
    };

export type ScenarioDocument = {
  kind: 'request' | 'invoice';
  label: string;
  filename: string;
  url: string;
};

export type Scenario = {
  id: ScenarioId;
  label: string;
  stage: ProcessingStage;
  nextStep: string;
  number: string;
  currency: string;
  payer: typeof order.payer;
  items: readonly OrderItem[];
  matchedCount: number;
  totalCount: number;
  totalKopecks: number;
  totalLabel: string;
  totalNote: string | null;
  payment: Payment;
  document: ScenarioDocument;
};

type ScenarioDefinition = Pick<
  Scenario,
  'id' | 'label' | 'stage' | 'nextStep' | 'payment'
> & {
  filename: string;
  offerThroughId: number;
  outstandingStatuses?: Readonly<Partial<Record<number, UnmatchedItemStatus>>>;
};

const notIssuedInvoice: Payment = {
  status: 'not-issued',
  heading: 'Счёт',
  label: 'Счёт ещё не выставлен',
};

function issuedInvoice(status: InvoicePaymentStatus): Payment {
  return {
    status,
    heading: 'Статус оплаты',
    label: invoicePaymentLabels[status],
    invoiceNumber: order.invoice.number,
    note: order.invoice.note,
  };
}

function createScenario({
  filename,
  offerThroughId,
  outstandingStatuses,
  ...definition
}: ScenarioDefinition): Scenario {
  const items = order.items.map((source): OrderItem => {
    const { id, clientName, quantity, unit } = source;
    const requested = { id, clientName, quantity, unit };

    if (source.status !== 'matched' || id > offerThroughId) {
      return { ...requested, status: outstandingStatuses?.[id] ?? 'pending' };
    }

    const {
      supplierName,
      supplierSku,
      unitPriceKopecks,
      lineTotalKopecks,
      shippingEta,
    } = source;

    if (
      supplierName === null ||
      unitPriceKopecks === null ||
      lineTotalKopecks === null
    ) {
      throw new Error(`Incomplete offer for request item ${id}`);
    }

    return {
      ...requested,
      status: 'matched',
      supplierName,
      supplierSku,
      unitPriceKopecks,
      lineTotalKopecks,
      shippingEta,
    };
  });

  const matchedItems = items.filter((item) => item.status === 'matched');
  const isComplete = definition.stage === 'complete';
  const { payment } = definition;
  const document: ScenarioDocument = {
    kind: payment.status === 'not-issued' ? 'request' : 'invoice',
    label:
      payment.status === 'not-issued'
        ? 'PDF заявки'
        : `Учебный счёт ${payment.invoiceNumber}`,
    filename,
    url: `/materials/${filename}`,
  };
  const preliminaryNote =
    matchedItems.length === 0
      ? 'Цены ещё уточняются'
      : 'Сумма может измениться после подбора оставшихся позиций.';

  return {
    ...definition,
    number: order.number,
    currency: order.currency,
    payer: order.payer,
    items,
    matchedCount: matchedItems.length,
    totalCount: items.length,
    totalKopecks: matchedItems.reduce(
      (total, item) => total + item.lineTotalKopecks,
      0,
    ),
    totalLabel: isComplete
      ? 'Итог по подобранным позициям'
      : 'Предварительный итог',
    totalNote: isComplete ? null : preliminaryNote,
    document,
  };
}

const received = createScenario({
  id: 'received',
  label: 'Заявка получена',
  stage: 'received',
  nextStep: 'Компания начнёт подбор',
  payment: notIssuedInvoice,
  filename: `order-${order.number}-received.pdf`,
  offerThroughId: 0,
});

const matching = createScenario({
  id: 'matching',
  label: 'Подбираем товары',
  stage: 'matching',
  nextStep: 'Компания продолжит подбор',
  payment: notIssuedInvoice,
  filename: `order-${order.number}-matching.pdf`,
  offerThroughId: 4,
  outstandingStatuses: { 5: 'matching' },
});

const invoiceReady = createScenario({
  id: 'invoice-ready',
  label: 'Счёт готов',
  stage: 'matching',
  nextStep: 'Можно скачать счёт. Компания продолжит подбор одной позиции',
  payment: issuedInvoice('unpaid'),
  filename: order.invoice.filename,
  offerThroughId: 9,
});

const paymentProcessing = createScenario({
  id: 'payment-processing',
  label: 'Платёж обрабатывается',
  stage: 'complete',
  nextStep: 'Компания проверяет платёж',
  payment: issuedInvoice('processing'),
  filename: 'invoice-demo-processing.pdf',
  offerThroughId: 9,
  outstandingStatuses: { 10: 'unavailable' },
});

const paid = createScenario({
  id: 'paid',
  label: 'Оплачено',
  stage: 'complete',
  nextStep: 'Компания готовит подобранные товары к отгрузке',
  payment: issuedInvoice('paid'),
  filename: 'invoice-demo-paid.pdf',
  offerThroughId: 9,
  outstandingStatuses: { 10: 'unavailable' },
});

export const scenarios: readonly Scenario[] = [
  received,
  matching,
  invoiceReady,
  paymentProcessing,
  paid,
];
export const defaultScenarioId: ScenarioId = invoiceReady.id;

export function getScenario(id: string | null): Scenario {
  return scenarios.find((scenario) => scenario.id === id) ?? invoiceReady;
}
