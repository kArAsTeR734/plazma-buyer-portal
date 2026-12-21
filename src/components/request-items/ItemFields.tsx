import {
  itemStatusLabels,
  type ItemStatus,
  type MatchedOrderItem,
} from '../../entities/order';
import { formatMoney } from '../../shared/format';

export function PositionStatus({ status }: { status: ItemStatus }) {
  return (
    <span className="status-pill" data-status={status}>
      {itemStatusLabels[status]}
    </span>
  );
}

export function MissingValue({ label }: { label: string }) {
  return (
    <>
      <span className="missing-value" aria-hidden="true">
        —
      </span>
      <span className="visually-hidden">{label}</span>
    </>
  );
}

type ItemPriceProps = {
  kopecks: number | undefined;
  currency: string;
  missingLabel: string;
};

export function ItemPrice({ kopecks, currency, missingLabel }: ItemPriceProps) {
  return kopecks === undefined ? (
    <MissingValue label={missingLabel} />
  ) : (
    formatMoney(kopecks, currency)
  );
}

export function SupplierOffer({ offer }: { offer: MatchedOrderItem }) {
  return (
    <>
      <span>{offer.supplierName}</span>
      {offer.supplierSku ? (
        <span className="supplier-sku">
          Артикул <span translate="no">{offer.supplierSku}</span>
        </span>
      ) : null}
    </>
  );
}
