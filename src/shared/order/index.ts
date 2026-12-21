import order from '../../../task-data/order.json' with { type: 'json' };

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
  payer: typeof order.payer;
  items: readonly OrderItem[];
  matchedCount: number;
  totalCount: number;
  totalKopecks: number;
  totalLabel: string;
  totalNote: string | null;
  payment: Payment;
  document: OrderDocument;
};

type SnapshotDefinition = Pick<
  OrderSnapshot,
  'stage' | 'nextStep' | 'payment'
> & {
  filename: string;
  second: number;
  originalDocument?: boolean;
};

export const selectionStartsAtSecond = 4;
export const selectionEndsAtSecond = 21;
const lastItemStartsAtSecond = 17;
const secondsPerItem = 2;

const initialOfferSchedule = order.items.slice(0, -1).map((_, index) => {
  const startsAt = selectionStartsAtSecond + index;
  return { startsAt, readyAt: startsAt + secondsPerItem };
});

const partialInvoiceAtSecond =
  selectionStartsAtSecond + initialOfferSchedule.length - 1 + secondsPerItem;

const matchingSchedule = [
  ...initialOfferSchedule,
  { startsAt: lastItemStartsAtSecond, readyAt: selectionEndsAtSecond },
];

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
    note: order.invoice.note,
  };
}

// The supplied fixture ends at nine prices. This offer is only for the final demo stages.
const lastDemoOffer = {
  supplierName: 'Тройник ПВХ переходной DN160×110, 45°',
  supplierSku: 'DEMO-010',
  unitPriceKopecks: 145000,
  shippingEta: '5-7 рабочих дней после оплаты',
};

function createSnapshot({
  filename,
  second,
  originalDocument = false,
  ...definition
}: SnapshotDefinition): OrderSnapshot {
  const items = order.items.map((source, index): OrderItem => {
    const { id, clientName, quantity, unit } = source;
    const requested = { id, clientName, quantity, unit };
    const { startsAt, readyAt } = matchingSchedule[index];

    if (second < readyAt) {
      return {
        ...requested,
        status: second < startsAt ? 'pending' : 'matching',
      };
    }

    const offer =
      source.id === 10 && source.status === 'pending'
        ? {
            ...lastDemoOffer,
            lineTotalKopecks: quantity * lastDemoOffer.unitPriceKopecks,
          }
        : source;
    const {
      supplierName,
      supplierSku,
      unitPriceKopecks,
      lineTotalKopecks,
      shippingEta,
    } = offer;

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
  const document: OrderDocument = {
    filename,
    url: `/materials/${filename}`,
    original: originalDocument,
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

export const received = createSnapshot({
  stage: 'received',
  nextStep: 'Компания начнёт подбор',
  payment: notIssuedInvoice,
  filename: `order-${order.number}-received.pdf`,
  second: 0,
});

function matchingDraft(second: number) {
  return createSnapshot({
    stage: 'matching',
    nextStep: 'Компания подбирает товары для заявки',
    payment: notIssuedInvoice,
    filename: `order-${order.number}-matching-${second}s.pdf`,
    second,
  });
}

const partialInvoice = createSnapshot({
  stage: 'matching',
  nextStep: 'Девять позиций подобраны. Осталась одна позиция',
  payment: issuedInvoice('unpaid'),
  filename: order.invoice.filename,
  originalDocument: true,
  second: partialInvoiceAtSecond,
});

const matchingLastItem = createSnapshot({
  stage: 'matching',
  nextStep: 'Компания подбирает товар для последней позиции',
  payment: issuedInvoice('unpaid'),
  filename: 'invoice-demo-partial.pdf',
  second: lastItemStartsAtSecond,
});

const paymentReady = createSnapshot({
  stage: 'complete',
  nextStep: 'Счёт готов. Можно запустить учебную оплату',
  payment: issuedInvoice('unpaid'),
  filename: 'invoice-demo-unpaid.pdf',
  second: selectionEndsAtSecond,
});

export const paymentProcessing = createSnapshot({
  stage: 'payment',
  nextStep: 'Компания проверяет платёж. Это займёт несколько секунд',
  payment: issuedInvoice('processing'),
  filename: 'invoice-demo-processing.pdf',
  second: selectionEndsAtSecond,
});

export const paid = createSnapshot({
  stage: 'payment-complete',
  nextStep: 'Платёж подтверждён. Можно скачать заявку с обновлённым счётом',
  payment: issuedInvoice('paid'),
  filename: 'invoice-demo-paid.pdf',
  second: selectionEndsAtSecond,
});

const draftTimes = Array.from(
  new Set(
    initialOfferSchedule.flatMap(({ startsAt, readyAt }) => [
      startsAt,
      readyAt,
    ]),
  ),
)
  .filter((second) => second < partialInvoiceAtSecond)
  .sort((left, right) => left - right);

const selectionTimeline = [
  { second: 0, snapshot: received },
  ...draftTimes.map((second) => ({ second, snapshot: matchingDraft(second) })),
  { second: partialInvoiceAtSecond, snapshot: partialInvoice },
  { second: lastItemStartsAtSecond, snapshot: matchingLastItem },
  { second: selectionEndsAtSecond, snapshot: paymentReady },
];

export const documentSnapshots: readonly OrderSnapshot[] = [
  ...selectionTimeline.map(({ snapshot }) => snapshot),
  paymentProcessing,
  paid,
];

export function getSelectionSnapshot(elapsedSeconds: number): OrderSnapshot {
  let current = received;
  for (const { second, snapshot } of selectionTimeline) {
    if (second > elapsedSeconds) break;
    current = snapshot;
  }
  return current;
}
