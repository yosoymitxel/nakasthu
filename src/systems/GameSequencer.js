/**
 * GAMESEQUENCER.JS
 * Máquina de estados para los 12 pasos narrativos de Nakasthu.
 * Regla 2.A: Vanilla JS puro, comunicación via Bus.emit().
 * 
 * Basado en "La piedra y los desaparecidos" - HistoriaCompleta.md
 */
import { bus } from '../core/Bus.js';
import { state } from '../core/State.js';
import { quotaTracker } from './QuotaTracker.js';
import { factionSystem } from './FactionSystem.js';
import { cancelScan } from './Scanner.js';
import { CONFIG } from '../data/gameConfig.js';
import { STEPS_CONFIG } from '../data/stepsConfig.js';
import { MechanicManager } from '../services/MechanicManager.js';
import { calculateJudgmentRecommendation, checkStepMeta } from '../utils/gameplayUtils.js';
import { storageSet } from '../utils/storage.js';
import { persistenceManager } from './PersistenceManager.js';
import { missingList } from './MissingList.js';
import { fatigueTier, fatigueStartEnergy, turnShiftHours, baseShiftHours, siegeNoticeAt, siegeDelay, kaminRegisterNew } from '../utils/pressureUtils.js';
import { exposeDebug } from '../utils/debug.js';

/**
 * Clase GameSequencer - Gestiona la progresión narrativa
 */
// Margen de error proporcional al turno: 3 fallos sobre 15 sujetos (paso 10) exigía un 80% de acierto.
// Con quota infinita se mantiene el mínimo.
export const errorBudget = (quota) => Math.max(CONFIG.MAX_JUDGMENT_ERRORS, Number.isFinite(quota) ? Math.ceil(quota * 0.3) : 0);

class GameSequencer {
    constructor() {
        this.currentStep = 1;
        this.storyPath = 0; // 0: Técnico, 1: Religioso
        this.registerCoreListeners();
    }

    registerCoreListeners() {
        bus.on('STORY_MODAL_CLOSE', () => {
            if (!this.pendingAdvance) return;
            this.pendingAdvance = false;
            this.nextStep();
        });

        bus.on('DECISION_MADE', ({ subject, action }) => {
            console.log(`[SEQUENCER] Decision made: ${action} for subject ${subject.id}. Current Processed: ${state.processedCount}/${state.quota}`);

            // REGLA: Cancelar cualquier escaneo residual al tomar una decisión
            cancelScan();

            state.startBatch();

            // Limpiar sujeto actual INMEDIATAMENTE tras la decisión para evitar duplicados
            // Esto es crítico para evitar el bug de "sacrificios infinitos"
            // NOTA: También se limpia en MechanicManager por seguridad, pero este es el punto central
            state.currentEntity = null;

            // Solo incrementar si NO hemos alcanzado la cuota. 
            if (state.processedCount < state.quota) {
                state.processedCount++;
                console.log(`[SEQUENCER] Cuota incrementada: ${state.processedCount}/${state.quota}`);
            } else {
                console.warn(`[SEQUENCER] Bloqueo de cuota: Intento de exceder ${state.quota}.`);
            }
            if (subject.returned) state.returnedProcessed = (state.returnedProcessed || 0) + 1;

            this.registerSubjectResult(subject, action);
            this.applySiege();
            state.endBatch();
            missingList.record(subject, action);
            // La terminal se limpia con SESSION_TERMINATED, que sale justo después de la decisión
            setTimeout(() => this.printKaminRegister(), 0);

            this.checkGameStatus();
        });

        // Si la última decisión cayó en plena emergencia, el turno quedaba bloqueado para
        // siempre: nada volvía a comprobar la cuota al resolverla.
        bus.on('EMERGENCY_END', () => {
            setTimeout(() => {
                const active = Object.values(state.emergencies || {}).some(Boolean);
                if (!active && state.gameStatus === 'PLAYING' && !state.currentEntity
                    && state.processedCount >= state.quota) {
                    this.checkGameStatus();
                }
            }, 0);
        });
    }

    /**
     * Inicializa el secuenciador sincronizando con State
     */
    init() {
        this.currentStep = state.currentStep || 1;
        this.storyPath = state.storyPath || 0;

        console.log('%c[SEQUENCER] Sistema narrativo inicializado en paso ' + this.currentStep, 'color: #9333ea; font-weight: bold;');

        // Set initial status based on step type
        const initialStepData = this.getCurrentStepData();
        if (initialStepData.config.type === 'cinematic') {
            state.gameStatus = 'CINEMATIC';
        } else if (initialStepData.config.type === 'mechanic') {
            state.gameStatus = 'MECHANIC';
        } else {
            state.gameStatus = 'PLAYING';
        }

        bus.emit('STEP_CHANGE', initialStepData);

        // Inicializar manager de mecánicas para el paso actual
        MechanicManager.init(initialStepData.config);

        // Sincronizar color override si existe en el paso
        if (initialStepData.config.meta?.coreColorOverride) {
            state.coreColorOverride = initialStepData.config.meta.coreColorOverride;
        } else {
            state.coreColorOverride = null;
        }

        // Caso especial: Paso 6 "La Urgencia" - Forzar emergencia inicial
        if (this.currentStep === 6 && state.gameStatus === 'PLAYING') {
            setTimeout(() => {
                if (state.currentStep === 6) {
                    bus.emit('EMERGENCY_START', { type: 'resonance' });
                    bus.emit('TERMINAL_PRINT', {
                        text: '[ALERTA] PASO 6: LA URGENCIA - PROTOCOLO DE RESONANCIA REQUERIDO.',
                        type: 'SYSTEM'
                    });
                }
            }, 2000);
        }
    }

    /**
     * Obtiene la configuración del paso actual
     */
    getCurrentStepData() {
        const config = STEPS_CONFIG[this.currentStep];
        return {
            step: this.currentStep,
            config,
            storyPath: this.storyPath,
            stats: {
                processedCount: state.processedCount,
                judgmentErrors: state.judgmentErrors,
                techniciansRecruited: state.techniciansRecruited,
                devotsRecruited: state.devotsRecruited,
                influenceGathered: state.influenceGathered
            }
        };
    }

    /**
     * Avanza al siguiente paso de la secuencia
     */
    nextStep() {
        if (this.currentStep >= 12) {
            console.log('%c[SEQUENCER] Secuencia completada. Fin del juego.', 'color: #ef4444;');
            state.gameStatus = 'GAME_OVER';
            bus.emit('STORY_FINISHED', {});
            return false;
        }

        const nextStepIdx = this.currentStep + 1;

        // Sincronizar con State
        state.startBatch();

        // Actualizar el paso máximo alcanzado para el selector de niveles
        if (nextStepIdx > (state.maxStepReached || 0)) {
            state.maxStepReached = nextStepIdx;
            storageSet('nakasthu_max_step', nextStepIdx);
        }

        this.finalizeStepTransition(nextStepIdx);
        state.endBatch();
        return true;
    }

    /**
     * Finaliza la transición al nuevo paso (llamado tras decisión de tutorial o directamente)
     */
    finalizeStepTransition(stepIdx) {
        const previousStatus = state.gameStatus;
        this.currentStep = stepIdx;
        const currentConfig = STEPS_CONFIG[this.currentStep];

        // 1. Determinar el nuevo estado del juego ANTES de emitir cambios
        let nextStatus = 'PLAYING';
        if (this.currentStep >= 12 && state.gameStatus === 'GAME_OVER') {
            nextStatus = 'GAME_OVER';
        } else if (currentConfig.type === 'cinematic') {
            nextStatus = 'CINEMATIC';
        } else if (currentConfig.type === 'mechanic') {
            nextStatus = 'MECHANIC';
        }

        // 2. Actualizar estado síncronamente
        state.gameStatus = nextStatus;
        state.currentStep = this.currentStep;

        // Si venimos de una cinemática y ahora estamos en otro estado, avisar al sistema de tutoriales
        if (previousStatus === 'CINEMATIC' && nextStatus !== 'CINEMATIC') {
            bus.emit('CINEMATIC_END');
        }

        // Actualizar el paso máximo alcanzado para el selector de niveles si avanzamos linealmente
        if (this.currentStep > (state.maxStepReached || 0)) {
            state.maxStepReached = this.currentStep;
            storageSet('nakasthu_max_step', this.currentStep);
        }

        // Verificar si hay cambio de acto ANTES de generar stepData
        if (currentConfig.meta?.actChange) {
            this.storyPath = currentConfig.meta.newStoryPath;
            state.storyPath = this.storyPath;
            bus.emit('ACT_CHANGE', { newAct: this.storyPath });
        }

        // Autoguardado al entrar en cada paso: "Continuar Partida" retoma desde aquí.
        // Rejugar un paso viejo desde el selector no lo hace retroceder; una partida nueva borra el guardado (init).
        const savedStep = persistenceManager.loadGame()?.currentStep || 0;
        if (this.currentStep < 12 && this.currentStep >= savedStep) persistenceManager.saveGame(state, { silent: true });

        const stepData = this.getCurrentStepData();

        console.log(`%c[SEQUENCER] Avanzando a paso ${this.currentStep}: ${stepData.config.name} (Status: ${nextStatus})`, 'color: #10b981;');

        // Resetear contadores de progreso para el nuevo nivel
        state.processedCount = 0;
        state.judgmentErrors = 0;
        state.techniciansRecruited = 0;
        state.devotsRecruited = 0;
        state.influenceGathered = 0;
        state.utilidadOculta = 0;
        // Resetear indicadores básicos al cambiar de nivel
        state.energy = CONFIG.ENERGY.INITIAL;
        state.stability = CONFIG.STABILITY.INITIAL;
        state.oxygen = 100;
        state.unrest = 0; // También reiniciar agitación al cambiar de acto/nivel
        // El eclipse tampoco pasa al nivel siguiente (su tinte se confundía con el estado crítico)
        state.mode = 'NORMAL';
        state.phase = 'SOLAR';
        state.eclipseTimer = 0;
        state.orbitalCycle = 0;

        state.worldTime = 0;
        state.quota = currentConfig.subjectCount || currentConfig.quota || CONFIG.DEFAULT_QUOTA;
        state.maxErrors = errorBudget(state.quota);
        state.turnSeconds = 0;
        state.returnedProcessed = 0;
        state.siegeNotices = 0;

        // Las horas de turno no se reinician: el cansancio se cobra al empezar cada turno jugable
        if (currentConfig.type === 'gameplay') this.applyFatigue();

        // Consecuencia del objetivo del turno anterior: se cobra al empezar el siguiente turno jugable.
        if (currentConfig.type === 'gameplay' && this.turnCarry) {
            const { errors = 0, energy = 0, text } = this.turnCarry;
            state.maxErrors += errors;
            state.energy = Math.max(10, Math.min(100, state.energy + energy));
            bus.emit('TERMINAL_PRINT', { text, type: errors > 0 ? 'SUCCESS' : 'ERROR' });
            this.turnCarry = null;
        }

        // Limpiar sujeto actual para que el nuevo nivel empiece de cero
        state.currentEntity = null;
        if (currentConfig.type === 'gameplay') {
            state.nextSubject();
        }

        // Sincronizar QuotaTracker
        quotaTracker.setQuota(state.quota);

        // Actualizar color override
        if (currentConfig.meta?.coreColorOverride) {
            state.coreColorOverride = currentConfig.meta.coreColorOverride;
        } else {
            state.coreColorOverride = null;
        }

        bus.emit('STEP_CHANGE', stepData);

        // Inicializar manager de mecánicas para el nuevo paso
        MechanicManager.init(currentConfig);

        // Mostrar modal de briefing SOLO para gameplay; con preludio, lo abre la vista al terminarlo
        if (stepData.config.type === 'gameplay') {
            state.isModalOpen = true; // Bloqueo preventivo
            if (stepData.config.intro?.length) state.stepIntro = this.currentStep;
            else this.openBriefing();
        }

        if (currentConfig.type === 'gameplay') this.printKaminRegister({ entering: true });
        if (currentConfig.meta?.massAdmission) {
            bus.emit('TERMINAL_PRINT', { text: '[ADMISIÓN EN MASA] Consagrar no gasta energía de la consola.', type: 'SYSTEM' });
        }

        // Emitir evento de cambio de paso para el ModuleRegistry AL FINAL
        // Esto asegura que si se desbloquean módulos con tutoriales, 
        // el sistema ya sepa si hay un modal abierto o si estamos en cinemática.
        bus.emit('STATE_CHANGE:step', this.currentStep);
    }

    /**
     * Reinicia las variables del nivel actual sin retroceder la historia
     */
    resetLevel() {
        const currentConfig = STEPS_CONFIG[this.currentStep];

        // Sincronizar con State
        state.startBatch();
        state.energy = CONFIG.ENERGY.INITIAL;
        state.stability = CONFIG.STABILITY.INITIAL;
        state.oxygen = 100;
        state.worldTime = 0; // FIX: Reiniciar tiempo para limpiar eclipse (Fase 18)
        state.mode = 'NORMAL';
        state.phase = 'SOLAR';
        state.eclipseTimer = 0;
        state.orbitalCycle = 0;
        state.processedCount = 0;
        state.judgmentErrors = 0;
        state.techniciansRecruited = 0;
        state.devotsRecruited = 0;
        state.influenceGathered = 0;
        state.utilidadOculta = 0;
        state.unrest = 0;
        state.faith = 0;
        state.activeScan = null;
        state.quota = currentConfig.subjectCount || CONFIG.DEFAULT_QUOTA;
        state.maxErrors = errorBudget(state.quota);
        state.turnSeconds = 0;
        state.returnedProcessed = 0;
        state.siegeNotices = 0;
        if (currentConfig.type === 'gameplay') state.energy = fatigueStartEnergy(state.shiftHours);

        // Limpiar estados de emergencia
        state.emergencies = {
            resonance: false,
            oxygen: false,
            energy: false
        };
        state.o2Stabilized = false;
        state.currentEntity = null; // Limpiar entidad actual antes de pedir nueva

        // Desde el resumen («Reiniciar día») el turno ya estaba cerrado: se reabre y se deshace lo que cobró el cierre
        if (this.pendingAdvance) {
            state.shiftHours = this.shiftHoursBefore ?? state.shiftHours;
            state.energy = fatigueStartEnergy(state.shiftHours);
            this.turnCarry = null;
            state.gameStatus = 'PLAYING';
        }

        // Sincronizar QuotaTracker
        quotaTracker.setQuota(state.quota);

        state.nextSubject();      // Forzar nuevo sujeto para evitar el mismo
        state.endBatch();

        console.log('%c[SEQUENCER] Nivel reiniciado. Limpieza profunda completada.', 'color: #f59e0b;');
        this.pendingAdvance = false;
        bus.emit('LEVEL_RESET', { step: this.currentStep });
        bus.emit('SYSTEM_LOG', { msg: 'NIVEL_REINICIADO: ESTADOS_NOMINALES' });
    }

    /**
     * Registra el resultado de procesar un sujeto
     */
    registerSubjectResult(subject, action) {
        const { utility, influence, type } = subject;

        state.startBatch();
        state.registerSubjectProcessed();
        if (action === 'authorize') {
            if (type === 'técnico') {
                state.techniciansRecruited++;
                state.utilidadOculta += 10;
                factionSystem.registerAction('ORDEN', 1);
            } else if (type === 'devoto') {
                state.devotsRecruited++;
                state.utilidadOculta -= 5; // Balance narrativo
                factionSystem.registerAction('CAOS', 1);
            }

            if (influence) {
                state.influenceGathered += influence;
            }
        } else if (action === 'sacrifice') {
            bus.emit('ACTION_TAKEN', { action: 'SACRIFICE', subjectId: subject.id });
        }
        state.endBatch();
    }

    /**
     * Verifica el estado global para transiciones o fallos críticos
     */
    checkGameStatus() {
        // Evitar múltiples llamadas simultáneas si ya estamos transicionando
        if (state.gameStatus === 'LOADING' || state.gameStatus === 'CINEMATIC') return;

        console.log(`%c[SEQUENCER] Status Check - Step: ${this.currentStep}, Processed: ${state.processedCount}, Quota: ${state.quota}`, 'color: #3b82f6;');

        // 1. Verificar Fallo Crítico (Errores de Juicio)
        if (state.judgmentErrors >= (state.maxErrors || CONFIG.MAX_JUDGMENT_ERRORS)) {
            console.log('%c[SEQUENCER] Límite de errores alcanzado. FALLO DE SISTEMA.', 'color: #ef4444; font-weight: bold;');
            const maxErrors = state.maxErrors || CONFIG.MAX_JUDGMENT_ERRORS;
            const runStats = state.runStats || { processed: 0, errors: 0 };
            state.gameStatus = 'GAME_OVER';
            bus.emit('SYSTEM_FAILURE', {
                reason: 'EXCESSIVE_ERRORS',
                errors: state.judgmentErrors,
                details: `Protocolo de seguridad activado: se ha alcanzado el límite de ${maxErrors} errores de juicio. El operador ha sido relevado.`,
                stats: {
                    processed: runStats.processed,
                    errors: runStats.errors,
                    energy: state.energy,
                    stability: state.stability,
                    maxErrors
                }
            });
            return;
        }


        // SI HAY UNA EMERGENCIA ACTIVA, NO AVANZAR DE NIVEL
        if (state.emergencies.resonance || state.emergencies.oxygen || state.emergencies.energy) {
            console.warn('[SEQUENCER] Nivel bloqueado por emergencia activa.');
            // REGLA: No pedir más sujetos si ya se alcanzó la cuota, incluso en emergencia (Fix 6/5)
            // IMPORTANTE: Delay para permitir que el batch update complete antes de generar nuevo sujeto
            if (!state.currentEntity && state.processedCount < state.quota) {
                setTimeout(() => {
                    if (state.gameStatus === 'PLAYING' && !state.currentEntity) {
                        state.nextSubject();
                    }
                }, 300); // Más corto que el normal (600ms) para respuesta rápida en emergencias
            }
            return;
        }


        // 2. Verificar si se completó la cuota del nivel
        if (state.processedCount >= state.quota) {
            const config = STEPS_CONFIG[this.currentStep];

            // Si es modo infinito, no avanzamos de paso, pero pedimos siguiente sujeto
            if (config.meta?.infinite) {
                bus.emit('INFINITE_MILESTONE', { count: state.processedCount });
                // Delay para que la UI respire
                setTimeout(() => state.nextSubject(), 500);
                return;
            }

            const metaResults = checkStepMeta(config.meta);
            // El objetivo visible tiene peso: cumplirlo da margen el próximo turno, fallarlo lo cuesta.
            const hasGoal = config.meta?.requiredTechnicians || config.meta?.requiredInfluence;
            if (hasGoal) {
                this.turnCarry = metaResults.success
                    ? { errors: 1, text: '[MANDO] Objetivo cumplido: +1 error tolerado en este turno.' }
                    : { energy: -20, text: '[MANDO] Objetivo incumplido: el turno empieza con −20 de energía.' };
                metaResults.messages.push(metaResults.success ? 'Objetivo cumplido: +1 error tolerado en el próximo turno.' : 'Próximo turno: −20 de energía.');
            }

            const listLine = missingList.turnLine(this.currentStep);
            if (listLine) metaResults.messages.push(listLine);
            if (config.meta?.cameos?.some(c => c.returned)) {
                metaResults.messages.push(`Devueltos: ${state.returnedProcessed || 0}. Describieron un lugar: 0.`);
            }
            metaResults.messages.push(this.closeShift(config));

            if (!metaResults.success) {
                console.log('%c[SEQUENCER] Cuota completada pero metas no alcanzadas.', 'color: #f59e0b;');
                if (metaResults.messages.some(m => m.includes('Influencia'))) {
                    bus.emit('SABOTAGE_TRIGGERED', {});
                }
            } else {
                console.log('%c[SEQUENCER] Cuota completada exitosamente.', 'color: #10b981;');
            }

            // Bloqueo preventivo de estado para evitar múltiples disparos de nextStep
            state.gameStatus = 'LOADING';

            // Con interfaz montada, el turno cierra con su resumen y avanza al continuar
            if (bus.events['STORY_MODAL_OPEN']?.length) {
                this.pendingAdvance = true;
                bus.emit('STORY_MODAL_OPEN', {
                    mode: 'Summary',
                    title: `Turno cerrado: ${config.name}`,
                    content: metaResults.messages.join(' '),
                    bulletin: config.bulletin || null
                });
            } else {
                this.nextStep();
            }
        } else {
            // REGLA: Solo pedir siguiente sujeto si la cuota NO se ha alcanzado
            // Añadimos un pequeño delay para que la UI registre la limpieza del sujeto anterior
            const currentProcessed = state.processedCount; // Capturar para evitar race conditions
            setTimeout(() => {
                // Verificar que seguimos en PLAYING y que no se generó ya un sujeto
                // También verificar que no avanzamos de nivel mientras esperábamos
                if (state.gameStatus === 'PLAYING' &&
                    !state.currentEntity &&
                    state.processedCount === currentProcessed &&
                    state.processedCount < state.quota) {
                    console.log(`[SEQUENCER] Generando siguiente sujeto tras delay (${currentProcessed}/${state.quota})`);
                    state.nextSubject();
                }
            }, siegeDelay(400, STEPS_CONFIG[this.currentStep]?.meta?.siege, state.siegeNotices)); // el cerco acorta la espera
        }
    }

    /**
     * Salta inmediatamente a un paso específico (DevMode / Selector de Nivel)
     */
    jumpToStep(stepIndex) {
        if (!STEPS_CONFIG[stepIndex]) {
            console.error(`[SEQUENCER] Paso inválido: ${stepIndex}`);
            return;
        }

        console.log(`%c[SEQUENCER] >>> JUMPING TO STEP ${stepIndex} <<<`, 'color: #fca5a5; font-weight: bold; background: #450a0a; padding: 4px;');

        // 1. Limpieza total del estado anterior (también la consecuencia pendiente de objetivos)
        this.turnCarry = null;
        state.resetState();
        state.shiftHours = baseShiftHours(stepIndex);

        // 2. Limpieza de tutoriales activos (importar controller o emitir evento)
        // Usamos evento para desacoplar si no tenemos acceso directo, pero como es sistema central...
        // Importamos dinámicamente o asumimos que TutorialController escucha el reset, 
        // pero mejor ser explícito si podemos. 
        // Por ahora confiamos en resetState() que pone isTutorialActive false, 
        // pero TutorialController interno necesita resetearse también.
        // Emitiremos un evento de FORCE_RESET
        bus.emit('SYSTEM_FORCE_RESET');

        // 3. Forzar parámetros del paso
        this.currentStep = stepIndex;
        // Asignación de ruta basada en el bloque narrativo
        // REGLA: El paso 7 ya es parte del cambio de acto (Sectario)
        if (stepIndex < 7) {
            this.storyPath = 0; // Ruta Técnica (Operador)
        } else {
            this.storyPath = 1; // Ruta Religiosa (Sectario)
        }

        // 4. Inicializar transición como si fuera carga limpia
        state.startBatch();
        state.currentStep = stepIndex;
        state.storyPath = this.storyPath;
        state.gameStatus = 'LOADING'; // Temporal para evitar ticks locos
        state.endBatch();

        // Token: si el jugador ya actuó (p.ej. eligió final) o hubo otro salto en estos 100 ms,
        // finalizar aquí lo devolvería al paso de origen y pisaría su decisión.
        const jumpToken = (this._jumpToken = (this._jumpToken || 0) + 1);
        setTimeout(() => {
            if (jumpToken !== this._jumpToken || this.currentStep !== stepIndex) {
                console.warn(`[SEQUENCER] Salto a ${stepIndex} descartado: el estado avanzó durante la transición.`);
                return;
            }
            this.finalizeStepTransition(stepIndex);

            // Forzar cierre de cualquier modal residual
            bus.emit('UI_MODAL_CLOSE');

            console.log(`[SEQUENCER] Salto completado.`);
            bus.emit('SYSTEM_LOG', { msg: `SALTO_SECUENCIA: PASO_${stepIndex} ACTIVADO` });
        }, 100);
    }

    /** Energía inicial según las horas de turno; a partir del primer tramo, se avisa en la terminal. */
    applyFatigue() {
        const hours = state.shiftHours || 0;
        state.energy = fatigueStartEnergy(hours);
        const tier = fatigueTier(hours);
        if (!tier) return;
        const F = CONFIG.FATIGUE;
        bus.emit('TERMINAL_PRINT', {
            type: 'ERROR',
            text: tier === 2
                ? `[TURNO] ${hours} h sin relevo. Energía inicial −${F.TIRED_ENERGY}. Los mensajes tardan el doble y cada decisión pide dos pulsaciones.`
                : `[TURNO] ${hours} h sin relevo. Energía inicial −${F.TIRED_ENERGY}.`
        });
    }

    /** Suma las horas del turno que se cierra y devuelve la línea del resumen. */
    closeShift(config) {
        const before = state.shiftHours || 0;
        this.shiftHoursBefore = before;
        const after = before + turnShiftHours(config.meta, state.turnSeconds);
        state.shiftHours = after;
        const F = CONFIG.FATIGUE;
        const crossed = fatigueTier(after) > fatigueTier(before);
        const next = fatigueTier(after) === 2 ? 'leerás más despacio y cada decisión pedirá dos pulsaciones' : `la energía empezará ${F.TIRED_ENERGY} más abajo`;
        return `Horas de turno: ${after}.${crossed ? ` Desde ahora ${next}.` : ''}`;
    }

    /** El cerco del paso 10: cada `every` sujetos un parte; los primeros alargan la cola. */
    applySiege() {
        const siege = STEPS_CONFIG[this.currentStep]?.meta?.siege;
        const notice = siegeNoticeAt(siege, state.processedCount, state.siegeNotices || 0);
        if (!notice) return;
        state.siegeNotices = notice.index + 1;
        if (notice.grows) {
            const before = errorBudget(state.quota);
            state.quota += 1;
            state.maxErrors += errorBudget(state.quota) - before;
            quotaTracker.setQuota(state.quota);
        }
        bus.emit('DIALOGUE_EMITTED', { sender: 'PARTE DEL CERCO', text: notice.text, type: 'SYSTEM' });
        const quota = state.quota;
        setTimeout(() => bus.emit('TERMINAL_PRINT', { text: `[CERCO] La fila crece: ${quota} en la cola de esta mesa.`, type: 'SYSTEM' }), 0);
    }

    /** Registro: Kamin se escribe solo en la terminal (MOD-08 lo guarda entero). */
    printKaminRegister({ entering = false } = {}) {
        for (const e of kaminRegisterNew(this.currentStep, state.processedCount, { entering })) {
            bus.emit('TERMINAL_PRINT', { text: `[REGISTRO · KAMIN] ${e.technique}. ${e.scene}`, type: 'SYSTEM' });
        }
    }

    /** Briefing del paso jugable actual (también al terminar su preludio). */
    openBriefing() {
        const config = STEPS_CONFIG[this.currentStep];
        state.stepIntro = null;
        state.isModalOpen = true;
        bus.emit('STORY_MODAL_OPEN', {
            mode: 'Briefing',
            title: config.name,
            content: config.briefingText,
            clock: config.clock317 || null
        });
    }

    /**
     * Establece el final elegido
     */
    setEnding(faction) {
        const endings = STEPS_CONFIG[12].meta.endings;
        const endingText = endings[faction].summary;
        const runStats = state.runStats || { processed: 0, errors: 0 };
        // El límite de errores del informe final es de partida, no de nivel
        const maxErrors = Math.max(CONFIG.MAX_JUDGMENT_ERRORS, Math.ceil((runStats.processed || 0) / 5));

        state.startBatch();
        // El epílogo debe seguir la elección del jugador, no la facción dominante
        state.endingFaction = faction;
        // Ya no seteamos GAME_OVER aquí, lo hará nextStep() tras el epílogo
        state.endBatch();

        bus.emit('GAME_ENDING', {
            faction,
            text: endingText,
            stats: {
                techniciansRecruited: state.techniciansRecruited,
                devotsRecruited: state.devotsRecruited,
                influenceGathered: state.influenceGathered,
                processed: runStats.processed,
                errors: runStats.errors,
                energy: state.energy,
                stability: state.stability,
                maxErrors,
                ...state.stats
            }
        });
    }
}

// Singleton export
export const gameSequencer = new GameSequencer();

// Inicializar cuando el juego comienza
bus.on('GAME_START', () => {
    persistenceManager.clearSave();
    gameSequencer.init();
});

// Comandos de desarrollo
exposeDebug('__NAKASTHU_SEQUENCER__', gameSequencer);
