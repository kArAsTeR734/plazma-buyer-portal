import type { ItemStatus, ProcessingStage } from './types.ts';

const stageLabels: Readonly<Record<ProcessingStage, string>> = {
  received: 'Заявка получена',
  matching: 'Подбираем товары',
  complete: 'Подбор завершён',
  payment: 'Оплата',
  'payment-complete': 'Оплата завершена',
};

const stageOrder: readonly ProcessingStage[] = [
  'received',
  'matching',
  'complete',
  'payment',
  'payment-complete',
];

export const processingStages = stageOrder.map((id) => ({
  id,
  label: stageLabels[id],
}));

export function getProcessingStageLabel(stage: ProcessingStage) {
  return stageLabels[stage];
}

export const itemStatusLabels: Readonly<Record<ItemStatus, string>> = {
  pending: 'Ожидает подбора',
  matching: 'В подборе',
  matched: 'Подобрана',
  unavailable: 'Нет в наличии',
};
