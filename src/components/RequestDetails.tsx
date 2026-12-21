import { useEffect, useState } from 'react';
import {
  paid,
  paymentProcessing,
  processingStages,
  type Scenario,
} from '../shared/order';
import { ProcessingProgress } from './ProcessingProgress';
import { RequestItems } from './RequestItems';
import { RequestSummary } from './RequestSummary';

const demoPaymentDurationMs = 2500;

const paymentButtonLabels = {
  unpaid: 'Оплатить в демо',
  processing: 'Обрабатываем платёж…',
  paid: 'Платёж подтверждён',
};

export function RequestDetails({
  initialScenario,
}: {
  initialScenario: Scenario;
}) {
  const [scenario, setScenario] = useState(initialScenario);
  const isPaymentDemo = initialScenario.id === 'payment-ready';
  const paymentStatus = scenario.payment.status;

  useEffect(() => {
    if (paymentStatus !== 'processing') return;

    const timeout = window.setTimeout(
      () => setScenario(paid),
      demoPaymentDurationMs,
    );
    return () => window.clearTimeout(timeout);
  }, [paymentStatus]);

  function startPayment() {
    if (isPaymentDemo && paymentStatus === 'unpaid') {
      setScenario(paymentProcessing);
    }
  }

  const stageLabel = processingStages.find(
    ({ id }) => id === scenario.stage,
  )?.label;
  const totalProgress = `Подобрано ${scenario.matchedCount} из ${scenario.totalCount}`;

  return (
    <>
      <p className="visually-hidden" role="status">
        {stageLabel}. {totalProgress}. {scenario.payment.label}.
      </p>
      <div className="request-overview">
        <ProcessingProgress stage={scenario.stage} nextStep={scenario.nextStep}>
          {isPaymentDemo && paymentStatus !== 'not-issued' && (
            <div className="demo-payment">
              <button
                type="button"
                aria-describedby="demo-payment-note"
                aria-disabled={paymentStatus !== 'unpaid'}
                onClick={startPayment}
              >
                {paymentButtonLabels[paymentStatus]}
              </button>
              <p id="demo-payment-note">
                Учебная оплата. Деньги не списываются.
              </p>
            </div>
          )}
        </ProcessingProgress>
        <RequestSummary scenario={scenario} />
      </div>
      <RequestItems
        items={scenario.items}
        matchedCount={scenario.matchedCount}
        totalCount={scenario.totalCount}
        currency={scenario.currency}
      />
    </>
  );
}
