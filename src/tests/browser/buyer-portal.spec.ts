import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

async function openDemo(page: Page) {
  await page.clock.install({ time: new Date('2026-01-01T12:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T12:01:00Z'));
  await page.goto('/');
}

async function downloadPdf(page: Page, filename: string) {
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: 'Скачать заявку PDF' }).click(),
  ]);
  expect(download.suggestedFilename()).toBe(filename);
  const bytes = await readFile(await download.path());
  expect(bytes.subarray(0, 5).toString()).toBe('%PDF-');
  return bytes;
}

test('покупатель видит полученную заявку и реквизиты плательщика', async ({
  page,
}) => {
  await openDemo(page);

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    /Заявка\s+№\s*853933/,
  );
  await expect(
    page.getByText('Предварительный итог', { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText('Цены ещё уточняются', { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(/Компания начнёт подбор через [1-4]\sс/),
  ).toBeVisible();
  await expect(
    page.getByText('Счёт ещё не выставлен', { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('row', { name: /Тройник DN160\/110 45°/ }),
  ).toHaveText(/Ожидает подбора/);

  const payer = page
    .locator('summary')
    .filter({ hasText: 'Реквизиты плательщика' });
  await payer.focus();
  await expect(payer).toBeFocused();
  await payer.press('Enter');
  await expect(
    page.getByText('ООО Учебный покупатель', { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText('buyer@example.com', { exact: true }),
  ).toBeVisible();
  const progressCard = await page
    .getByRole('region', { name: 'Обработка заявки' })
    .boundingBox();
  const totalCard = await page
    .getByRole('region', { name: 'Предварительный итог' })
    .boundingBox();
  expect(totalCard?.height).toBeLessThan(progressCard?.height ?? 0);
});

test('подбор запускается автоматически, меняет строки, сумму и скачиваемый PDF', async ({
  page,
}) => {
  await openDemo(page);
  const main = page.getByRole('main');
  const stage = main.locator('[aria-current="step"]');
  const progress = page.getByRole('progressbar', { name: 'Подбор товаров' });
  const firstItem = page.getByRole('row', { name: /Труба НПВХ для наружной/ });
  const secondItem = page.getByRole('row', { name: /Труба НПВХ SN4 Ду110/ });
  const thirdItem = page.getByRole('row', { name: /Отвод DN110 45°/ });
  const lastItem = page.getByRole('row', { name: /Тройник DN160\/110 45°/ });
  const pay = page.getByRole('button', { name: 'Оплатить в демо' });

  await expect(
    stage.getByText('Заявка получена', { exact: true }),
  ).toBeVisible();
  await expect(progress).toHaveAttribute('value', '0');
  await expect(pay).toHaveCount(0);
  await downloadPdf(page, 'order-853933-received.pdf');

  await page.clock.fastForward(4000);
  await expect(
    stage.getByText('Подбираем товары', { exact: true }),
  ).toBeVisible();
  await expect(firstItem.getByText('В подборе', { exact: true })).toBeVisible();
  await expect(
    secondItem.getByText('Ожидает подбора', { exact: true }),
  ).toBeVisible();
  await downloadPdf(page, 'order-853933-matching-4s.pdf');

  await page.clock.fastForward(1000);
  await expect(firstItem.getByText('В подборе', { exact: true })).toBeVisible();
  await expect(
    secondItem.getByText('В подборе', { exact: true }),
  ).toBeVisible();
  await expect(
    thirdItem.getByText('Ожидает подбора', { exact: true }),
  ).toBeVisible();
  await expect(progress).toHaveAttribute('value', '0');
  await downloadPdf(page, 'order-853933-matching-5s.pdf');

  await page.clock.fastForward(1000);
  await expect(firstItem.getByText('Подобрана', { exact: true })).toBeVisible();
  await expect(
    secondItem.getByText('В подборе', { exact: true }),
  ).toBeVisible();
  await expect(thirdItem.getByText('В подборе', { exact: true })).toBeVisible();
  await expect(progress).toHaveAttribute('value', '1');
  const preliminaryTotal = main.getByRole('region', {
    name: 'Предварительный итог',
  });
  await expect(
    preliminaryTotal.getByText('16 304 ₽', { exact: true }),
  ).toBeVisible();
  await downloadPdf(page, 'order-853933-matching-6s.pdf');

  await page.clock.fastForward(1000);
  await expect(
    secondItem.getByText('Подобрана', { exact: true }),
  ).toBeVisible();
  await expect(progress).toHaveAttribute('value', '2');
  await expect(main.getByText('45 264 ₽', { exact: true })).toBeVisible();

  await page.clock.fastForward(1000);
  await expect(progress).toHaveAttribute('value', '3');
  await expect(main.getByText('50 184 ₽', { exact: true })).toBeVisible();
  await downloadPdf(page, 'order-853933-matching-8s.pdf');

  await page.clock.fastForward(3000);
  await expect(progress).toHaveAttribute('value', '6');
  await expect(main.getByText('64 324 ₽', { exact: true })).toBeVisible();
  await downloadPdf(page, 'order-853933-matching-11s.pdf');

  await page.clock.fastForward(3000);
  await expect(progress).toHaveAttribute('value', '9');
  await expect(main.getByText('131 786 ₽', { exact: true })).toBeVisible();
  await expect(
    lastItem.getByText('Ожидает подбора', { exact: true }),
  ).toBeVisible();
  await expect(
    main.getByText('Учебный счёт. Не для реальных платежей.', { exact: true }),
  ).toBeVisible();
  await expect(main.getByText(/Учебный счёт DEMO-/)).toHaveCount(0);
  const original = await downloadPdf(page, 'invoice-demo.pdf');
  expect(original).toEqual(await readFile('task-data/invoice-demo.pdf'));

  await page.clock.fastForward(3000);
  await expect(lastItem.getByText('В подборе', { exact: true })).toBeVisible();
  await expect(
    lastItem.getByText('Не нашли товар в наличии у поставщиков', {
      exact: true,
    }),
  ).toHaveCount(0);
  await expect(progress).toHaveAttribute('value', '9');
  await expect(pay).toHaveCount(0);
  await downloadPdf(page, 'invoice-demo-partial.pdf');

  await page.clock.fastForward(4000);
  await expect(
    stage.getByText('Подбор завершён', { exact: true }),
  ).toBeVisible();
  await expect(
    lastItem.getByText('Нет в наличии', { exact: true }),
  ).toBeVisible();
  await expect(
    lastItem.getByText('Не нашли товар в наличии у поставщиков', {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    main.getByText('Итог по подобранным позициям', { exact: true }),
  ).toBeVisible();
  await expect(main.getByText('131 786 ₽', { exact: true })).toBeVisible();
  await expect(pay).toBeEnabled();
  await downloadPdf(page, 'invoice-demo-unpaid.pdf');

  await page.reload();
  await expect(
    stage.getByText('Заявка получена', { exact: true }),
  ).toBeVisible();
});

test('демо-оплата движется по шкале и обновляет скачиваемый счёт', async ({
  page,
}) => {
  await openDemo(page);
  await page.clock.fastForward(22000);

  const progress = page.getByRole('region', { name: 'Обработка заявки' });
  const stage = progress.locator('[aria-current="step"]');
  const summary = page.getByRole('region', {
    name: 'Итог по подобранным позициям',
  });
  const pay = progress.getByRole('button', { name: 'Оплатить в демо' });
  await expect(progress.getByRole('listitem')).toHaveCount(5);
  await expect(
    stage.getByText('Подбор завершён', { exact: true }),
  ).toBeVisible();
  await expect(summary.getByText('Не оплачено', { exact: true })).toBeVisible();

  await pay.focus();
  await pay.press('Enter');
  await expect(stage.getByText('Оплата', { exact: true })).toBeVisible();
  await expect(
    progress.getByRole('button', { name: 'Обрабатываем платёж…' }),
  ).toBeDisabled();
  await expect(
    summary.getByText('Платёж обрабатывается', { exact: true }),
  ).toBeVisible();
  await downloadPdf(page, 'invoice-demo-processing.pdf');

  await page.clock.fastForward(3000);
  await expect(
    stage.getByText('Оплата завершена', { exact: true }),
  ).toBeVisible();
  await expect(summary.getByText('Оплачено', { exact: true })).toBeVisible();
  await downloadPdf(page, 'invoice-demo-paid.pdf');
  await expect(
    progress.getByRole('button', { name: 'Платёж подтверждён' }),
  ).toBeDisabled();
});

test('на узком экране читаются наименования и характеристики позиций', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openDemo(page);

  await expect(
    page.getByText('Муфта DN110', { exact: true }).filter({ visible: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Скачать заявку PDF' }),
  ).toBeVisible();
  const unmatchedItem = page.getByRole('listitem').filter({
    has: page.getByRole('heading', { name: 'Тройник DN160/110 45°' }),
  });
  await expect(
    unmatchedItem.getByText('Цена за ед.', { exact: true }),
  ).toBeVisible();
  await expect(unmatchedItem.getByText('Сумма', { exact: true })).toBeVisible();

  await page.clock.fastForward(22000);
  await expect(
    unmatchedItem.getByText('Нет в наличии', { exact: true }),
  ).toBeVisible();
  await expect(
    unmatchedItem.getByText('Не нашли товар в наличии у поставщиков', {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page
      .getByText('Муфта ПВХ соединительная для наружной канализации DN110', {
        exact: true,
      })
      .filter({ visible: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Оплатить в демо' }),
  ).toBeVisible();
  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(hasHorizontalOverflow).toBe(false);
});
