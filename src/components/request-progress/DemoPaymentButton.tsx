import type { DemoPaymentPhase } from '../../hooks/useOrderSimulation';

const paymentButtonLabels: Readonly<Record<DemoPaymentPhase, string>> = {
  ready: 'Оплатить в демо',
  processing: 'Обрабатываем платёж…',
  paid: 'Платёж подтверждён',
};

type DemoPaymentButtonProps = { phase: DemoPaymentPhase; onPay: () => void };

export function DemoPaymentButton({ phase, onPay }: DemoPaymentButtonProps) {
  return (
    <button
      className="demo-payment"
      type="button"
      aria-disabled={phase !== 'ready'}
      onClick={onPay}
    >
      {paymentButtonLabels[phase]}
    </button>
  );
}
