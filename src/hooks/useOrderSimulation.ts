import { useEffect, useState } from 'react';
import {
  getProcessingStageLabel,
  getSelectionSnapshot,
  paid,
  paymentProcessing,
  selectionEndsAtSecond,
  selectionStartsAtSecond,
} from '../entities/order';
import { useSelectionElapsed } from './useSelectionElapsed';

export type DemoPaymentPhase = 'ready' | 'processing' | 'paid';

type OrderAction =
  | { kind: 'payment'; phase: DemoPaymentPhase; onPay: () => void }
  | { kind: 'selection'; matchingCount: number; secondsRemaining: number };

const demoPaymentDurationMs = 2500;
const paymentSnapshots = { processing: paymentProcessing, paid };

export function useOrderSimulation() {
  const elapsedSeconds = useSelectionElapsed();
  const [paymentPhase, setPaymentPhase] = useState<DemoPaymentPhase>('ready');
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

  const action: OrderAction = selectionIsComplete
    ? { kind: 'payment', phase: paymentPhase, onPay: startPayment }
    : {
        kind: 'selection',
        matchingCount: snapshot.items.filter(
          ({ status }) => status === 'matching',
        ).length,
        secondsRemaining: selectionEndsAtSecond - elapsedSeconds,
      };
  const nextStep =
    snapshot.stage === 'received'
      ? `${snapshot.nextStep} через ${selectionStartsAtSecond - elapsedSeconds}\u00a0с`
      : snapshot.nextStep;
  const stageLabel = getProcessingStageLabel(snapshot.stage);
  const announcement = `${stageLabel}. Подобрано ${snapshot.matchedCount} из ${snapshot.totalCount}. ${snapshot.payment.label}.`;

  return { snapshot, nextStep, action, announcement };
}
