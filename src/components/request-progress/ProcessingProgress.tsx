import type { ReactNode } from 'react';
import { processingStages, type ProcessingStage } from '../../entities/order';

type ProcessingProgressProps = {
  stage: ProcessingStage;
  nextStep: string;
  children?: ReactNode;
};

export function ProcessingProgress({
  stage,
  nextStep,
  children,
}: ProcessingProgressProps) {
  const currentStep = processingStages.findIndex(({ id }) => id === stage);

  return (
    <section className="progress-panel" aria-labelledby="progress-heading">
      <h2 id="progress-heading">Обработка заявки</h2>
      <ol className="progress-steps" role="list">
        {processingStages.map(({ id, label }, index) => {
          const isCurrent = index === currentStep;
          const isPast = index < currentStep;

          return (
            <li
              key={id}
              className="progress-step"
              aria-current={isCurrent ? 'step' : undefined}
              data-state={isPast ? 'past' : isCurrent ? 'current' : 'future'}
            >
              <span className="progress-step__marker" aria-hidden="true">
                {isPast ? <span className="check-mark" /> : index + 1}
              </span>
              <span className="progress-step__label">
                {label}
                {isPast && (
                  <span className="visually-hidden">, пройденный этап</span>
                )}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="next-step">
        <span className="next-step__arrow" aria-hidden="true">
          →
        </span>
        <div className="next-step__content">
          <h3>Что дальше</h3>
          <p>{nextStep}</p>
          {children}
        </div>
      </div>
    </section>
  );
}
