import { PayerDetails } from '../components/payer-details/PayerDetails';
import { PortalHeader } from '../components/portal-header/PortalHeader';
import { RequestDetails } from '../components/request-details/RequestDetails';
import { received } from '../entities/order';

export function BuyerPortal() {
  return (
    <>
      <a className="skip-link" href="#request">
        К содержанию заявки
      </a>
      <PortalHeader />
      <main className="page-shell request-page" id="request" tabIndex={-1}>
        <h1>
          Заявка <span translate="no">№ {received.number}</span>
        </h1>
        <RequestDetails />
        <PayerDetails payer={received.payer} />
      </main>
    </>
  );
}
