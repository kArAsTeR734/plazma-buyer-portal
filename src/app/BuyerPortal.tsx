import { useEffect, useState } from 'react';
import { PayerDetails } from '../components/PayerDetails';
import { PortalHeader } from '../components/PortalHeader';
import { ProcessingProgress } from '../components/ProcessingProgress';
import { RequestItems } from '../components/RequestItems';
import { RequestSummary } from '../components/RequestSummary';
import { getScenario, processingStages } from '../shared/order';

function readScenarioId() {
  const params = new URLSearchParams(window.location.search);
  return getScenario(params.get('scenario')).id;
}

export function BuyerPortal() {
  const [scenarioId, setScenarioId] = useState(readScenarioId);
  const scenario = getScenario(scenarioId);

  useEffect(() => {
    function restoreScenario() {
      setScenarioId(readScenarioId());
    }

    window.addEventListener('popstate', restoreScenario);
    return () => window.removeEventListener('popstate', restoreScenario);
  }, []);

  function changeScenario(value: string) {
    const nextId = getScenario(value).id;

    if (nextId === scenarioId) {
      return;
    }

    const url = new URL(window.location.href);
    url.searchParams.set('scenario', nextId);
    window.history.pushState(null, '', url);
    setScenarioId(nextId);
  }

  const stageLabel = processingStages.find(
    ({ id }) => id === scenario.stage,
  )?.label;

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
        <p className="visually-hidden" role="status">
          {stageLabel}. Подобрано {scenario.matchedCount} из{' '}
          {scenario.totalCount}. {scenario.payment.label}.
        </p>
        <div className="request-overview">
          <ProcessingProgress
            stage={scenario.stage}
            nextStep={scenario.nextStep}
          />
          <RequestSummary scenario={scenario} />
        </div>
        <RequestItems
          items={scenario.items}
          matchedCount={scenario.matchedCount}
          totalCount={scenario.totalCount}
          currency={scenario.currency}
        />
        <PayerDetails payer={scenario.payer} />
      </main>
    </>
  );
}
