/**
 * E2E · Pozo de extracción (capa incremental): pestaña en el panel de disturbios,
 * presentación de Drexler en el paso 6, bombeo, compra, hito ×2, inyección y la versión de la Orden.
 */
import { test, expect, bootGame, SKIP_TUTORIALS, jumpToStep, startOperations, snap, revealOnMobile, openDock, noHorizontalOverflow } from '../support/fixtures.mjs';

const seedPozo = (page) => page.evaluate(() => {
    window.state.residue = 2000;
    window.state.extractors = { sonda: 8, bobina: 0, sifon: 0 };
});

test('pozo: bombear, comprar, hito y inyectar @responsive', async ({ page }, testInfo) => {
    await bootGame(page, { ...SKIP_TUTORIALS, nakasthu_max_step: '6' });
    await jumpToStep(page, 6);
    await startOperations(page);
    await expect(page.getByText(/la grieta supura energía/i).first()).toBeAttached({ timeout: 8000 });
    await seedPozo(page);

    const tab = page.getByRole('tab', { name: /Pozo/ });
    await openDock(page, 'Monitor');
    await revealOnMobile(page, tab, 'Sistemas');
    await tab.click();
    const well = page.getByTestId('extraction-well');
    await expect(well).toBeVisible();
    await expect(well).toContainText('Residuo del pozo');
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

test('pozo en la ruta de la Orden: ofrendas en púrpura @responsive', async ({ page }, testInfo) => {
    await bootGame(page, { ...SKIP_TUTORIALS, nakasthu_max_step: '6' });
    await jumpToStep(page, 6);
    await startOperations(page);
    await page.evaluate(() => { window.state.storyPath = 1; });
    await seedPozo(page);

    const tab = page.getByRole('tab', { name: /Pozo/ });
    await openDock(page, 'Vigilia');
    await revealOnMobile(page, tab, 'Ritos');
    await tab.click();
    const well = page.getByTestId('extraction-well');
    await expect(well).toContainText('Ofrendas del pozo');
    await expect(well).toContainText('Verter en el altar');
    const faith = await page.evaluate(() => window.state.faith || 0);
    await well.getByRole('button', { name: 'Bombear el pozo' }).click();
    expect(await page.evaluate(() => window.state.faith)).toBeGreaterThan(faith);
    await page.waitForTimeout(400);
    await snap(page, testInfo, 'pozo-orden');
});
