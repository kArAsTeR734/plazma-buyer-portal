import { PayerDetails } from '../components/PayerDetails';
import { PortalHeader } from '../components/PortalHeader';
import { RequestDetails } from '../components/RequestDetails';
import { received } from '../shared/order';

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
