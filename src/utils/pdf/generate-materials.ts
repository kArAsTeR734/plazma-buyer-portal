import { copyFile, mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { documentSnapshots } from '../../entities/order/index.ts';
import { renderOrderDocument } from './render-order-document.ts';

const materials = new URL('../../../public/materials/', import.meta.url);
const styles = await readFile(
  new URL('../../styles/materials.css', import.meta.url),
  'utf8',
);

await mkdir(materials, { recursive: true });

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  for (const snapshot of documentSnapshots) {
    const { filename, original } = snapshot.document;
    const output = new URL(filename, materials);

    if (original) {
      await copyFile(
        new URL(`../../../task-data/${filename}`, import.meta.url),
        output,
      );
      continue;
    }

    await page.setContent(renderOrderDocument(snapshot, styles));
    await page.pdf({
      path: fileURLToPath(output),
      preferCSSPageSize: true,
      printBackground: true,
      tagged: true,
    });
  }
} finally {
  await browser.close();
}
