import { orderFixture } from './data.ts';
import { getItemsAt } from './matching.ts';
import type { OrderSnapshot } from './types.ts';

type SnapshotDefinition = Pick<
  OrderSnapshot,
  'stage' | 'nextStep' | 'payment'
> & {
  filename: string;
  second: number;
  originalDocument?: boolean;
};

export function createSnapshot({
  filename,
  second,
  originalDocument = false,
  ...definition
}: SnapshotDefinition): OrderSnapshot {
  const items = getItemsAt(second);
  const matchedItems = items.filter((item) => item.status === 'matched');
  const isSelectionComplete = items.every(
    ({ status }) => status === 'matched' || status === 'unavailable',
  );
  const preliminaryNote =
    matchedItems.length === 0
      ? 'Цены ещё уточняются'
      : 'Сумма может измениться после подбора оставшихся позиций.';

  return {
    ...definition,
    number: orderFixture.number,
    currency: orderFixture.currency,
    payer: orderFixture.payer,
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
    document: {
      filename,
      url: `/materials/${filename}`,
      original: originalDocument,
    },
  };
}
