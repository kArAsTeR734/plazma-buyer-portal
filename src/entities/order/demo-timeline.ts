import { orderFixture } from './data.ts';
import { issuedInvoice, notIssuedInvoice } from './invoice.ts';
import {
  draftTimes,
  lastItemStartsAtSecond,
  partialInvoiceAtSecond,
  selectionEndsAtSecond,
} from './matching.ts';
import { createSnapshot } from './snapshot.ts';
import type { OrderSnapshot } from './types.ts';

export const received = createSnapshot({
  stage: 'received',
  nextStep: 'Компания начнёт подбор',
  payment: notIssuedInvoice,
  filename: `order-${orderFixture.number}-received.pdf`,
  second: 0,
});

function matchingDraft(second: number) {
  return createSnapshot({
    stage: 'matching',
    nextStep: 'Компания подбирает товары для заявки',
    payment: notIssuedInvoice,
    filename: `order-${orderFixture.number}-matching-${second}s.pdf`,
    second,
  });
}

const partialInvoice = createSnapshot({
  stage: 'matching',
  nextStep: 'Девять позиций подобраны. Осталась одна позиция',
  payment: issuedInvoice('unpaid'),
  filename: orderFixture.invoice.filename,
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
  nextStep: 'Можно оплатить учебный счёт на 9 подобранных позиций',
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
