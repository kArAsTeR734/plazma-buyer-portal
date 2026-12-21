import { formatNumber } from '../../shared/format';

type SelectionProgressProps = {
  matchedCount: number;
  matchingCount: number;
  totalCount: number;
  secondsRemaining: number;
};

export function SelectionProgress({
  matchedCount,
  matchingCount,
  totalCount,
  secondsRemaining,
}: SelectionProgressProps) {
  return (
    <div className="selection-progress">
      <div className="selection-progress__counts">
        <strong>
          Подобрано {formatNumber(matchedCount)} из {formatNumber(totalCount)}
        </strong>
        {matchingCount > 0 && (
          <span>В подборе {formatNumber(matchingCount)}</span>
        )}
      </div>
      <progress
        aria-label="Подбор товаров"
        value={matchedCount}
        max={totalCount}
      />
      <p>
        До завершения демо-подбора — около {formatNumber(secondsRemaining)}
        &nbsp;с
      </p>
    </div>
  );
}
