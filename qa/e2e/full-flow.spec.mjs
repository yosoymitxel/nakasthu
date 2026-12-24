/**
 * E2E · Partida completa en móvil, como un jugador nuevo: del menú al FIN sin saltos de paso.
 * Cinemáticas, monolito, los cuatro turnos (dos del operador y dos de la Orden), la consola de Leina
 * y el epílogo. Deja una captura por paso en el informe para revisarlas a ojo.
 */
import { test, expect, bootGame, SKIP_TUTORIALS, holdMonolith, snap, silenceArrival, playLeinaConsole } from '../support/fixtures.mjs';

const step = (page) => page.evaluate(() => window.state.currentStep);

/** Un sujeto: escaneo pedido (salvo lore) y la sentencia correcta con la tecla, como en teclado físico. */
async function decide(page) {
    const info = await page.evaluate(() => {
        const s = window.state;
        // Con su evento, como al resolverla de verdad: si la avería saltó en la última sentencia, es lo que cierra el turno
        const broken = Object.keys(s.emergencies || {}).filter((t) => s.emergencies[t]);
        s.emergencies = { resonance: false, oxygen: false, energy: false };
        broken.forEach((type) => window.__SYSTEMS__.bus.emit('EMERGENCY_END', { type }));
        const e = s.currentEntity;
        return e && !e._processed ? { lore: Boolean(e.isLoreCore), corrupt: Boolean(e.isCorrupt), need: s.requiredScan, done: e.scannedTypes || [] } : null;
    });
    if (!info) return false;
    await silenceArrival(page).catch(() => {});
    if (!info.lore && info.need && !info.done.includes(info.need)) {
        const key = { THERMAL: '1', NEURAL: '2', NAKARA: '3', BIOMETRIC: '4', RESONANCE: '5' }[info.need];
        await page.keyboard.press(key);
        await expect.poll(() => page.evaluate((n) => window.state.currentEntity?.scannedTypes?.includes(n), info.need), { timeout: 15_000 }).toBe(true);
    }
    const before = await page.evaluate(() => window.state.processedCount);
    const key = info.lore || !info.corrupt ? 'a' : 's';
    // Con la energía agotada la sentencia pide una segunda pulsación ("OTRA VEZ").
    for (let i = 0; i < 3; i++) {
        await silenceArrival(page).catch(() => {});
        await page.keyboard.press(key);
        // Agotado (horas de turno del paso 10): la primera pulsación arma "OTRA VEZ" y hay 2,5 s para confirmar
        if (await page.getByRole('button', { name: /OTRA VEZ/ }).isVisible().catch(() => false)) await page.keyboard.press(key);
        const ok = await expect.poll(() => page.evaluate(() => window.state.processedCount), { timeout: 4_000 }).toBeGreaterThan(before).then(() => true, () => false);
        if (ok) return true;
    }
    // ¿Y con el dedo, como en el móvil? Se prueba el botón en pantalla y se recogen errores y logs de la página
    const logs = [];
    const onLog = (m) => logs.push(`${m.type()}: ${m.text()}`.slice(0, 160));
    const onErr = (e) => logs.push(`pageerror: ${e.message}`.slice(0, 200));
    page.on('console', onLog); page.on('pageerror', onErr);
    const hint = key.toUpperCase();
    await page.locator('button', { has: page.locator('.key-hint', { hasText: new RegExp(`^${hint}$`) }) }).first().click({ timeout: 2_000 }).catch((e) => logs.push(`click: ${e.message.slice(0, 700)}`));
    const tapped = await expect.poll(() => page.evaluate(() => window.state.processedCount), { timeout: 3_000 }).toBeGreaterThan(before).then(() => true, () => false);
    page.off('console', onLog); page.off('pageerror', onErr);
    // 3 s de muestreo: eventos del bus y qué hay bajo el botón de sentencia
    const sample = await page.evaluate(async (hint) => {
        const bus = window.__SYSTEMS__.bus;
        const seen = [];
        const names = ['DIALOGUE_EMITTED', 'AUTHORIZE_REQUEST', 'SACRIFICE_REQUEST', 'DECISION_MADE', 'SCAN_STARTED', 'SCAN_COMPLETED'];
        const subs = names.map(n => { const f = (d) => seen.push(`${n}:${(d?.sender || d?.target || '').toString().slice(0, 20)}`); bus.on(n, f); return [n, f]; });
        const shots = [];
        for (let i = 0; i < 6; i++) {
            const b = [...document.querySelectorAll('button')].find(x => x.querySelector('.key-hint')?.textContent === hint);
            if (b) {
                const r = b.getBoundingClientRect();
                const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
                shots.push(`${b.disabled ? 'off' : 'on'} ${Math.round(r.top)}/${innerHeight} top=${top?.tagName}.${String(top?.className).slice(0, 40)}`);
            } else shots.push('sin botón');
            await new Promise(r => setTimeout(r, 500));
        }
        subs.forEach(([n, f]) => bus.off(n, f));
        return { events: seen.slice(-20), shots };
    }, hint);
    // Lo que un jugador vería en ese momento: pestaña, capas encima, estado del motor y botones de sentencia
    const why = await page.evaluate(() => {
        const s = window.state;
        const e = s.currentEntity;
        return {
            tab: document.querySelector('.main-layout-grid')?.dataset.tab,
            overlays: [...document.querySelectorAll('.modal-overlay, .game-modal-overlay, [role="dialog"]')].map(o => o.textContent.trim().slice(0, 120)),
            modal: s.isModalOpen, paused: s.isPaused, status: s.gameStatus, activeScan: s.activeScan, energy: s.energy,
            entity: e && { id: e.id, processed: e._processed, scans: e.scannedTypes, returned: e.returned },
            processed: s.processedCount, quota: s.quota, need: s.requiredScan,
            dialogue: window.__SYSTEMS__?.dialogue?.currentDialogue?.id || null,
            focus: `${document.activeElement?.tagName}.${document.activeElement?.className || ''}`.slice(0, 80),
            buttons: [...document.querySelectorAll('button')].filter(b => /A|S/.test(b.querySelector('.key-hint')?.textContent || '')).map(b => `${b.textContent.trim().slice(0, 30)}${b.disabled ? ' (off)' : ''}`),
        };
    });
    throw new Error(`Sujeto bloqueado en el paso ${await step(page)}: ${JSON.stringify({ ...info, why, tapped, sample, logs: logs.slice(-25) })}`);
}

/** Avanza lo que haya en pantalla (cinemática, briefing, turno, resumen) hasta salir del paso `n`. */
async function clearStep(page, testInfo, n) {
    const cine = page.locator('.cinematic-screen');
    const modal = page.locator('.game-modal-overlay');
    let shot = false;
    for (let guard = 0; guard < 600 && await step(page) === n; guard++) {
        // Escenas jugables dentro de las cinemáticas: los informes (paso 7) y el buscador de Eidolon (paso 9)
        const reports = page.locator('.reports-interlude');
        if (await reports.isVisible().catch(() => false)) {
            const tag = `flujo-${String(n).padStart(2, '0')}-informes`;
            const seguir = reports.locator('[data-act="seguir"]');
            if (await seguir.isVisible().catch(() => false)) {
                await snap(page, testInfo, `${tag}-veredicto`);
                await seguir.click();
            } else {
                if (await reports.locator('[data-sealed]').textContent() === '0') await snap(page, testInfo, tag);
                const leer = reports.locator('[data-act="leer"]');
                if (await leer.isEnabled().catch(() => false) && /07\//.test(await reports.textContent())) await leer.click();
                await reports.locator('[data-act="sellar"]').click();
            }
            await page.waitForTimeout(150);
            continue;
        }
        const eidolon = page.locator('.eidolon-search');
        if (await eidolon.isVisible().catch(() => false)) {
            await eidolon.locator('[data-suggest]').first().click();
            await expect(eidolon.locator('[data-result]').first()).toBeVisible();
            await snap(page, testInfo, `flujo-${String(n).padStart(2, '0')}-eidolon`);
            await eidolon.locator('[data-act="cerrar"]').click();
            await page.waitForTimeout(150);
            continue;
        }
        if (await cine.isVisible()) {
            if (!shot) { await page.waitForTimeout(600); await snap(page, testInfo, `flujo-${String(n).padStart(2, '0')}-cine`); shot = true; }
            await cine.click({ position: { x: 20, y: 20 } }).catch(() => {});
            await page.waitForTimeout(150);
            continue;
        }
        if (await page.locator('.special-mechanic-container .monolith').isVisible().catch(() => false)) {
            await snap(page, testInfo, `flujo-${String(n).padStart(2, '0')}-monolito`);
            await holdMonolith(page);
            // Al completarse se desvanece: sin esperar, la vuelta siguiente lo veía y lo buscaba ya ido
            await expect(page.locator('.special-mechanic-container')).toBeHidden();
            continue;
        }
        if (await modal.isVisible()) {
            const cont = modal.getByRole('button', { name: 'CONTINUAR' });
            if (await cont.isVisible().catch(() => false)) {
                await snap(page, testInfo, `flujo-${String(n).padStart(2, '0')}-resumen`);
                await cont.click();
                await page.waitForTimeout(300);
                continue;
            }
            const go = modal.getByRole('button', { name: /RECIBIENDO TRANSMISIÓN|INICIAR OPERACIONES/ });
            if (await go.isVisible().catch(() => false)) {
                if (!shot) { await snap(page, testInfo, `flujo-${String(n).padStart(2, '0')}-briefing`); shot = true; }
                await go.click();
                await page.waitForTimeout(450);
                continue;
            }
        }
        const status = await page.evaluate(() => window.state.gameStatus);
        if (status === 'PLAYING' && await decide(page)) {
            const count = await page.evaluate(() => window.state.processedCount);
            if (count === 3) await snap(page, testInfo, `flujo-${String(n).padStart(2, '0')}-turno`);
            continue;
        }
        if (await page.getByRole('heading', { name: 'BASTIÓN COMPROMETIDO' }).isVisible().catch(() => false)) {
            throw new Error(`Derrota inesperada en el paso ${n}`);
        }
        await page.waitForTimeout(250);
    }
    expect(await step(page), `el paso ${n} no termina`).not.toBe(n);
}

test.describe('E2E · partida completa', () => {
    test('menú → 11 pasos → consola de Leina → epílogo → menú, sin atascos ni errores @responsive', async ({ page }, testInfo) => {
        test.skip(testInfo.project.name !== 'mobile', 'Una sola pasada, en móvil');
        test.setTimeout(20 * 60_000);
        await bootGame(page, SKIP_TUTORIALS);
        await page.getByRole('button', { name: 'Iniciar Juego', exact: true }).click();
        await expect.poll(() => step(page)).toBe(1);

        // Averías tal como saltan jugando: la del paso 6 tiene que ser la primera de su turno
        await page.evaluate(() => {
            window.__qaAverias = [];
            window.__SYSTEMS__.bus.on('EMERGENCY_START', ({ type }) => window.__qaAverias.push({ step: window.state.currentStep, type, second: window.state.turnSeconds }));
        });
        const seen = [];
        for (let n = 1; n <= 11; n++) {
            expect(await step(page), 'los pasos van en orden, sin saltarse ninguno').toBe(n);
            seen.push(n);
            if (n >= 7) expect(await page.evaluate(() => window.state.storyPath), `paso ${n} en la ruta de la Orden`).toBe(1);
            if (n === 11) {
                await snap(page, testInfo, 'flujo-11-preludio');
                await playLeinaConsole(page, 'CERRAR');
                break;
            }
            await clearStep(page, testInfo, n);
            if (n === 6) expect(await page.evaluate(() => window.__qaAverias.find((a) => a.step === 6)), 'La Urgencia empieza con avería').toMatchObject({ type: 'resonance' });
        }
        expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);

        const epi = page.locator('.cinematic-screen');
        await expect(epi.locator('.cine-seq')).toHaveText('SECUENCIA 12');
        await snap(page, testInfo, 'flujo-12-epilogo');
        for (let i = 0; i < 200 && await epi.isVisible(); i++) {
            await epi.click({ position: { x: 20, y: 20 } }).catch(() => {});
            await page.waitForTimeout(150);
        }
        await expect(page.getByRole('heading', { name: 'NAKASTHU' })).toBeVisible();
        await snap(page, testInfo, 'flujo-13-menu-final');
    });
});
