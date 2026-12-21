import { formatMoney, formatNumber } from '../shared/format';
import {
  itemStatusLabels,
  type ItemStatus,
  type OrderItem,
} from '../shared/order';

type ItemsProps = {
  items: readonly OrderItem[];
  currency: string;
};

function PositionStatus({ status }: { status: ItemStatus }) {
  return (
    <span className="status-pill" data-status={status}>
      {itemStatusLabels[status]}
    </span>
  );
}

function MissingValue({ label }: { label: string }) {
  return (
    <>
      <span className="missing-value" aria-hidden="true">
        —
      </span>
      <span className="visually-hidden">{label}</span>
    </>
  );
}

function ProductOffer({ item }: { item: OrderItem }) {
  if (item.status !== 'matched') {
    return <MissingValue label="Предложения пока нет" />;
  }

  return (
    <>
      <span>{item.supplierName}</span>
      {item.supplierSku && (
        <span className="supplier-sku">
          Артикул <span translate="no">{item.supplierSku}</span>
        </span>
      )}
    </>
  );
}

function ItemsTable({ items, currency }: ItemsProps) {
  return (
    <div className="items-table">
      <table>
        <caption className="visually-hidden">
          Исходные позиции и предложенные товары
        </caption>
        <colgroup>
          <col className="column-index" />
          <col className="column-requested" />
          <col className="column-offer" />
          <col className="column-quantity" />
          <col className="column-price" />
          <col className="column-status" />
          <col className="column-total" />
          <col className="column-eta" />
        </colgroup>
        <thead>
          <tr>
            <th scope="col">№</th>
            <th scope="col">Исходная позиция</th>
            <th scope="col">Предложенный товар</th>
            <th className="numeric-cell" scope="col">
              Кол-во
            </th>
            <th className="numeric-cell" scope="col">
              Цена за ед.
            </th>
            <th scope="col">Статус</th>
            <th className="numeric-cell" scope="col">
              Сумма
            </th>
            <th scope="col">Отгрузка</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const offer = item.status === 'matched' ? item : null;

            return (
              <tr key={item.id}>
                <td>
                  <span className="position-number">
                    {formatNumber(item.id)}
                  </span>
                </td>
                <th scope="row">{item.clientName}</th>
                <td>
                  <ProductOffer item={item} />
                </td>
                <td className="numeric-cell">
                  {formatNumber(item.quantity)}&nbsp;{item.unit}
                </td>
                <td className="numeric-cell">
                  {offer ? (
                    formatMoney(offer.unitPriceKopecks, currency)
                  ) : (
                    <MissingValue label="Цена не указана" />
                  )}
                </td>
                <td>
                  <PositionStatus status={item.status} />
                </td>
                <td className="numeric-cell line-total">
                  {offer ? (
                    formatMoney(offer.lineTotalKopecks, currency)
                  ) : (
                    <MissingValue label="Сумма не указана" />
                  )}
                </td>
                <td className="shipping-eta">
                  {offer?.shippingEta ?? (
                    <MissingValue label="Срок отгрузки не указан" />
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function ItemsCards({ items, currency }: ItemsProps) {
  return (
    <ul className="items-cards" role="list">
      {items.map((item) => (
        <li className="item-card" key={item.id}>
          <div className="item-card__top">
            <span className="position-number">
              <span className="visually-hidden">Позиция </span>
              {formatNumber(item.id)}
            </span>
            <PositionStatus status={item.status} />
          </div>
          <div>
            <p className="item-card__label">Исходная позиция</p>
            <h3>{item.clientName}</h3>
          </div>
          <dl className="item-card__details">
            {item.status === 'matched' && (
              <div className="item-card__wide">
                <dt>Предложенный товар</dt>
                <dd>
                  <ProductOffer item={item} />
                </dd>
              </div>
            )}
            <div>
              <dt>Количество</dt>
              <dd>
                {formatNumber(item.quantity)}&nbsp;{item.unit}
              </dd>
            </div>
            <div>
              <dt>Цена за ед.</dt>
              <dd>
                {item.status === 'matched' ? (
                  formatMoney(item.unitPriceKopecks, currency)
                ) : (
                  <MissingValue label="Цена не указана" />
                )}
              </dd>
            </div>
            <div>
              <dt>Сумма</dt>
              <dd className="line-total">
                {item.status === 'matched' ? (
                  formatMoney(item.lineTotalKopecks, currency)
                ) : (
                  <MissingValue label="Сумма не указана" />
                )}
              </dd>
            </div>
            {item.status === 'matched' && item.shippingEta && (
              <div>
                <dt>Отгрузка</dt>
                <dd>{item.shippingEta}</dd>
              </div>
            )}
          </dl>
        </li>
      ))}
    </ul>
  );
}

export function RequestItems({
  items,
  currency,
  matchedCount,
  totalCount,
}: ItemsProps & { matchedCount: number; totalCount: number }) {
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
