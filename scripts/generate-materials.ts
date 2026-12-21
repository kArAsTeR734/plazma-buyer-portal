import { copyFile, mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import {
  getScenario,
  itemStatusLabels,
  processingStages,
  scenarios,
} from '../src/shared/order/index.ts';
import type { OrderItem, Scenario } from '../src/shared/order/index.ts';

const materials = new URL('../public/materials/', import.meta.url);
const styles = await readFile(
  new URL('./materials.css', import.meta.url),
  'utf8',
);

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function formatPrice(kopecks: number, currency: string): string {
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency,
    minimumFractionDigits: kopecks % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(kopecks / 100);
}

function renderItem(
  item: OrderItem,
  hasOffers: boolean,
  currency: string,
): string {
  const offer = item.status === 'matched' ? item : null;
  const details = offer
    ? [offer.supplierSku, offer.shippingEta].filter(Boolean).join(' · ')
    : '';
  const price = offer ? formatPrice(offer.unitPriceKopecks, currency) : '';
  const amount = offer ? formatPrice(offer.lineTotalKopecks, currency) : '';

  return `<tr>
    <td class="number">${item.id}</td>
    <td>
      <strong>${escapeHtml(item.clientName)}</strong>
      ${offer ? `<div class="offer">${escapeHtml(offer.supplierName)}</div>` : ''}
      ${details ? `<div class="offer-details">${escapeHtml(details)}</div>` : ''}
    </td>
    <td class="quantity">${item.quantity} ${escapeHtml(item.unit)}</td>
    ${hasOffers ? `<td class="money">${price}</td><td class="money">${amount}</td>` : ''}
    <td class="status">${itemStatusLabels[item.status]}</td>
  </tr>`;
}

function renderDocument(scenario: Scenario): string {
  const {
    currency,
    document,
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
  } = scenario;
  const stageLabel = processingStages.find(({ id }) => id === stage)?.label;
  const request = `Заявка № ${number}`;
  const invoice = payment.status !== 'not-issued';
  const title = invoice ? document.label : request;
  const reference = invoice ? request : document.label;
  const note = invoice
    ? payment.note
    : 'Учебный документ. Не для реальных платежей.';
  const hasOffers = matchedCount > 0;
  const total = hasOffers ? formatPrice(totalKopecks, currency) : '';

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
        <dt>Статус оплаты</dt>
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
    <table aria-label="Позиции заявки"${hasOffers ? ' class="with-offers"' : ''}>
      <thead>
        <tr>
          <th class="number" scope="col">№</th>
          <th scope="col">Исходная позиция${hasOffers ? ' / Предложенный товар' : ''}</th>
          <th class="quantity" scope="col">Кол-во</th>
          ${hasOffers ? '<th class="money" scope="col">Цена за ед.</th><th class="money" scope="col">Сумма</th>' : ''}
          <th class="status" scope="col">Статус</th>
        </tr>
      </thead>
      <tbody>${items.map((item) => renderItem(item, hasOffers, currency)).join('')}</tbody>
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

await mkdir(materials, { recursive: true });

const original = getScenario('invoice-ready').document.filename;
await copyFile(
  new URL(`../task-data/${original}`, import.meta.url),
  new URL(original, materials),
);

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  for (const scenario of scenarios) {
    if (scenario.id === 'invoice-ready') continue;
    await page.setContent(renderDocument(scenario));
    await page.pdf({
      path: fileURLToPath(new URL(scenario.document.filename, materials)),
      preferCSSPageSize: true,
      printBackground: true,
      tagged: true,
    });
  }
} finally {
  await browser.close();
}
