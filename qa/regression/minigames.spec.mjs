/**
 * REGRESIÓN · Minijuegos (docs/flujos.md, tabla M): monolito, resonancia, válvulas, circuito, pozo,
 * informes, buscador de Eidolon y consola de Leina. En PC y en móvil.
 */
import { test, expect, bootGame, SKIP_TUTORIALS, jumpToStep, startOperations, openDock, snap } from '../support/fixtures.mjs';

const S = (page, key) => page.evaluate((k) => window.state[k], key);
const emit = (page, ev, data) => page.evaluate(([e, d]) => window.__SYSTEMS__.bus.emit(e, d), [ev, data]);
const pauseHeading = (page) => page.getByRole('heading', { name: 'SISTEMA EN ESPERA' });
const isMobile = (page) => page.locator('.mobile-tabs').isVisible();
const systems = async (page) => { if (await isMobile(page)) await page.locator('.mobile-tabs').getByRole('button', { name: 'Sistemas', exact: true }).click(); };

async function play(page, step) {
    await bootGame(page, { ...SKIP_TUTORIALS, nakasthu_max_step: '12' });
    await jumpToStep(page, step);
    await startOperations(page);
}

/** Pasa páginas de la cinemática hasta que aparece la escena jugable. */
async function untilScene(page, selector) {
    const scene = page.locator(selector);
    const cine = page.locator('.cinematic-screen');
    for (let i = 0; i < 80 && !(await scene.isVisible()); i++) {
        await cine.click({ position: { x: 20, y: 20 }, timeout: 1_000 }).catch(() => {});
        await page.waitForTimeout(200);
    }
    await expect(scene).toBeVisible();
    return scene;
}

test.describe('REGRESIÓN · minijuegos', () => {
    test('M1 monolito: si se pierde el dedo o la ventana, deja de sincronizar @responsive', async ({ page }, testInfo) => {
        await bootGame(page, { ...SKIP_TUTORIALS, nakasthu_max_step: '12' });
        await jumpToStep(page, 2);
        const box = await untilScene(page, '.special-mechanic-container');
        const mono = box.locator('.monolith');
        const progress = () => page.evaluate(() => parseFloat(document.querySelector('.special-mechanic-container .absolute.inset-y-0.left-0').style.width));
        const touch = await isTouch(page);
        await snap(page, testInfo, 'ops-mini-monolito');
        if (touch) await mono.dispatchEvent('touchstart'); else await page.keyboard.down('Space');
        await expect.poll(progress, { intervals: [50] }).toBeGreaterThan(10);
        if (touch) await mono.dispatchEvent('touchcancel'); else await page.evaluate(() => window.dispatchEvent(new Event('blur')));
        await expect.poll(progress, { timeout: 3_000 }).toBe(0);
        expect(await S(page, 'currentStep')).toBe(2);
    });

    test('M2 resonancia: mover el mando no gasta estabilidad por cada movimiento @responsive', async ({ page }, testInfo) => {
        await play(page, 6);
        await systems(page);
        await emit(page, 'EMERGENCY_START', { type: 'resonance' });
        await page.evaluate(() => { window.state.stability = 60; window.state.targetFrequency = 59; window.state.localFrequency = 5; });
        await snap(page, testInfo, 'ops-mini-averias');
        const dial = page.locator('.em-dial input').first();
        await dial.focus();
        for (let i = 0; i < 80; i++) await page.keyboard.press('ArrowRight');
        expect(await S(page, 'localFrequency')).toBeGreaterThan(10);
        expect(await S(page, 'stability'), 'solo cobra el reloj, no cada movimiento').toBeGreaterThan(58.5);
    });

    test('M3 válvulas: el orden se muestra cuando se está mirando @responsive', async ({ page }) => {
        await play(page, 4);
        const mobile = await isMobile(page);
        await emit(page, 'EMERGENCY_START', { type: 'oxygen' });
        const order = page.locator('.em-order');
        if (mobile) {
            await page.waitForTimeout(3_200); // sigue en Mando
            await page.getByRole('button', { name: /AVERÍA ACTIVA/ }).click();
        } else {
            await page.keyboard.press('Escape');
            await expect(pauseHeading(page)).toBeVisible();
            await page.waitForTimeout(3_200);
            await page.keyboard.press('Escape');
            await expect(pauseHeading(page)).toBeHidden();
        }
        const seen = [];
        for (let i = 0; i < 60 && seen.length < 4; i++) {
            const n = await page.evaluate(() => document.querySelector('.em-order')?.closest('button')?.textContent.match(/V-(\d)/)?.[1]);
            if (n && seen.at(-1) !== n) seen.push(n);
            await page.waitForTimeout(60);
        }
        expect(seen, 'se ve la secuencia entera').toHaveLength(4);
        await expect(order).toHaveCount(0);
        for (const n of seen) await page.getByRole('button', { name: `V-${n}` }).click();
        await expect.poll(() => page.evaluate(() => window.state.emergencies.oxygen)).toBe(false);
    });

    test('M4 circuito: un arrastre rápido no se corta @responsive', async ({ page, context }, testInfo) => {
        await play(page, 4);
        await emit(page, 'EMERGENCY_START', { type: 'energy' });
        await systems(page);
        await expect(page.locator('[data-cell="0"]')).toBeVisible();
        await page.locator('[data-cell="71"]').scrollIntoViewIfNeeded();
        await page.waitForTimeout(700); // el tablero crece al saltar la avería: medir con las celdas ya quietas
        const row = await page.evaluate(() => [0, 1, 2, 3, 4, 5].find((r) => [1, 2, 3].every((c) => !document.querySelector(`[data-cell="${r * 12 + c}"]`).classList.contains('em-burned'))));
        const at = async (c) => { const b = await page.locator(`[data-cell="${row * 12 + c}"]`).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
        const a = await at(0), b = await at(3);
        if (await isTouch(page)) {
            const cdp = await context.newCDPSession(page);
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a] });
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [b] });
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        } else {
            await page.mouse.move(a.x, a.y);
            await page.mouse.down();
            await page.mouse.move(b.x, b.y);
            await page.mouse.up();
        }
        await snap(page, testInfo, 'ops-mini-circuito');
        await expect(page.locator('[data-cell].bg-emerald-600')).toHaveCount(4);
    });

    test('M5 circuito: cada reconexión paga una sola vez', async ({ page }) => {
        await play(page, 6);
        await expect(page.locator('[data-cell="0"]')).toBeVisible();
        const gained = await page.evaluate(async () => {
            const cell = (i) => document.querySelector(`[data-cell="${i}"]`);
            const burned = (i) => cell(i).classList.contains('em-burned');
            const start = [0, 12, 24, 36, 48, 60].find((i) => cell(i).className.includes('bg-emerald-600'));
            const prev = new Map([[start, null]]), queue = [start];
            let end;
            while (queue.length) {
                const i = queue.shift(), c = i % 12;
                if (c === 11) { end = i; break; }
                for (const j of [i - 12, i + 12, c ? i - 1 : -1, i + 1]) if (j >= 0 && j < 72 && !prev.has(j) && !burned(j)) { prev.set(j, i); queue.push(j); }
            }
            const path = [];
            for (let i = end; i !== null; i = prev.get(i)) path.unshift(i);
            window.state.energy = 20;
            const frame = () => new Promise((r) => setTimeout(r, 30));
            for (const i of path.slice(1)) { cell(i).click(); await frame(); }
            cell(end >= 12 ? end - 12 : end + 12).click();
            await frame();
            return window.state.energy - 20;
        });
        expect(gained).toBeGreaterThan(12);
        expect(gained).toBeLessThan(16);
    });

    test('M6 paso 6: la consola de emergencia responde mientras alguien habla @responsive', async ({ page }) => {
        await play(page, 6);
        await page.evaluate(() => window.__SYSTEMS__.dialogue.triggerRandomDialogue());
        await expect.poll(() => S(page, 'focusMode')).toBe(true);
        await systems(page);
        await page.getByRole('button', { name: 'REINICIAR_FLUJO', exact: true }).click();
        await expect(page.getByText('MEMORICE EL ORDEN…')).toBeVisible();
    });

    test('M7 informes: se pueden pausar y el mensajero espera @responsive', async ({ page }, testInfo) => {
        await bootGame(page, { ...SKIP_TUTORIALS, nakasthu_max_step: '12' });
        await jumpToStep(page, 7);
        const scene = await untilScene(page, '.reports-interlude');
        await snap(page, testInfo, 'ops-mini-informes');
        await page.getByRole('button', { name: 'Pausa', exact: true }).click();
        await expect(pauseHeading(page)).toBeVisible();
        const clock = () => scene.getByText(/El mensajero pasa en/).textContent();
        await page.waitForTimeout(300);
        const before = await clock();
        await page.waitForTimeout(2_500);
        expect(await clock(), 'el reloj no corre en pausa').toBe(before);
        await page.keyboard.press('Escape');
        for (let i = 0; i < 12; i++) await scene.locator('[data-act="sellar"]').click();
        await expect(scene.locator('[data-verdict]')).toBeVisible();
    });

    test('M8 buscador de Eidolon: escribir un nombre con «L» no abre el archivo @responsive', async ({ page }, testInfo) => {
        await bootGame(page, { ...SKIP_TUTORIALS, nakasthu_max_step: '12' });
        await jumpToStep(page, 10);
        const scene = await untilScene(page, '.eidolon-search');
        await scene.getByRole('textbox', { name: 'Nombre' }).click();
        await page.keyboard.type('Elara');
        await page.keyboard.press('Enter');
        await expect(scene.locator('[data-result]')).toHaveCount(1);
        await snap(page, testInfo, 'ops-mini-buscador');
        await expect(page.getByRole('button', { name: 'Pausa', exact: true })).toBeVisible();
        await scene.locator('[data-act="cerrar"]').click();
        await expect(scene).toBeHidden();
    });

    test('M9 consola de Leina: comandos y pausa a la vista @responsive', async ({ page }, testInfo) => {
        await bootGame(page, { ...SKIP_TUTORIALS, nakasthu_max_step: '12' });
        await jumpToStep(page, 11);
        const ui = await untilScene(page, '.leina-console');
        await expect(ui.locator('[data-cmd="potencia"]')).toBeEnabled({ timeout: 10_000 });
        await snap(page, testInfo, 'ops-mini-leina');
        await expect(ui.locator('[data-cmd="confirmar"]')).toBeInViewport();
        await ui.locator('[data-cmd="campo"]').click();
        await expect(ui.getByText('ORDEN NO VÁLIDO')).toBeVisible();
        await ui.locator('[data-cmd="potencia"]').click();
        await page.getByRole('button', { name: 'Pausa', exact: true }).click();
        await expect(pauseHeading(page)).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(ui.locator('[data-vortex]')).toHaveText('7,5');
    });

    test('M10 pozo: en pausa no se bombea y mantener Intro no es un clic automático', async ({ page }, testInfo) => {
        await play(page, 6);
        await openDock(page, 'Monitor');
        await page.getByRole('tab', { name: 'Pozo' }).click();
        const pump = page.getByRole('button', { name: 'Bombear el pozo' });
        await pump.click();
        await snap(page, testInfo, 'ops-mini-pozo');
        const total = () => S(page, 'residueTotal');
        const one = await total();
        await page.keyboard.press('Escape');
        await expect(pauseHeading(page)).toBeVisible();
        await page.keyboard.press('Enter');
        expect(await total(), 'en pausa no suma').toBe(one);
        await page.keyboard.press('Escape');
        await pump.focus();
        for (let i = 0; i < 10; i++) await page.keyboard.down('Enter'); // sin soltar: las siguientes son repeticiones
        await page.keyboard.up('Enter');
        expect(await total()).toBeLessThan(one + 2.5);
    });

    test('M12 móvil: el aviso de avería no tapa la sentencia @responsive', async ({ page }, testInfo) => {
        await play(page, 4);
        test.skip(!(await isMobile(page)), 'el aviso solo existe en pantalla estrecha');
        await emit(page, 'EMERGENCY_START', { type: 'energy' });
        const banner = page.getByRole('button', { name: /AVERÍA ACTIVA/ });
        await expect(banner).toBeVisible();
        await snap(page, testInfo, 'ops-mini-aviso');
        const sentence = await page.getByRole('button', { name: /SE REQUIERE ESCANEO/i }).boundingBox();
        const alert = await banner.boundingBox();
        expect(alert.y, 'el aviso va debajo').toBeGreaterThanOrEqual(sentence.y + sentence.height - 1);
        await banner.click();
        await expect(page.locator('[data-cell="0"]')).toBeVisible();
    });

    test('M11 selector de nivel de desarrollo: apagado por defecto y activable @responsive', async ({ page }, testInfo) => {
        await bootGame(page);
        await page.getByRole('button', { name: 'Configuración', exact: true }).click();
        const jump = page.getByRole('button', { name: /^6\. La Urgencia/ });
        await expect(jump).toBeHidden();
        await page.getByRole('button', { name: 'Selector de nivel: apagado' }).click();
        await expect(jump).toBeVisible();
        await snap(page, testInfo, 'ops-mini-selector');
        await page.reload();
        await page.getByRole('button', { name: 'Configuración', exact: true }).click();
        await expect(jump).toBeVisible();
        await page.getByRole('button', { name: 'Selector de nivel: encendido' }).click();
        await expect(jump).toBeHidden();
    });
});

async function isTouch(page) { return page.evaluate(() => matchMedia('(pointer: coarse)').matches); }
