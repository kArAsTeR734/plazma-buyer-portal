import { useOrderSimulation } from '../../hooks/useOrderSimulation';
import { RequestItems } from '../request-items/RequestItems';
import { DemoPaymentButton } from '../request-progress/DemoPaymentButton';
import { ProcessingProgress } from '../request-progress/ProcessingProgress';
import { SelectionProgress } from '../request-progress/SelectionProgress';
import { RequestSummary } from '../request-summary/RequestSummary';

export function RequestDetails() {
  const { snapshot, nextStep, action, announcement } = useOrderSimulation();

  return (
    <>
      <p className="visually-hidden" role="status">
        {announcement}
      </p>
      <div className="request-overview">
        <ProcessingProgress stage={snapshot.stage} nextStep={nextStep}>
          {action.kind === 'payment' ? (
            <DemoPaymentButton phase={action.phase} onPay={action.onPay} />
          ) : (
            <SelectionProgress
              matchedCount={snapshot.matchedCount}
              matchingCount={action.matchingCount}
              totalCount={snapshot.totalCount}
              secondsRemaining={action.secondsRemaining}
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
