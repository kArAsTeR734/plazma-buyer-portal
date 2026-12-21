import { demoScenarios, type ScenarioId } from '../shared/order';

type PortalHeaderProps = {
  scenarioId: ScenarioId;
  onScenarioChange: (value: string) => void;
};

export function PortalHeader({
  scenarioId,
  onScenarioChange,
}: PortalHeaderProps) {
  return (
    <header className="portal-header">
      <div className="page-shell portal-header__inner">
        <p className="portal-name">
          <span className="portal-mark" aria-hidden="true">
            <span />
          </span>
          Кабинет покупателя
        </p>
        <div className="scenario-field">
          <label htmlFor="scenario">Сценарий демо</label>
          <select
            id="scenario"
            name="scenario"
            value={scenarioId}
            onChange={(event) => onScenarioChange(event.currentTarget.value)}
          >
            {demoScenarios.map(({ id, label }) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </header>
  );
}
