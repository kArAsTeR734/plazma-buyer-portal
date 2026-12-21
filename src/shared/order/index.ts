import order from '../../../task-data/order.json' with { type: 'json' };

export type ScenarioId =
  | 'received'
  | 'matching'
  | 'invoice-ready'
  | 'payment-ready'
  | 'payment-processing'
  | 'paid';

export type ProcessingStage =
  'received' | 'matching' | 'complete' | 'payment' | 'payment-complete';

export const processingStages: readonly {
  id: ProcessingStage;
  label: string;
}[] = [
  { id: 'received', label: 'Заявка получена' },
  { id: 'matching', label: 'Подбираем товары' },
  { id: 'complete', label: 'Подбор завершён' },
  { id: 'payment', label: 'Оплата' },
  { id: 'payment-complete', label: 'Оплата завершена' },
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
  const isSelectionComplete = items.every(
    ({ status }) => status === 'matched' || status === 'unavailable',
  );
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
    totalLabel: isSelectionComplete
      ? 'Итог по подобранным позициям'
      : 'Предварительный итог',
    totalNote: isSelectionComplete ? null : preliminaryNote,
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

const completedSelection = {
  offerThroughId: 9,
  outstandingStatuses: { 10: 'unavailable' },
} satisfies Pick<ScenarioDefinition, 'offerThroughId' | 'outstandingStatuses'>;

const paymentReady = createScenario({
  ...completedSelection,
  id: 'payment-ready',
  label: 'Готово к оплате',
  stage: 'complete',
  nextStep: 'Счёт готов. Можно запустить учебную оплату',
  payment: issuedInvoice('unpaid'),
  filename: 'invoice-demo-unpaid.pdf',
});

export const paymentProcessing = createScenario({
  ...completedSelection,
  id: 'payment-processing',
  label: 'Платёж обрабатывается',
  stage: 'payment',
  nextStep: 'Компания проверяет платёж. Это займёт несколько секунд',
  payment: issuedInvoice('processing'),
  filename: 'invoice-demo-processing.pdf',
});

export const paid = createScenario({
  ...completedSelection,
  id: 'paid',
  label: 'Оплачено',
  stage: 'payment-complete',
  nextStep: 'Компания готовит подобранные товары к отгрузке',
  payment: issuedInvoice('paid'),
  filename: 'invoice-demo-paid.pdf',
});

export const demoScenarios: readonly Scenario[] = [
  received,
  matching,
  invoiceReady,
  paymentReady,
];

export const documentScenarios: readonly Scenario[] = [
  ...demoScenarios,
  paymentProcessing,
  paid,
];

export function getDemoScenario(id: string | null): Scenario {
  if (id === paymentProcessing.id || id === paid.id) {
    return paymentReady;
  }

  return demoScenarios.find((scenario) => scenario.id === id) ?? invoiceReady;
}
