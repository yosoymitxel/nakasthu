/**
 * GAMELOOP.JS
 * Ciclo de juego (1 tick por segundo).
 * Regla 2.A: Optimizado con Batch Updates para el estado.
 */
import { state } from './State.js';
import { bus } from './Bus.js';
import { MechanicManager } from '../services/MechanicManager.js';
import { CONFIG } from '../data/gameConfig.js';
import { PATH_CONFIGS } from '../data/pathConfigs.js';
import { STEPS_CONFIG } from '../data/stepsConfig.js';
import { extraction } from '../systems/Extraction.js';
import { evaluateSystemStatus, calculateNextOrbitalState } from '../utils/systemUtils.js';
import { isCoachActive } from '../utils/coach.js';

// Segundos de calma tras resolver una emergencia antes de que vuelva la misma
const EMERGENCY_COOLDOWN_MS = 25000;
// Segundos de turno antes de la avería inicial del paso, si la tiene
const OPENING_DELAY_S = 2;

class GameLoop {
    constructor() {
        this.interval = null;
        this.emergencyEndedAt = {};
        bus.on('EMERGENCY_END', ({ type }) => { this.emergencyEndedAt[type] = Date.now(); });
        this.tickRate = 1000;
        this.lastEnergyWarning = false;
        this.lastStabilityWarning = false;
    }

    start() {
        if (this.interval) return;

        // Inicializar primer sujeto
        if (!state.currentEntity) {
            state.nextSubject();
        }

        this.interval = setInterval(() => this.tick(), this.tickRate);
        console.log("%c[GAMELOOP] Inyectando pulso vital...", "color: #FF8C00; font-weight: bold;");
    }

    stop() {
        clearInterval(this.interval);
        this.interval = null;
    }

    checkSystemFailure() {
        // En el tutorial no se puede perder por recursos
        if (state.isTutorialActive) return;

        const status = evaluateSystemStatus(state, CONFIG);

        if (status.failed) {
            const runStats = state.runStats || { processed: 0, errors: 0 };
            state.gameStatus = 'GAME_OVER';
            
            bus.emit('SYSTEM_FAILURE', {
                reason: status.reason,
                details: status.details,
                stats: {
                    processed: runStats.processed,
                    errors: runStats.errors,
                    energy: state.energy,
                    stability: state.stability,
                    maxErrors: state.maxErrors || CONFIG.MAX_JUDGMENT_ERRORS
                }
            });
        }
    }

    handleWarnings() {
        const pathConfig = PATH_CONFIGS[state.storyPath || 0];
        const thresholds = pathConfig.thresholds;
        
        // Energía
        if (state.energy < thresholds.energyWarning && !this.lastEnergyWarning) {
            bus.emit('TERMINAL_PRINT', { 
                text: pathConfig.emergencies.energy.warning, 
                type: 'SYSTEM' 
            });
            this.lastEnergyWarning = true;
        } else if (state.energy >= thresholds.energyWarning) {
            this.lastEnergyWarning = false;
        }

        // Estabilidad
        if (state.stability < thresholds.stabilityWarning && !this.lastStabilityWarning) {
            bus.emit('TERMINAL_PRINT', { 
                text: pathConfig.emergencies.stability.warning, 
                type: 'SYSTEM' 
            });
            this.lastStabilityWarning = true;
        } else if (state.stability >= thresholds.stabilityWarning) {
            this.lastStabilityWarning = false;
        }
    }

    checkEmergencies() {
        // No hay emergencias durante diálogos o cinemáticas
        if (state.isModalOpen || state.activeDialogue) return;
        // La guía del primer turno ya trae su propia avería enseñada: sin sorpresas al azar encima
        if (isCoachActive()) return;
        // Con la cuota cumplida solo queda cerrar el turno: una avería nueva lo bloquearía
        if (!STEPS_CONFIG[state.currentStep]?.meta?.infinite && state.processedCount >= state.quota) return;

        // Respiro tras resolver una: el recurso sigue bajo y la misma avería volvía al segundo
        const now = Date.now();
        const cooling = (type) => now - (this.emergencyEndedAt?.[type] || 0) < EMERGENCY_COOLDOWN_MS;

        const pathConfig = PATH_CONFIGS[state.storyPath || 0];

        // Avería con la que empieza el turno (paso 6, «La Urgencia»): una vez, con la consola ya a la vista
        const opening = state.openingEmergency;
        if (opening && (state.turnSeconds || 0) >= OPENING_DELAY_S) {
            state.openingEmergency = null;
            if (state.emergencies[opening]) return;
            bus.emit('EMERGENCY_START', { type: opening });
            bus.emit('TERMINAL_PRINT', { text: pathConfig.emergencies[opening].alert, type: 'ERROR' });
            return;
        }

        const thresholds = pathConfig.thresholds;
        const CHANCE = thresholds.emergencyChance;

        // 1. Resonancia (Si estabilidad < threshold)
        if (!state.emergencies.resonance && !cooling('resonance') && state.stability < thresholds.resonanceEmergency) {
            if (Math.random() < CHANCE) {
                bus.emit('EMERGENCY_START', { type: 'resonance' });
                bus.emit('TERMINAL_PRINT', { 
                    text: pathConfig.emergencies.resonance.alert, 
                    type: 'ERROR' 
                });
            }
        }

        // 2. Oxígeno (Si energía < threshold)
        if (!state.emergencies.oxygen && !cooling('oxygen') && state.energy < thresholds.oxygenEmergency) {
            if (Math.random() < CHANCE) {
                bus.emit('EMERGENCY_START', { type: 'oxygen' });
                bus.emit('TERMINAL_PRINT', { 
                    text: pathConfig.emergencies.oxygen.alert, 
                    type: 'ERROR' 
                });
            }
        }

        // 0. Avería espontánea: con los recursos sanos también hay crisis que atender
        // (y nunca antes de la avería inicial: el paso 6 empezaba a veces con dos juntas)
        const quiet = !state.openingEmergency && !Object.values(state.emergencies).some(Boolean);
        // Arranca suave en el primer turno jugable (paso 4) y llega al máximo en el 8
        const ramp = Math.min(1, ((state.currentStep || 1) - 3) / 5);
        if (quiet && ramp > 0 && Math.random() < thresholds.spontaneousEmergencyChance * ramp) {
            const type = ['resonance', 'oxygen', 'energy'][Math.floor(Math.random() * 3)];
            if (cooling(type)) return;
            bus.emit('EMERGENCY_START', { type });
            bus.emit('TERMINAL_PRINT', { text: pathConfig.emergencies[type].alert, type: 'ERROR' });
            return;
        }

        // 3. Energía (Si energía < threshold)
        if (!state.emergencies.energy && !cooling('energy') && state.energy < thresholds.energyEmergency) {
            if (Math.random() < CHANCE) {
                bus.emit('EMERGENCY_START', { type: 'energy' });
                bus.emit('TERMINAL_PRINT', { 
                    text: pathConfig.emergencies.energy.alert, 
                    type: 'ERROR' 
                });
            }
        }
    }

    updateOrbitalCycle() {
        const nextState = calculateNextOrbitalState(state, CONFIG);
        
        state.mode = nextState.mode;
        state.phase = nextState.phase;
        state.worldTime = nextState.worldTime;
        state.orbitalCycle = nextState.orbitalCycle;
        state.eclipseTimer = nextState.eclipseTimer;

        if (nextState.triggerAlert) {
            bus.emit('TERMINAL_PRINT', { text: '[CRITICAL] Iniciando ciclo de ECLIPSE. Interferencia orbital detectada.', type: 'SYSTEM' });
            bus.emit('ECLIPSE_START');
        }
    }

    tick() {
        if (state.isPaused || state.isModalOpen || state.focusMode) return;
        if (state.gameStatus !== 'PLAYING' && state.gameStatus !== 'MECHANIC') return;

        state.startBatch();

        // 1. Verificar fallos y alertas
        if (state.gameStatus === 'PLAYING' && !state.isTutorialActive) {
            this.checkSystemFailure();
            this.handleWarnings();
            this.checkEmergencies();
        }

        // 2. Actualizar mecánicas activas
        MechanicManager.updateResonance({ tick: true });

        // 3. Si estamos en tutorial o mecánica pura, saltar drenaje de vitales
        if (state.gameStatus === 'MECHANIC' || state.isTutorialActive) {
            state.endBatch();
            return;
        }

        // 4. Ciclo Orbital (en pausa durante la guía del primer turno: el eclipse ahí solo confunde)
        if (!isCoachActive()) this.updateOrbitalCycle();

        // 5. Drenaje de vitales
        // Paso 6, «La Urgencia»: `timeMultiplier` acelera el gasto
        const urgency = STEPS_CONFIG[state.currentStep]?.meta?.timeMultiplier || 1;
        // Primer turno guiado: gasto a la mitad para aprender sin reloj encima
        const coachEase = isCoachActive() ? 0.5 : 1;
        const energyDrain = (state.mode === 'ECLIPSE' ? CONFIG.ENERGY.ECLIPSE_DRAIN : CONFIG.ENERGY.TICK_DRAIN) * urgency * coachEase;
        state.energy = Math.max(0, state.energy - energyDrain);
        state.turnSeconds = (state.turnSeconds || 0) + this.tickRate / 1000;

        // 6. Pozo de extracción: residuo pasivo y su carga sobre la estabilidad
        extraction.tick(this.tickRate / 1000);

        const thresholds = PATH_CONFIGS[state.storyPath || 0].thresholds;
        if (!state.purgeActive && !state.o2Stabilized) {
            state.oxygen = Math.max(0, state.oxygen - (thresholds.oxygenDrain || CONFIG.SYSTEM.OXYGEN_DRAIN));
        }

        state.endBatch();
        bus.emit('TICK', { time: state.worldTime });
    }
}

export const gameLoop = new GameLoop();
export const start = () => gameLoop.start();
