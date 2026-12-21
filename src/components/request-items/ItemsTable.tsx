import type { OrderSnapshot } from '../../entities/order';
import { formatNumber } from '../../shared/format';
import {
  ItemPrice,
  MissingValue,
  PositionStatus,
  SupplierOffer,
} from './ItemFields';

export function ItemsTable({
  items,
  currency,
}: Pick<OrderSnapshot, 'items' | 'currency'>) {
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
                  {offer ? (
                    <SupplierOffer offer={offer} />
                  ) : (
                    <MissingValue label="Предложения пока нет" />
                  )}
                </td>
                <td className="numeric-cell">
                  {formatNumber(item.quantity)}&nbsp;{item.unit}
                </td>
                <td className="numeric-cell">
                  <ItemPrice
                    kopecks={offer?.unitPriceKopecks}
                    currency={currency}
                    missingLabel="Цена не указана"
                  />
                </td>
                <td>
                  <PositionStatus status={item.status} />
                </td>
                <td className="numeric-cell line-total">
                  <ItemPrice
                    kopecks={offer?.lineTotalKopecks}
                    currency={currency}
                    missingLabel="Сумма не указана"
                  />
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
