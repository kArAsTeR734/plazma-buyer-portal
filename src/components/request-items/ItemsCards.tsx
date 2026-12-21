import type { OrderSnapshot } from '../../entities/order';
import { formatNumber } from '../../shared/format';
import { ItemPrice, PositionStatus, SupplierOffer } from './ItemFields';

export function ItemsCards({
  items,
  currency,
}: Pick<OrderSnapshot, 'items' | 'currency'>) {
  return (
    <ul className="items-cards" role="list">
      {items.map((item) => {
        const offer = item.status === 'matched' ? item : null;

        return (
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
              {offer ? (
                <div className="item-card__wide">
                  <dt>Предложенный товар</dt>
                  <dd>
                    <SupplierOffer offer={offer} />
                  </dd>
                </div>
              ) : null}
              <div>
                <dt>Количество</dt>
                <dd>
                  {formatNumber(item.quantity)}&nbsp;{item.unit}
                </dd>
              </div>
              <div>
                <dt>Цена за ед.</dt>
                <dd>
                  <ItemPrice
                    kopecks={offer?.unitPriceKopecks}
                    currency={currency}
                    missingLabel="Цена не указана"
                  />
                </dd>
              </div>
              <div>
                <dt>Сумма</dt>
                <dd className="line-total">
                  <ItemPrice
                    kopecks={offer?.lineTotalKopecks}
                    currency={currency}
                    missingLabel="Сумма не указана"
                  />
                </dd>
              </div>
              {offer?.shippingEta ? (
                <div>
                  <dt>Отгрузка</dt>
                  <dd>{offer.shippingEta}</dd>
                </div>
              ) : null}
            </dl>
          </li>
        );
      })}
    </ul>
  );
}
