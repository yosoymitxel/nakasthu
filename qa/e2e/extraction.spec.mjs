/**
 * E2E · Pozo de extracción (capa incremental): pestaña en el panel de disturbios,
 * bombeo manual, compra de extractores, hito ×2, inyección y lo ganado con el juego cerrado.
 */
import { test, expect, bootGame, SKIP_TUTORIALS, jumpToStep, startOperations, snap, revealOnMobile, noHorizontalOverflow } from '../support/fixtures.mjs';

const POZO = JSON.stringify({ residue: 2000, residueTotal: 2000, extractors: { sonda: 8, bobina: 0, sifon: 0 }, timestamp: Date.now() - 3600_000 });

test('pozo: bombear, comprar, hito y inyectar @responsive', async ({ page }, testInfo) => {
    await bootGame(page, { ...SKIP_TUTORIALS, nakasthu_max_step: '6', nakasthu_pozo_v1: POZO });
    await jumpToStep(page, 6);
    await startOperations(page);

    const tab = page.getByRole('tab', { name: 'Pozo' });
    await revealOnMobile(page, tab, 'Sistemas');
    await tab.click();
    const well = page.getByTestId('extraction-well');
    await expect(well).toBeVisible();
    await expect(well).toContainText('Mientras no estabas');
    await snap(page, testInfo, 'pozo-abierto');

    const before = await page.evaluate(() => window.state.residue);
    for (let i = 0; i < 5; i++) await well.getByRole('button', { name: 'Bombear el pozo' }).click();
    expect(await page.evaluate(() => window.state.residue)).toBeGreaterThan(before);

    // Dos sondas más cruzan el hito de 10: rinden el doble
    await well.getByRole('button', { name: /^Comprar 1 Sonda/ }).click();
    await well.getByRole('button', { name: /^Comprar 1 Sonda/ }).click();
    await expect(well).toContainText('×2');
    await well.getByRole('button', { name: 'MÁX' }).click();
    await well.getByRole('button', { name: /^Comprar \d+ Bobina/ }).click();
    expect(await page.evaluate(() => window.state.extractors.bobina)).toBeGreaterThan(0);

    await page.evaluate(() => { window.state.energy = 40; });
    await well.getByRole('button', { name: /Inyectar al núcleo/ }).click();
    expect(await page.evaluate(() => window.state.energy)).toBeGreaterThanOrEqual(49);
    await expect(well).toContainText('estabilidad/s');
    await page.waitForTimeout(400);
    await snap(page, testInfo, 'pozo-tras-compras');
    await noHorizontalOverflow(page);
});
