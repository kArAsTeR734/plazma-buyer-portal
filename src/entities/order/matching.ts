import { orderFixture } from './data.ts';
import type { OrderItem } from './types.ts';

export const selectionStartsAtSecond = 4;
export const selectionEndsAtSecond = 21;
export const lastItemStartsAtSecond = 17;
const secondsPerItem = 2;

const initialOfferSchedule = orderFixture.items.slice(0, -1).map((_, index) => {
  const startsAt = selectionStartsAtSecond + index;
  return { startsAt, readyAt: startsAt + secondsPerItem };
});

export const partialInvoiceAtSecond =
  selectionStartsAtSecond + initialOfferSchedule.length - 1 + secondsPerItem;

const matchingSchedule = [
  ...initialOfferSchedule,
  { startsAt: lastItemStartsAtSecond, readyAt: selectionEndsAtSecond },
];

export const draftTimes = Array.from(
  new Set(
    initialOfferSchedule.flatMap(({ startsAt, readyAt }) => [
      startsAt,
      readyAt,
    ]),
  ),
)
  .filter((second) => second < partialInvoiceAtSecond)
  .sort((left, right) => left - right);

export function getItemsAt(second: number): readonly OrderItem[] {
  return orderFixture.items.map((source, index) => {
    const { id, clientName, quantity, unit } = source;
    const requested = { id, clientName, quantity, unit };
    const { startsAt, readyAt } = matchingSchedule[index];

    if (second < readyAt) {
      return {
        ...requested,
        status: second < startsAt ? 'pending' : 'matching',
      };
    }

    if (source.status === 'pending') {
      return {
        ...requested,
        status: 'unavailable',
        reason: 'Не нашли товар в наличии у поставщиков',
      };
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
}
