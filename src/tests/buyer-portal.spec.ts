import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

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

test('покупатель видит исходную заявку и реквизиты плательщика', async ({
  page,
}) => {
  await page.goto('/?scenario=unknown');

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    /Заявка\s+№\s*853933/,
  );
  await expect(
    page.getByText('Предварительный итог', { exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/131[\s\u00a0]786[\s\u00a0]*₽/)).toBeVisible();
  await expect(page.getByText('Не оплачено', { exact: true })).toBeVisible();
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
});

test('переключатель связывает показанный сценарий и скачиваемый PDF', async ({
  page,
}) => {
  await page.goto('/');
  const select = page.getByRole('combobox', { name: 'Сценарий демо' });
  const main = page.getByRole('main');
  await expect(select).toHaveValue('invoice-ready');
  await expect(select.getByRole('option')).toHaveText([
    'Заявка получена',
    'Подбираем товары',
    'Счёт готов',
    'Готово к оплате',
  ]);

  const cases = [
    {
      id: 'invoice-ready',
      filename: 'invoice-demo.pdf',
      detail: 'Не оплачено',
      invoiceHeading: 'Статус оплаты',
    },
    {
      id: 'received',
      filename: 'order-853933-received.pdf',
      detail: 'Цены ещё уточняются',
      invoiceHeading: 'Счёт',
    },
    {
      id: 'matching',
      filename: 'order-853933-matching.pdf',
      detail: '54 734 ₽',
      invoiceHeading: 'Счёт',
    },
    {
      id: 'payment-ready',
      filename: 'invoice-demo-unpaid.pdf',
      detail: 'Не оплачено',
      invoiceHeading: 'Статус оплаты',
    },
  ];

  for (const { id, filename, detail, invoiceHeading } of cases) {
    await select.selectOption(id);
    await expect(main.getByText(detail, { exact: true })).toBeVisible();
    await expect(main.getByText(invoiceHeading, { exact: true })).toBeVisible();
    if (invoiceHeading === 'Счёт') {
      await expect(
        main.getByText('Счёт ещё не выставлен', { exact: true }),
      ).toBeVisible();
    }

    const bytes = await downloadPdf(page, filename);

    if (id === 'invoice-ready') {
      expect(bytes).toEqual(await readFile('task-data/invoice-demo.pdf'));
    }
  }

  await expect(
    page.getByText('Итог по подобранным позициям', { exact: true }),
  ).toBeVisible();
  await expect(
    main
      .getByRole('row', { name: /Тройник DN160\/110 45°/ })
      .getByText('Нет в наличии', { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(select).toHaveValue('payment-ready');
  await page.goBack();
  await expect(select).toHaveValue('matching');
});

test('демо-оплата движется по шкале и обновляет скачиваемый счёт', async ({
  page,
}) => {
  await page.clock.install();
  await page.goto('/?scenario=payment-ready');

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

  const select = page.getByRole('combobox', { name: 'Сценарий демо' });
  await select.selectOption('received');
  await select.selectOption('payment-ready');
  await pay.click();
  await expect(stage.getByText('Оплата', { exact: true })).toBeVisible();
  await select.selectOption('received');
  await select.selectOption('payment-ready');
  await page.clock.fastForward(3000);
  await expect(
    stage.getByText('Подбор завершён', { exact: true }),
  ).toBeVisible();
  await expect(pay).toBeEnabled();
});

test('на узком экране читаются наименования и характеристики позиций', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/');

  await expect(
    page.getByText('Муфта DN110', { exact: true }).filter({ visible: true }),
  ).toBeVisible();
  await expect(
    page
      .getByText('Муфта ПВХ соединительная для наружной канализации DN110', {
        exact: true,
      })
      .filter({ visible: true }),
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

  await page
    .getByRole('combobox', { name: 'Сценарий демо' })
    .selectOption('payment-ready');
  await expect(
    page.getByRole('button', { name: 'Оплатить в демо' }),
  ).toBeVisible();
  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(hasHorizontalOverflow).toBe(false);
});
