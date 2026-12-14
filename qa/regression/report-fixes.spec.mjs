/**
 * REGRESIÓN · Reporte de prueba en Xiaomi (dic. 2026): esquina del título, diálogos con avatar y
 * "Saltar todo", cuota en dos filas, opción de diálogo completa al tocar y averías con su causa.
 * Las capturas ops-reporte-* salen en el log del workflow.
 */
import { test, expect, bootGame, SKIP_TUTORIALS, jumpToStep, startOperations , snap } from '../support/fixtures.mjs';

const LONG = 'Le pregunto por qué el registro del muelle tiene su firma dos veces en la misma hora';

test.describe('REGRESIÓN · reporte móvil @responsive', () => {
    test('título sin registro de arranque en móvil @responsive', async ({ page }, testInfo) => {
        await bootGame(page);
        const mobile = page.viewportSize().width <= 640;
        if (mobile) await expect(page.locator('.title-boot')).toBeHidden();
        await snap(page, testInfo, 'ops-reporte-1-titulo');
    });

    test('cinemática: quién habla con avatar y "Saltar todo" @responsive', async ({ page }, testInfo) => {
        await bootGame(page, { ...SKIP_TUTORIALS, nakasthu_max_step: '3' });
        await jumpToStep(page, 3);
        const cine = page.locator('.cinematic-screen');
        await expect(cine).toBeVisible();
        for (let i = 0; i < 40 && !(await cine.locator('.cine-say-name').count()); i++) {
            await cine.click({ position: { x: 20, y: 20 } });
            await page.waitForTimeout(250);
        }
        await expect(cine.locator('.cine-say-face').first()).toBeVisible();
        await page.waitForTimeout(1500);
        await snap(page, testInfo, 'ops-reporte-2-dialogo');
        await cine.getByRole('button', { name: 'Saltar todo' }).click();
        await expect(cine).toBeHidden();
    });

    test('mando: cuota compacta y opción completa al mantener apretado @responsive', async ({ page }, testInfo) => {
        await bootGame(page, { ...SKIP_TUTORIALS, nakasthu_max_step: '4', nakasthu_coach_done: 'true' });
        await jumpToStep(page, 4);
        await startOperations(page);
        await page.evaluate((long) => {
            window.state.activeDialogue = {
                id: 'QA_LARGO', text: 'No sé de qué me habla.', speaker: 'Sujeto',
                options: [{ text: long, used: false }, { text: `${long}, y si lo sabía Leina`, used: false }],
            };
        }, LONG);
        const opt = page.getByRole('button', { name: LONG, exact: false }).first();
        await expect(opt).toBeVisible();
        const touch = await page.evaluate(() => matchMedia('(hover: none)').matches);
        if (touch) {
            // Mantener apretado muestra la pregunta entera; soltar la cierra sin preguntar.
            await opt.dispatchEvent('pointerdown', { pointerType: 'touch', isPrimary: true });
            await expect(page.locator('.opt-peek')).toContainText(LONG);
            await opt.dispatchEvent('pointerup', { pointerType: 'touch', isPrimary: true });
            await expect(page.locator('.opt-peek')).toBeHidden();
        }
        await snap(page, testInfo, 'ops-reporte-3-mando');
    });

    test('avería con su causa sobre el tablero @responsive', async ({ page }, testInfo) => {
        await bootGame(page, { ...SKIP_TUTORIALS, nakasthu_max_step: '4', nakasthu_coach_done: 'true' });
        await jumpToStep(page, 4);
        await startOperations(page);
        await page.evaluate(() => {
            const s = window.state;
            s.startBatch();
            s.energy = 12;
            s.emergencies = { resonance: false, oxygen: false, energy: true };
            s.endBatch();
        });
        const cause = page.locator('.em-cause');
        const tabs = page.locator('.mobile-tabs');
        if (await tabs.isVisible()) await tabs.getByRole('button', { name: 'Sistemas', exact: true }).click();
        await expect(cause).toHaveCount(1);
        await expect(cause).toContainText('Energía');
        await snap(page, testInfo, 'ops-reporte-4-averia');
    });
});
