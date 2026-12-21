import type { Scenario } from '../shared/order';
import { formatMoney } from '../shared/format';

export function RequestSummary({ scenario }: { scenario: Scenario }) {
  const {
    currency,
    document,
    matchedCount,
    payment,
    payer,
    totalKopecks,
    totalLabel,
    totalNote,
  } = scenario;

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
          aria-describedby="document-name"
        >
          <span className="download-icon" aria-hidden="true">
            ↓
          </span>
          Скачать заявку PDF
        </a>
        <p className="summary-document__name" id="document-name" translate="no">
          {document.label}
        </p>
        <p className="summary-note">
          {payment.status === 'not-issued' ? payer.note : payment.note}
        </p>
      </div>
    </section>
  );
}
