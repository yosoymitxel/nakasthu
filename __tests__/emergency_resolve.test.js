/**
 * Averías que bloqueaban el final del turno (reporte en Xiaomi, paso 6 con Kamin al final).
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { state } from '../src/core/State.js';
import { bus } from '../src/core/Bus.js';
import { gameLoop } from '../src/core/GameLoop.js';
import { gameSequencer } from '../src/systems/GameSequencer.js';

const starts = [];
const onStart = ({ type }) => starts.push(type);

describe('Emergencias y cierre de turno', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        state.resetState();
        state.currentStep = 6;
        state.gameStatus = 'PLAYING';
        state.isModalOpen = false;
        state.activeDialogue = null;
        state.currentEntity = null;
        state.quota = 7;
        starts.length = 0;
        gameLoop.emergencyEndedAt = {};
        bus.on('EMERGENCY_START', onStart);
    });
    afterEach(() => {
        bus.off('EMERGENCY_START', onStart);
        vi.restoreAllMocks();
        vi.useRealTimers();
    });

    it('al resolver la última emergencia con la cuota cumplida, el turno se cierra', () => {
        state.processedCount = 7;
        const check = vi.spyOn(gameSequencer, 'checkGameStatus').mockImplementation(() => {});
        state.emergencies = { resonance: false, oxygen: false, energy: false };
        bus.emit('EMERGENCY_END', { type: 'energy' });
        vi.runAllTimers();
        expect(check).toHaveBeenCalled();
    });

    it('con la cuota cumplida no nacen averías nuevas', () => {
        state.processedCount = 7;
        state.energy = 5;
        state.stability = 5;
        vi.spyOn(Math, 'random').mockReturnValue(0);
        gameLoop.checkEmergencies();
        expect(starts).toEqual([]);
    });

    it('la misma avería no vuelve justo después de resolverla', () => {
        state.processedCount = 2;
        state.energy = 5;
        state.stability = 90;
        vi.spyOn(Math, 'random').mockReturnValue(0);
        bus.emit('EMERGENCY_END', { type: 'oxygen' });
        bus.emit('EMERGENCY_END', { type: 'energy' });
        bus.emit('EMERGENCY_END', { type: 'resonance' });
        gameLoop.checkEmergencies();
        expect(starts).toEqual([]);
        vi.setSystemTime(Date.now() + 30000);
        gameLoop.checkEmergencies();
        expect(starts.length).toBeGreaterThan(0);
    });

    it('el paso 6 empieza con su avería: una sola vez y cuando nadie habla', () => {
        vi.spyOn(Math, 'random').mockReturnValue(0.99); // sin averías al azar
        state.processedCount = 0;
        state.openingEmergency = 'resonance';
        state.turnSeconds = 1;
        gameLoop.checkEmergencies();
        expect(starts).toEqual([]);
        state.turnSeconds = 2;
        state.activeDialogue = { id: 'X', options: [] };
        gameLoop.checkEmergencies();
        expect(starts).toEqual([]);
        state.activeDialogue = null;
        gameLoop.checkEmergencies();
        gameLoop.checkEmergencies();
        expect(starts).toEqual(['resonance']);
    });

    it('ninguna avería al azar se adelanta a la inicial del paso 6', () => {
        vi.spyOn(Math, 'random').mockReturnValue(0); // el azar diría que sí
        state.currentStep = 6;
        state.processedCount = 0;
        state.openingEmergency = 'resonance';
        state.turnSeconds = 1;
        gameLoop.checkEmergencies();
        expect(starts).toEqual([]);
        state.turnSeconds = 2;
        gameLoop.checkEmergencies();
        expect(starts).toEqual(['resonance']);
    });

    it('la avería inicial se arma al llegar al paso 6 y al reiniciarlo, y en ningún otro turno', () => {
        gameSequencer.finalizeStepTransition(4);
        expect(state.openingEmergency).toBeNull();
        gameSequencer.finalizeStepTransition(6);
        expect(state.openingEmergency).toBe('resonance');
        state.openingEmergency = null;
        gameSequencer.resetLevel();
        expect(state.openingEmergency).toBe('resonance');
    });
});
