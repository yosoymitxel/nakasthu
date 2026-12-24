/**
 * REGRESIÓN · Flujos del jugador (docs/flujos.md): lo que rodea al turno.
 * Pausar en cualquier pantalla, salir, volver atrás, reiniciar el día y encontrar manual y ajustes.
 */
import {
    test, expect, bootGame, SKIP_TUTORIALS, jumpToStep, startOperations, openPause, silenceArrival, snap,
} from '../support/fixtures.mjs';

const save = (step) => JSON.stringify({ currentStep: step, storyPath: step < 7 ? 0 : 1, unlockedModules: [], timestamp: 1 });
const S = (page, key) => page.evaluate((k) => window.state[k], key);
const pauseHeading = (page) => page.getByRole('heading', { name: 'SISTEMA EN ESPERA' });

async function playStep4(page, storage = {}) {
    await bootGame(page, { ...SKIP_TUTORIALS, nakasthu_max_step: '4', ...storage });
    await jumpToStep(page, 4);
    await startOperations(page);
    await silenceArrival(page);
}

test.describe('REGRESIÓN · flujos del jugador', () => {
    test('F1 resumen del turno: REINICIAR DÍA vuelve a empezar el mismo paso @responsive', async ({ page }) => {
        await playStep4(page);
        const hours = await S(page, 'shiftHours');
        await page.evaluate(() => {
            window.state.currentEntity = null;
            window.state.processedCount = window.state.quota;
            window.__NAKASTHU_SEQUENCER__.checkGameStatus();
        });
        await page.getByRole('button', { name: 'REINICIAR DÍA' }).click();
        await expect(page.locator('.game-modal-overlay')).toBeHidden();
        expect(await S(page, 'gameStatus')).toBe('PLAYING');
        expect(await S(page, 'currentStep')).toBe(4);
        expect(await S(page, 'processedCount')).toBe(0);
        expect(await S(page, 'shiftHours'), 'el día repetido no suma horas').toBe(hours);
        await expect.poll(() => page.evaluate(() => Boolean(window.state.currentEntity))).toBe(true);
    });

    test('F2 el escaneo pedido se puede tocar mientras el sujeto habla @responsive', async ({ page }, testInfo) => {
        await playStep4(page);
        await page.evaluate(() => window.__SYSTEMS__.dialogue.triggerRandomDialogue());
        await expect.poll(() => S(page, 'focusMode')).toBe(true);
        const need = await S(page, 'requiredScan');
        await page.waitForTimeout(800); // el aviso ignora toques recién llegado el sujeto
        await page.getByRole('button', { name: /SE REQUIERE ESCANEO/i }).click();
        await snap(page, testInfo, 'ops-flujo-escaner');
        await page.locator('.mod-L_UPPER button').filter({ hasText: 'REQUERIDO' }).click();
        await expect.poll(() => page.evaluate((n) => window.state.currentEntity?.scannedTypes?.includes(n), need), { timeout: 15_000 }).toBe(true);
    });

    test('F3 una cinemática se puede pausar y abandonar @responsive', async ({ page }, testInfo) => {
        await bootGame(page);
        await page.getByRole('button', { name: 'Iniciar Juego', exact: true }).click();
        await expect(page.locator('.cinematic-screen')).toBeVisible();
        await snap(page, testInfo, 'ops-flujo-cinematica');
        await page.getByRole('button', { name: 'Pausa', exact: true }).click();
        await expect(pauseHeading(page)).toBeVisible();
        await page.waitForTimeout(400);
        const text = await page.locator('.cine-text').textContent();
        await page.waitForTimeout(1200);
        expect(await page.locator('.cine-text').textContent(), 'el texto no avanza en pausa').toBe(text);
        await page.getByRole('button', { name: 'Salir al Menú', exact: true }).click();
        await expect(page.getByRole('button', { name: 'Iniciar Juego', exact: true })).toBeVisible();
        expect(await S(page, 'gameStatus')).toBe('START_MENU');
    });

    test('F4 la pausa lleva a manual, ajustes, archivo y logros @responsive', async ({ page }, testInfo) => {
        await playStep4(page);
        await openPause(page);
        await snap(page, testInfo, 'ops-flujo-pausa');
        await page.getByRole('button', { name: 'Manual', exact: true }).click();
        await expect(page.getByRole('heading', { name: /MANUAL/i })).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(pauseHeading(page)).toBeVisible();

        await page.getByRole('button', { name: 'Configuración', exact: true }).last().click();
        await page.getByRole('button', { name: 'Activado', exact: true }).click();
        expect(await page.evaluate(() => localStorage.getItem('nakasthu_sound'))).toBe('0');
        await page.keyboard.press('Escape');

        await page.getByRole('button', { name: 'Archivo de Lore', exact: true }).last().click();
        await expect(page.getByRole('heading', { name: 'Archivo de Datos Zhyr' })).toBeVisible();
        await page.getByRole('button', { name: /^Cerrar/ }).click();
        await expect(pauseHeading(page)).toBeVisible();
        expect(await S(page, 'currentStep')).toBe(4);
    });

    test('F5 empezar de nuevo con una partida guardada pide confirmación @responsive', async ({ page }, testInfo) => {
        await bootGame(page, { ...SKIP_TUTORIALS, nakasthu_max_step: '6', nakasthu_save_v1: save(6) });
        const start = page.getByRole('button', { name: 'Iniciar Juego', exact: true });
        await start.click();
        const keep = page.getByRole('button', { name: /^Seguir en el paso 06/ });
        await expect(keep).toBeVisible();
        await snap(page, testInfo, 'ops-flujo-nueva');
        await page.keyboard.press('Escape');
        await expect(keep).toBeHidden();
        expect(await S(page, 'gameStatus')).toBe('START_MENU');

        await start.click();
        await page.getByRole('button', { name: 'Empezar de cero', exact: true }).click();
        await expect(page.locator('.cine-seq')).toHaveText('SECUENCIA 01');
        expect(await page.evaluate(() => localStorage.getItem('nakasthu_save_v1'))).toBeNull();
        expect(await S(page, 'maxStepReached'), 'los pasos abiertos se conservan').toBe(6);
    });

    test('F6 rejugar un paso viejo no retrocede "Continuar Partida"', async ({ page }) => {
        await bootGame(page, { ...SKIP_TUTORIALS, nakasthu_max_step: '6', nakasthu_save_v1: save(6) });
        await jumpToStep(page, 4);
        await startOperations(page);
        const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('nakasthu_save_v1')).currentStep);
        expect(saved).toBe(6);
    });

    test('F7 atrás del navegador pausa, no saca del juego @responsive', async ({ page }) => {
        await playStep4(page);
        await page.goBack();
        await expect(pauseHeading(page)).toBeVisible();
        await page.goBack();
        await expect(pauseHeading(page)).toBeHidden();
        expect(await S(page, 'gameStatus')).toBe('PLAYING');
        expect(await S(page, 'currentStep')).toBe(4);
    });

    test('F8 el selector de secuencias se cierra con Escape', async ({ page }) => {
        await bootGame(page);
        await page.getByRole('button', { name: 'Selector de Secuencias', exact: true }).click();
        const heading = page.getByRole('heading', { name: 'Selector de Secuencias' });
        await expect(heading).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(heading).toBeHidden();
    });

    test('F9 móvil: la pestaña elegida tras decidir no se cambia sola @responsive', async ({ page }) => {
        await playStep4(page);
        const tabs = page.locator('.mobile-tabs');
        test.skip(!(await tabs.isVisible()), 'solo hay pestañas en pantalla estrecha');
        await page.evaluate(() => window.__SYSTEMS__.bus.emit('DECISION_MADE', { subject: { ...window.state.currentEntity }, action: 'authorize' }));
        await tabs.getByRole('button', { name: 'Sistemas', exact: true }).click();
        await expect.poll(() => page.evaluate(() => Boolean(window.state.currentEntity)), { timeout: 10_000 }).toBe(true);
        await page.evaluate(() => {
            const d = window.__SYSTEMS__.dialogue;
            if (!d.currentDialogue) d.startDialogue(d.pickDialogue(window.state.currentEntity, { keepIdentity: true }), { arrival: true });
        });
        await page.waitForTimeout(400);
        await expect(page.locator('.main-layout-grid')).toHaveAttribute('data-tab', 'sistemas');
        await expect(tabs.getByRole('button', { name: /^Mando/ }).locator('.tab-dot')).toBeVisible();
    });

    test('F10 los tutoriales omitidos se pueden volver a activar', async ({ page }) => {
        await bootGame(page, { ...SKIP_TUTORIALS, nakasthu_coach_done: 'true' });
        await page.getByRole('button', { name: 'Configuración', exact: true }).click();
        await page.getByRole('button', { name: 'Omitidos', exact: true }).click();
        await expect(page.getByRole('button', { name: 'Activos', exact: true })).toBeVisible();
        const keys = await page.evaluate(() => ['nakasthu_skip_tutorials', 'nakasthu_tutorial_seen', 'nakasthu_coach_done'].map((k) => localStorage.getItem(k)));
        expect(keys).toEqual([null, null, null]);
    });

    test('F11 guardar confirma en pantalla @responsive', async ({ page }) => {
        await playStep4(page);
        await openPause(page);
        await page.getByRole('button', { name: 'Guardar Partida', exact: true }).click();
        await expect(page.getByRole('button', { name: 'Guardado · Paso 04' })).toBeVisible();
    });
});
