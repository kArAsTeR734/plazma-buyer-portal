import { useEffect, useState } from 'react';
import { PayerDetails } from '../components/PayerDetails';
import { PortalHeader } from '../components/PortalHeader';
import { RequestDetails } from '../components/RequestDetails';
import { getDemoScenario } from '../shared/order';

function readScenarioId() {
  const params = new URLSearchParams(window.location.search);
  return getDemoScenario(params.get('scenario')).id;
}

export function BuyerPortal() {
  const [scenarioId, setScenarioId] = useState(readScenarioId);
  const scenario = getDemoScenario(scenarioId);

  useEffect(() => {
    function restoreScenario() {
      setScenarioId(readScenarioId());
    }

    window.addEventListener('popstate', restoreScenario);
    return () => window.removeEventListener('popstate', restoreScenario);
  }, []);

  function changeScenario(value: string) {
    const nextId = getDemoScenario(value).id;

    if (nextId === scenarioId) {
      return;
    }

    const url = new URL(window.location.href);
    url.searchParams.set('scenario', nextId);
    window.history.pushState(null, '', url);
    setScenarioId(nextId);
  }

  return (
    <>
      <a className="skip-link" href="#request">
        К содержанию заявки
      </a>
      <PortalHeader scenarioId={scenarioId} onScenarioChange={changeScenario} />
      <main className="page-shell request-page" id="request" tabIndex={-1}>
        <h1>
          Заявка <span translate="no">№ {scenario.number}</span>
        </h1>
        <RequestDetails key={scenario.id} initialScenario={scenario} />
        <PayerDetails payer={scenario.payer} />
      </main>
    </>
  );
}
