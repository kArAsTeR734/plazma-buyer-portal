import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const materials = new URL('../../public/materials/', import.meta.url);

function materialPath(filename: string): string {
  return fileURLToPath(new URL(filename, materials));
}

function pdfText(filename: string): string {
  const path = materialPath(filename);
  const info = execFileSync('pdfinfo', [path], { encoding: 'utf8' });
  assert.match(info, /^Pages:\s+1\s*$/m);
  assert.match(info, /^Page size:.*\(A4\)/m);
  const content = execFileSync(
    'pdftotext',
    ['-layout', '-enc', 'UTF-8', path, '-'],
    {
      encoding: 'utf8',
    },
  ).replace(/\s+/gu, ' ');
  assert.match(content, /Заявка № 853933/u);
  assert.match(content, /Не для реальных платежей/u);
  return content;
}

test('исходный учебный счёт скачивается без изменений', async () => {
  const [download, original] = await Promise.all([
    readFile(materialPath('invoice-demo.pdf')),
    readFile(new URL('../../task-data/invoice-demo.pdf', import.meta.url)),
  ]);
  assert.deepEqual(download, original);
});

test('полученная заявка содержит все позиции без предложений и цен', () => {
  const content = pdfText('order-853933-received.pdf');
  assert.match(
    content,
    /Этап заявки Счёт Заявка получена Счёт ещё не выставлен/u,
  );
  assert.match(content, /Подобрано 0 из 10/u);
  assert.match(
    content,
    /Труба НПВХ для наружной канализации SN4 Ду110, 3 м\s+8 шт\./u,
  );
  assert.match(content, /Тройник DN160\/110 45°\s+4 шт\./u);
  assert.equal(content.match(/Ожидает подбора/gu)?.length, 10);
  assert.match(content, /Цены ещё уточняются/u);
  assert.doesNotMatch(content, /₽|Sinikon/u);
});

test('заявка в подборе показывает четыре предложения и предварительный итог', () => {
  const content = pdfText('order-853933-matching.pdf');
  assert.match(
    content,
    /Этап заявки Счёт Подбираем товары Счёт ещё не выставлен/u,
  );
  assert.match(content, /Подобрано 4 из 10/u);
  assert.equal(content.match(/Подобрана/gu)?.length, 4);
  assert.equal(content.match(/В подборе/gu)?.length, 1);
  assert.equal(content.match(/Ожидает подбора/gu)?.length, 5);
  assert.match(content, /Труба ПВХ Sinikon DN110×3,2 SN4, 3000 мм/u);
  assert.match(content, /2 038 ₽\s+16 304 ₽/u);
  assert.match(content, /Предварительный итог\s+54 734 ₽/u);
  assert.match(
    content,
    /Сумма может измениться после подбора оставшихся позиций/u,
  );
  assert.doesNotMatch(content, /131 786 ₽|DEMO-009/u);
});

for (const [filename, stage, paymentStatus] of [
  ['invoice-demo-unpaid.pdf', 'Подбор завершён', 'Не оплачено'],
  ['invoice-demo-processing.pdf', 'Оплата', 'Платёж обрабатывается'],
  ['invoice-demo-paid.pdf', 'Оплата завершена', 'Оплачено'],
]) {
  test(`учебный счёт отражает статус «${paymentStatus}» и завершённый подбор`, () => {
    const content = pdfText(filename);
    assert.match(content, /Учебный счёт DEMO-853933/u);
    assert.ok(content.includes(`Статус оплаты ${stage} ${paymentStatus}`));
    assert.match(content, /Подобрано 9 из 10/u);
    assert.equal(content.match(/Подобрана/gu)?.length, 9);
    assert.match(
      content,
      /Клапан обратный DN110\s+2 шт\.\s+8 621 ₽\s+17 242 ₽/u,
    );
    assert.match(content, /Тройник DN160\/110 45°\s+4 шт\.\s+Нет в наличии/u);
    assert.match(content, /Итог по подобранным позициям\s+131 786 ₽/u);
    assert.match(content, /ООО Учебный покупатель/u);
    assert.doesNotMatch(content, /Ожидает подбора|Итого к оплате/u);
  });
}
