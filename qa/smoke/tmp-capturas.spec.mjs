import { test, bootGame, advanceCinematic, snap, jumpToStep } from '../support/fixtures.mjs';
for (const [n, size] of [['pc', { width: 1440, height: 900 }], ['movil', { width: 360, height: 740 }]]) {
    test(`capturas ${n}`, async ({ page }, ti) => {
        await page.setViewportSize(size);
        await bootGame(page, { nakasthu_max_step: '11' });
        await jumpToStep(page, 10); await page.waitForTimeout(3500); await snap(page, ti, `cap-${n}-1-preludio`);
        await page.getByRole('button', { name: 'Pausa', exact: true }).click(); await page.waitForTimeout(600); await snap(page, ti, `cap-${n}-2-pausa`);
        await page.getByRole('button', { name: 'Salir al Menú', exact: true }).click();
        await jumpToStep(page, 2); await advanceCinematic(page); await page.waitForTimeout(1500); await snap(page, ti, `cap-${n}-3-monolito`);
        await page.getByRole('button', { name: 'Pausa', exact: true }).click();
        await page.getByRole('button', { name: 'Salir al Menú', exact: true }).click();
        await jumpToStep(page, 11); await advanceCinematic(page); await page.waitForTimeout(3000); await snap(page, ti, `cap-${n}-4-leina`);
    });
}
