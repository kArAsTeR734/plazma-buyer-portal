import { formatMoney } from '../../shared/format.ts';
import {
  getProcessingStageLabel,
  itemStatusLabels,
  type OrderItem,
  type OrderSnapshot,
} from '../../entities/order/index.ts';

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function renderItem(item: OrderItem, currency: string): string {
  const offer = item.status === 'matched' ? item : null;
  const details = offer
    ? [offer.supplierSku, offer.shippingEta].filter(Boolean).join(' · ')
    : '';
  const price = offer ? formatMoney(offer.unitPriceKopecks, currency) : '—';
  const amount = offer ? formatMoney(offer.lineTotalKopecks, currency) : '—';

  return `<tr>
    <td class="number">${item.id}</td>
    <td>
      <strong>${escapeHtml(item.clientName)}</strong>
      ${offer ? `<div class="offer">${escapeHtml(offer.supplierName)}</div>` : ''}
      ${details ? `<div class="offer-details">${escapeHtml(details)}</div>` : ''}
    </td>
    <td class="quantity">${item.quantity} ${escapeHtml(item.unit)}</td>
    <td class="money">${price}</td>
    <td class="money">${amount}</td>
    <td class="status">${itemStatusLabels[item.status]}</td>
  </tr>`;
}

export function renderOrderDocument(
  snapshot: OrderSnapshot,
  styles: string,
): string {
  const {
    currency,
    items,
    matchedCount,
    nextStep,
    number,
    payer,
    payment,
    stage,
    totalCount,
    totalKopecks,
    totalLabel,
    totalNote,
  } = snapshot;
  const stageLabel = getProcessingStageLabel(stage);
  const request = `Заявка № ${number}`;
  const invoice = payment.status !== 'not-issued';
  const title = invoice ? 'Учебный счёт' : request;
  const reference = invoice ? request : 'PDF заявки';
  const note = invoice
    ? payment.note
    : 'Учебный документ. Не для реальных платежей.';
  const hasOffers = matchedCount > 0;
  const total = hasOffers ? formatMoney(totalKopecks, currency) : '';

  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(title)}</title>
  <style>${styles}</style>
</head>
<body>
  <header class="document-header">
    <p class="document-type">${escapeHtml(reference)}</p>
    <h1>${escapeHtml(title)}</h1>
    <dl class="document-status">
      <div>
        <dt>Этап заявки</dt>
        <dd>${stageLabel}</dd>
      </div>
      <div>
        <dt>${payment.heading}</dt>
        <dd>${payment.label}</dd>
      </div>
      <div class="next-step">
        <dt>Что дальше</dt>
        <dd>${nextStep}</dd>
      </div>
    </dl>
    ${
      invoice
        ? `<div class="payer">
      <p><strong>Плательщик</strong> · ${escapeHtml(payer.name)} · ИНН ${escapeHtml(payer.inn)} · КПП ${escapeHtml(payer.kpp)}</p>
      <p>${escapeHtml(payer.address)} · ${escapeHtml(payer.email)}</p>
    </div>`
        : ''
    }
  </header>
  <main>
    <div class="section-header">
      <h2>Позиции заявки</h2>
      <p>Подобрано ${matchedCount} из ${totalCount}</p>
    </div>
    <table aria-label="Позиции заявки">
      <thead>
        <tr>
          <th class="number" scope="col">№</th>
          <th scope="col">Исходная позиция${hasOffers ? ' / Предложенный товар' : ''}</th>
          <th class="quantity" scope="col">Кол-во</th>
          <th class="money" scope="col">Цена за ед.</th>
          <th class="money" scope="col">Сумма</th>
          <th class="status" scope="col">Статус</th>
        </tr>
      </thead>
      <tbody>${items.map((item) => renderItem(item, currency)).join('')}</tbody>
    </table>
    <section class="total" aria-label="Итог по заявке">
      <div><strong>${totalLabel}</strong>${totalNote ? `<p>${totalNote}</p>` : ''}</div>
      ${total ? `<strong class="total-price">${total}</strong>` : ''}
    </section>
  </main>
  <footer>${escapeHtml(note)}</footer>
</body>
</html>`;
}
