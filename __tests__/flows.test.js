import { describe, it, expect, beforeEach } from 'vitest';
import { bus } from '../src/core/Bus.js';
import { state } from '../src/core/State.js';
import { gameSequencer } from '../src/systems/GameSequencer.js';
import { persistenceManager } from '../src/systems/PersistenceManager.js';

const goTo = (step) => {
    gameSequencer.currentStep = step;
    state.currentStep = step;
    gameSequencer.finalizeStepTransition(step);
};

describe('Flujos de guardado y reinicio (flows.test.js)', () => {
    beforeEach(() => {
        localStorage.clear();
        state.resetState();
        state.gameStatus = 'PLAYING';
    });

    it('el autoguardado avanza pero no retrocede al rejugar un paso viejo', () => {
        goTo(6);
        expect(persistenceManager.loadGame().currentStep).toBe(6);
        goTo(4);
        expect(persistenceManager.loadGame().currentStep).toBe(6);
        goTo(7);
        expect(persistenceManager.loadGame().currentStep).toBe(7);
    });

    it('una partida nueva borra el guardado', () => {
        goTo(6);
        bus.emit('GAME_START');
        expect(persistenceManager.loadGame()).toBeNull();
    });

    it('reiniciar el día desde el resumen reabre el turno y no cobra las horas dos veces', () => {
        const noop = () => {};
        bus.on('STORY_MODAL_OPEN', noop);
        goTo(4);
        const hours = state.shiftHours;
        state.currentEntity = null;
        state.processedCount = state.quota;
        gameSequencer.checkGameStatus();
        expect(state.gameStatus).toBe('LOADING');
        expect(state.shiftHours).toBeGreaterThan(hours);

        gameSequencer.resetLevel();
        bus.emit('STORY_MODAL_CLOSE');
        bus.off('STORY_MODAL_OPEN', noop);
        expect(state.gameStatus).toBe('PLAYING');
        expect(state.currentStep).toBe(4);
        expect(state.processedCount).toBe(0);
        expect(state.shiftHours).toBe(hours);
        expect(state.currentEntity).toBeTruthy();
    });
});
