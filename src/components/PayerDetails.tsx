import type { OrderSnapshot } from '../shared/order';

export function PayerDetails({ payer }: { payer: OrderSnapshot['payer'] }) {
  return (
    <details className="payer-details">
      <summary>Реквизиты плательщика</summary>
      <div className="payer-details__body">
        <dl className="payer-details__fields">
          <div>
            <dt>Наименование</dt>
            <dd>{payer.name}</dd>
          </div>
          <div>
            <dt>ИНН</dt>
            <dd translate="no">{payer.inn}</dd>
          </div>
          <div>
            <dt>КПП</dt>
            <dd translate="no">{payer.kpp}</dd>
          </div>
          <div>
            <dt>Адрес</dt>
            <dd>{payer.address}</dd>
          </div>
          <div>
            <dt>Электронная почта</dt>
            <dd translate="no">{payer.email}</dd>
          </div>
        </dl>
        <p>{payer.note}</p>
      </div>
    </details>
  );
}
