import { useEffect, useState } from 'react';
import {
  getSelectionSnapshot,
  paid,
  paymentProcessing,
  processingStages,
  selectionEndsAtSecond,
  selectionStartsAtSecond,
} from '../shared/order';
import { ProcessingProgress } from './ProcessingProgress';
import { RequestItems } from './RequestItems';
import { RequestSummary } from './RequestSummary';
import { SelectionProgress } from './SelectionProgress';

const demoPaymentDurationMs = 2500;

const paymentButtonLabels = {
  ready: 'Оплатить в демо',
  processing: 'Обрабатываем платёж…',
  paid: 'Платёж подтверждён',
};

const paymentSnapshots = { processing: paymentProcessing, paid };

function useSelectionElapsed() {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    const startedAt = performance.now();
    const interval = window.setInterval(() => {
      const elapsed = Math.floor((performance.now() - startedAt) / 1000);
      setElapsedSeconds(Math.min(elapsed, selectionEndsAtSecond));
      if (elapsed >= selectionEndsAtSecond) window.clearInterval(interval);
    }, 1000);

    return () => window.clearInterval(interval);
  }, []);

  return elapsedSeconds;
}

export function RequestDetails() {
  const elapsedSeconds = useSelectionElapsed();
  const [paymentPhase, setPaymentPhase] =
    useState<keyof typeof paymentButtonLabels>('ready');
  const selectionSnapshot = getSelectionSnapshot(elapsedSeconds);
  const selectionIsComplete = selectionSnapshot.stage === 'complete';
  const snapshot =
    paymentPhase === 'ready'
      ? selectionSnapshot
      : paymentSnapshots[paymentPhase];

  useEffect(() => {
    if (paymentPhase !== 'processing') return;
    const timeout = window.setTimeout(
      () => setPaymentPhase('paid'),
      demoPaymentDurationMs,
    );
    return () => window.clearTimeout(timeout);
  }, [paymentPhase]);

  function startPayment() {
    if (selectionIsComplete && paymentPhase === 'ready') {
      setPaymentPhase('processing');
    }
  }

  const stageLabel = processingStages.find(
    ({ id }) => id === snapshot.stage,
  )?.label;
  const totalProgress = `Подобрано ${snapshot.matchedCount} из ${snapshot.totalCount}`;
  const secondsUntilStart = selectionStartsAtSecond - elapsedSeconds;
  const nextStep =
    snapshot.stage === 'received'
      ? `${snapshot.nextStep} через ${secondsUntilStart}\u00a0с`
      : snapshot.nextStep;
  const matchingCount = snapshot.items.filter(
    ({ status }) => status === 'matching',
  ).length;

  return (
    <>
      <p className="visually-hidden" role="status">
        {stageLabel}. {totalProgress}. {snapshot.payment.label}.
      </p>
      <div className="request-overview">
        <ProcessingProgress stage={snapshot.stage} nextStep={nextStep}>
          {selectionIsComplete ? (
            <div className="demo-payment">
              <button
                type="button"
                aria-describedby="demo-payment-note"
                aria-disabled={paymentPhase !== 'ready'}
                onClick={startPayment}
              >
                {paymentButtonLabels[paymentPhase]}
              </button>
              <p id="demo-payment-note">
                Учебная оплата. Деньги не списываются.
              </p>
            </div>
          ) : (
            <SelectionProgress
              matchedCount={snapshot.matchedCount}
              matchingCount={matchingCount}
              totalCount={snapshot.totalCount}
              secondsRemaining={selectionEndsAtSecond - elapsedSeconds}
            />
          )}
        </ProcessingProgress>
        <RequestSummary snapshot={snapshot} />
      </div>
      <RequestItems
        items={snapshot.items}
        matchedCount={snapshot.matchedCount}
        totalCount={snapshot.totalCount}
        currency={snapshot.currency}
      />
    </>
  );
}
