import type { OrderSnapshot } from '../../entities/order';
import { formatMoney } from '../../shared/format';

export function RequestSummary({ snapshot }: { snapshot: OrderSnapshot }) {
  const {
    currency,
    document,
    matchedCount,
    payment,
    totalKopecks,
    totalLabel,
    totalNote,
  } = snapshot;
  const invoiceNote = payment.status === 'not-issued' ? null : payment.note;

  return (
    <section className="summary-panel" aria-labelledby="summary-heading">
      <h2 id="summary-heading">{totalLabel}</h2>
      {matchedCount > 0 && (
        <p className="summary-amount">{formatMoney(totalKopecks, currency)}</p>
      )}
      {totalNote && (
        <p className={matchedCount > 0 ? 'summary-note' : 'summary-empty'}>
          {totalNote}
        </p>
      )}
      <div className="summary-document">
        <div className="summary-payment">
          <span>{payment.heading}</span>
          <span className="status-pill" data-status={payment.status}>
            {payment.label}
          </span>
        </div>
        <a
          className="download-link"
          href={document.url}
          download={document.filename}
          aria-describedby={invoiceNote ? 'invoice-note' : undefined}
        >
          <span className="download-icon" aria-hidden="true">
            ↓
          </span>
          Скачать заявку PDF
        </a>
        {invoiceNote && (
          <p className="summary-note" id="invoice-note">
            {invoiceNote}
          </p>
        )}
      </div>
    </section>
  );
}
