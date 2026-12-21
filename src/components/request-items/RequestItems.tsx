import type { OrderSnapshot } from '../../entities/order';
import { formatNumber } from '../../shared/format';
import { ItemsCards } from './ItemsCards';
import { ItemsTable } from './ItemsTable';

type RequestItemsProps = Pick<
  OrderSnapshot,
  'items' | 'currency' | 'matchedCount' | 'totalCount'
>;

export function RequestItems({
  items,
  currency,
  matchedCount,
  totalCount,
}: RequestItemsProps) {
  return (
    <section className="request-items" aria-labelledby="items-heading">
      <div className="items-heading">
        <h2 id="items-heading">Позиции заявки</h2>
        <p>
          Подобрано{' '}
          <strong>
            {formatNumber(matchedCount)} из {formatNumber(totalCount)}
          </strong>
        </p>
      </div>
      <ItemsTable items={items} currency={currency} />
      <ItemsCards items={items} currency={currency} />
    </section>
  );
}
