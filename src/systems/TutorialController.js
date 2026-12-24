/**
 * TUTORIALCONTROLLER.JS
 * Sistema modular de tutoriales basado en ModuleRegistry.
 * Regla 2.A: Vanilla JS.
 */
import { bus } from '../core/Bus.js';
import { state } from '../core/State.js';
import { MODULES, localizeTutorialText } from './ModuleRegistry.js';

// Definición del contenido de tutoriales por módulo (Ruta Técnica)
const TUTORIAL_CONTENT = {
    [MODULES.BIOSCAN?.tutorial || 'TUTO_BIOSCAN']: {
        title: 'MÓDULO DESBLOQUEADO: BIOSCAN',
        steps: [
            "Localice el [[MOD-01]] a su izquierda. Este es su ojo principal en el Bastión.",
            "Realice un ESCANEO TÉRMICO para identificar la firma de calor del sujeto.",
            "Compare los resultados con los parámetros biológicos estándar (36.5°C - 37.5°C)."
        ]
    },
    [MODULES.ANALYTICS?.tutorial || 'TUTO_ANALYTICS']: {
        title: 'MÓDULO DESBLOQUEADO: ANALYTICS',
        steps: [
            "Observe el [[MOD-02]] superior. El Motor Analítico procesa los datos crudos.",
            "Detecte anomalías en la sincronización neural. Valores bajos indican inestabilidad o desincronización.",
            "Use estos datos para juzgar la legitimidad de la solicitud de ingreso."
        ]
    },
    [MODULES.RESONANCE?.tutorial || 'TUTO_RESONANCE']: {
        title: 'MÓDULO DESBLOQUEADO: CONSOLA DE EMERGENCIA',
        steps: [
            "El [[MOD-06]] es un sistema tri-modular de respuesta ante crisis críticas.",
            "RESONANCIA: Sincronice frecuencia y fase (>90%) para estabilizar el enlace neural.",
            "OXÍGENO: Siga la secuencia de válvulas (V-1 a V-4) para detener la asfixia del personal.",
            "ENERGÍA: Trace un camino continuo en el Nexo de Energía para restaurar el suministro."
        ]
    },
    [MODULES.OPERATIONS?.tutorial || 'TUTO_OPERATIONS']: {
        title: 'PROTOCOLO: OPERACIONES',
        steps: [
            "Use el [[MOD-04]] central para emitir el juicio final.",
            "[AUTORIZAR]: Permite el ingreso al Bastión. Consume estabilidad si hay error.",
            "[SACRIFICAR]: Elimina la amenaza. Restaura estabilidad, pero tiene coste moral."
        ]
    },
    [MODULES.LORE_ARCHIVE?.tutorial || 'TUTO_LORE']: {
        title: 'ACCESO: ARCHIVO LORE',
        steps: [
            "El Archivo de Datos guarda la memoria recuperada de Zhyr.",
            "Lo que cuentan los sujetos al interrogarlos desbloquea entradas nuevas.",
            "Cada entrada que desbloquee abre comandos nuevos."
        ]
    },
    [MODULES.QUOTA_TRACKER?.tutorial || 'TUTO_QUOTA']: {
        title: 'PROTOCOLO: CUOTAS',
        steps: [
            "El Bastión exige resultados. Cada ciclo tiene un objetivo de producción.",
            "Complete el procesamiento de sujetos válidos para cumplir la cuota.",
            "Fallar la cuota dos veces seguidas atrae la atención de Kamin."
        ]
    },
    [MODULES.UNREST_METER?.tutorial || 'TUTO_UNREST']: {
        title: 'ALERTA: DISTURBIOS CIVILES',
        steps: [
            "El descontento en los sectores bajos ha alcanzado niveles críticos.",
            "El Medidor de Disturbios rastrea la tensión social. Rechazos injustificados aumentan la tensión.",
            "Si el nivel llega a CRÍTICO, ocurrirán sabotajes automáticos."
        ]
    },
    [MODULES.FACTION_SYSTEM?.tutorial || 'TUTO_FACTION']: {
        title: 'ANÁLISIS: FACCIONES',
        steps: [
            "La sociedad se divide. 'Orden' (Técnicos) vs 'Caos' (Devotos).",
            "Sus decisiones alimentan una de estas fuerzas. El equilibrio es frágil.",
            "Visualice el dominio ideológico en el nuevo panel. Desbloqueará opciones únicas."
        ]
    },
    [MODULES.TERMINAL?.tutorial || 'TUTO_TERMINAL']: {
        title: 'ACCESO: TERMINAL DE COMANDOS',
        steps: [
            "El [[MOD-09]] permite una intervención directa en los sistemas de Zhyr.",
            "Use los botones de atajo o escriba comandos. «help» muestra la lista completa.",
            "Algunas funciones críticas requieren autorización previa o estados de emergencia."
        ]
    },
    [MODULES.PORTAL_MONITOR?.tutorial || 'TUTO_PORTAL']: {
        title: 'ALERTA: INESTABILIDAD DIMENSIONAL',
        steps: [
            "El Portal se debilita. La exposición constante a sujetos anómalos corroe la realidad.",
            "Supervise el Monitor de Flujo. Si baja del 30%, ocurrirán fugas de vacío.",
            "Debe invertir recursos para ESTABILIZAR el portal manualmente si decae demasiado."
        ]
    }
};

// Definición del contenido de tutoriales por módulo (Ruta Sectaria)
const TUTORIAL_CONTENT_SECTARIAN = {
    [MODULES.BIOSCAN?.tutorial || 'TUTO_BIOSCAN']: {
        title: 'REVELACIÓN: ALTAR DE EXAMEN',
        steps: [
            "Observe el [[MOD-01]]. Aquí se lee la esencia, no la carne.",
            "Realice una LECTURA DE AURA para identificar la vibración del sujeto.",
            "Busque la sintonía. Solo los puros de espíritu heredan el Bastión."
        ]
    },
    [MODULES.ANALYTICS?.tutorial || 'TUTO_ANALYTICS']: {
        title: 'REVELACIÓN: EMANACIONES DEL ALMA',
        steps: [
            "El [[MOD-02]] superior traduce los susurros del vacío.",
            "Mida la Corrupción del Alma. Un alma manchada por la duda es un riesgo para la Comunión.",
            "Use estas visiones para decidir quién merece la iluminación."
        ]
    },
    [MODULES.RESONANCE?.tutorial || 'TUTO_RESONANCE']: {
        title: 'REVELACIÓN: ALTAR DE CRISIS',
        steps: [
            "El [[MOD-06]] es el nexo donde la fe se pone a prueba ante el colapso.",
            "SINCRO-FE: Alinee su alma con el Aitor (>90%) para sanar la estabilidad.",
            "INVOCAR_ALIENTO: Repita el ritual de válvulas para devolver el aire a los elegidos.",
            "CANAL_DE_ALMAS: Restablezca el flujo de esencia a través del Nexo Sagrado."
        ]
    },
    [MODULES.OPERATIONS?.tutorial || 'TUTO_OPERATIONS']: {
        title: 'RITUAL: CONSAGRACIÓN',
        steps: [
            "El [[MOD-04]] es su altar de juicio. El destino de las almas está en sus manos.",
            "[CONSAGRAR]: Recibe al adepto en nuestra fe. Fortalece la comunión.",
            "[PURGAR]: Libera al impuro de su carga física. El Aitor requiere sacrificios."
        ]
    },
    [MODULES.QUOTA_TRACKER?.tutorial || 'TUTO_QUOTA']: {
        title: 'RITUAL: LA COSECHA',
        steps: [
            "El Aitor exige una cuota de almas para mantener el Velo.",
            "Complete la cosecha de adeptos para asegurar nuestra supervivencia espiritual.",
            "Si la cosecha falla, el Velo se rasgará. Y el vacío entrará."
        ]
    },
    [MODULES.TERMINAL?.tutorial || 'TUTO_TERMINAL']: {
        title: 'REVELACIÓN: SUSURROS DEL VACÍO',
        steps: [
            "El [[MOD-09]] es su canal directo con la voz del Aitor.",
            "Escuche los susurros y responda. Use el lenguaje sagrado para intervenir en la realidad.",
            "Ciertos rituales de comando solo pueden ser ejecutados en estados de éxtasis o crisis."
        ]
    },
    [MODULES.UNREST_METER?.tutorial || 'TUTO_UNREST']: {
        title: 'ALERTA: AGITACIÓN HERÉTICA',
        steps: [
            "Los no creyentes se agitan en las sombras del Bastión.",
            "El Monitor de Agitación mide el riesgo de Cisma. Las purgas injustas alimentan la herejía.",
            "Si la agitación desborda, los infieles sabotearán nuestros sistemas sagrados."
        ]
    },
    [MODULES.FACTION_SYSTEM?.tutorial || 'TUTO_FACTION']: {
        title: 'VISIÓN: SINTONÍA DEL ALMA',
        steps: [
            "El mundo se divide entre el Dogma y el Éxtasis.",
            "Sus actos inclinan la balanza del destino. Busque la sintonía con el Aitor.",
            "Observe el Panel de Comunión. El dominio de nuestra fe desbloqueará milagros técnicos."
        ]
    },
    [MODULES.PORTAL_MONITOR?.tutorial || 'TUTO_PORTAL']: {
        title: 'ALERTA: DEBILIDAD DEL VELO',
        steps: [
            "El Velo entre mundos se desgarra. La presencia del Aitor exige un conducto estable.",
            "Vigile la Estabilidad del Velo. Si decae, las sombras del vacío se filtrarán.",
            "Debe realizar oraciones de estabilización (recursos) si el Velo empieza a rasgarse."
        ]
    }
};

import { storageGet, storageSet, storageRemove } from '../utils/storage.js';

// Guía en vivo del primer turno jugable: vive en utils/coach.js para que el motor la use sin ciclos
export { COACH_STEP, COACH_KEY, isCoachActive } from '../utils/coach.js';
import { COACH_KEY, isCoachActive } from '../utils/coach.js';

class TutorialController {
    constructor() {
        this.activeTutorialId = null;
        this.currentStepIndex = 0;
        this.isModalOpen = false;
        this.proposalQueue = []; // Cola para tutoriales pendientes
        this.init();
    }

    init() {
        // Escuchar desbloqueo de módulos
        bus.on('MODULE_UNLOCKED', (data) => {
            const hasContent = TUTORIAL_CONTENT[data.tutorialId] || TUTORIAL_CONTENT_SECTARIAN[data.tutorialId];
            if (data.tutorialId && hasContent) {
                this.proposeTutorial(data.id, data.name, data.tutorialId);
            }
        });

        // Escuchar cambios de estado para procesar la cola
        bus.on('STATE_CHANGE:gameStatus', (status) => {
            console.log(`[TUTORIAL] Game status changed to: ${status}. Checking queue...`);
            if (status === 'PLAYING') {
                // Pequeño delay para dejar que la UI se asiente tras una cinemática
                setTimeout(() => this.checkQueue(), 200);
            }
        });

        // Escuchar cuando termina una cinemática explícitamente
        bus.on('CINEMATIC_END', () => {
            console.log(`[TUTORIAL] Cinematic ended. Checking queue...`);
            setTimeout(() => this.checkQueue(), 100);
        });

        // Hacer lo que pide el paso también lo da por visto: escanear avanza el tutorial del escáner
        bus.on('SCAN_COMPLETED', () => {
            if (this.activeTutorialId === MODULES.BIOSCAN?.tutorial && this.currentStepIndex === 1) this.nextStep();
        });

        // La guía en vivo termina tras dos sentencias del primer turno.
        this.coachDecisions = 0;
        bus.on('DECISION_MADE', () => {
            if (!isCoachActive()) return;
            if (++this.coachDecisions !== 2) return;
            // Cierre de la inducción: una emergencia guiada antes de soltar al operador
            this.coachEmergency = true;
            bus.emit('EMERGENCY_START', { type: 'oxygen' });
            bus.emit('COACH_EMERGENCY');
            bus.emit('UI_FOCUS_AREA', { area: 'C_FOOTER', color: '#ef4444' });
        });
        bus.on('EMERGENCY_END', ({ type }) => {
            if (!this.coachEmergency || type !== 'oxygen') return;
            this.coachEmergency = false;
            storageSet(COACH_KEY, 'true');
            bus.emit('COACH_DONE');
            setTimeout(() => this.checkQueue(), 1500);
            bus.emit('TERMINAL_PRINT', { text: '>>> INDUCCIÓN COMPLETADA. EL BASTIÓN ES SUYO, OPERADOR.', type: 'SUCCESS' });
        });

        // Avance manual desde el modal
        bus.on('TUTORIAL_CONTINUE', () => {
            this.nextStep();
        });

        // Cierre de modal genérico
        bus.on('UI_MODAL_CLOSE', () => {
            this.isModalOpen = false;
            // Al cerrar cualquier modal, ver si hay algo en cola
            setTimeout(() => this.checkQueue(), 100);
        });

        // Escuchar cierre de modal de historia (Briefing/Summary) para procesar la cola
        bus.on('STORY_MODAL_CLOSE', () => {
            console.log(`[TUTORIAL] Story modal closed. Checking queue...`);
            this.isModalOpen = false;
            // Solo procesar si estamos en juego
            if (state.gameStatus === 'PLAYING') {
                setTimeout(() => this.checkQueue(), 200);
            }
        });

        // Omitir todo el tutorial (reutilizando lógica de Mod-08)
        bus.on('TUTORIAL_SKIP_ALL', () => {
            console.log('[TUTORIAL] Skipping all pending tutorials.');
            storageSet('nakasthu_skip_tutorials', 'true');
            storageSet('nakasthu_tutorial_seen', 'true');
            
            this.proposalQueue = []; // Limpiar cola
            this.cancelActiveTutorial(); // Cancelar el actual
            
            // Actualizar estado global para que otros módulos se enteren
            state.startBatch();
            state.isTutorialActive = false;
            state.tutorialStep = 0;
            state.endBatch();

            bus.emit('TERMINAL_PRINT', {
                text: '>>> PROTOCOLO DE INDUCCIÓN ABORTADO POR EL OPERADOR. CONTROL TOTAL RESTABLECIDO.',
                type: 'SYSTEM'
            });
        });

        // Reset forzado del sistema
        bus.on('SYSTEM_FORCE_RESET', () => {
            this.proposalQueue = []; // Limpiar cola en reset
            this.cancelActiveTutorial();
        });
    }

    /**
     * Verifica si es seguro mostrar un tutorial en este momento.
     * Regla de Oro: Nunca interrumpir cinemáticas o menús.
     */
    isSafeToShow() {
        const isPlaying = state.gameStatus === 'PLAYING';
        const isPaused = state.isPaused;
        const hasActiveModal = state.isModalOpen || this.isModalOpen;
        const isCinematic = state.gameStatus === 'CINEMATIC';
        const isMechanic = state.gameStatus === 'MECHANIC';

        const safe = isPlaying && !isPaused && !hasActiveModal && !isCinematic && !isMechanic;
        
        if (!safe) {
            console.log(`[TUTORIAL] Not safe to show: playing=${isPlaying}, paused=${isPaused}, modal=${hasActiveModal}, cinematic=${isCinematic}, mechanic=${isMechanic}`);
        }
        
        return safe;
    }

    proposeTutorial(moduleId, moduleName, tutorialId) {
        // Si el jugador ha decidido omitir todos los tutoriales, no hacer nada
        if (storageGet('nakasthu_skip_tutorials') === 'true') return;
        // En el primer turno manda la guía en vivo (CoachHint): checkQueue la deja en cola hasta COACH_DONE.

        console.log(`[TUTORIAL] Proponiendo tutorial para ${moduleName} (${tutorialId})`);
        
        // Añadir a la cola si no está ya
        const exists = this.proposalQueue.some(p => p.tutorialId === tutorialId);
        if (!exists) {
            this.proposalQueue.push({ moduleId, moduleName, tutorialId });
        }

        // Intentar procesar inmediatamente
        this.checkQueue();
    }

    checkQueue() {
        if (this.proposalQueue.length === 0) return;
        // Durante la guía del primer turno no se abre nada encima: la cola espera a COACH_DONE.
        if (isCoachActive()) return;
        
        if (this.activeTutorialId) {
            console.log(`[TUTORIAL] Queue blocked by active tutorial: ${this.activeTutorialId}`);
            return;
        }

        if (!this.isSafeToShow()) {
            // Loguear por qué no es seguro para depuración
            this.isSafeToShow(); 
            return;
        }

        // Extraer el siguiente tutorial
        const next = this.proposalQueue.shift();
        // Una propuesta por vez: el resto se resume en una línea en lugar de encadenar ventanas.
        const rest = this.proposalQueue.splice(0);
        if (rest.length) {
            bus.emit('TERMINAL_PRINT', { text: `> Módulos nuevos: ${rest.map(r => r.moduleName).join(', ')}. Usa /help para ver sus instrucciones.`, type: 'INFO' });
        }
        console.log(`[TUTORIAL] Procesando tutorial de la cola: ${next.tutorialId}`);
        this.showProposalModal(next.moduleId, next.moduleName, next.tutorialId);
    }

    showProposalModal(moduleId, moduleName, tutorialId) {
        if (this.isModalOpen) return;
        this.isModalOpen = true;

        console.log(`[TUTORIAL] Mostrando propuesta para ${moduleName}`);

        // El motor sólo describe la propuesta; la vista (TutorialProposal.js) decide cómo pintarla.
        bus.emit('UI_MODAL_OPEN', {
            title: 'NUEVO SISTEMA DETECTADO',
            kind: 'TUTORIAL_PROPOSAL',
            moduleName,
            onStart: () => {
                bus.emit('UI_MODAL_CLOSE');
                this.isModalOpen = true;
                setTimeout(() => this.startModuleTutorial(tutorialId), 100);
            },
            onSkip: () => {
                bus.emit('UI_MODAL_CLOSE');
                bus.emit('TERMINAL_PRINT', { text: `> Instrucción omitida: ${moduleName}. El manual está en la pausa.`, type: 'INFO' });
            },
            onSkipAll: () => {
                bus.emit('TUTORIAL_SKIP_ALL', {});
                bus.emit('UI_MODAL_CLOSE', {});
            }
        });
    }

    startModuleTutorial(tutorialId) {
        console.log(`[TUTORIAL] Iniciando tutorial: ${tutorialId}`);
        this.activeTutorialId = tutorialId;

        // Sync with global state
        state.isTutorialActive = true;
        state.activeTutorialId = tutorialId;

        // Modal is already open (from proposal) or closed.
        // We need to ensure we overlap correctly.

        // If coming from Proposal, we are 'isModalOpen=true'.
        // We emit STORY_MODAL_OPEN which replaces the current modal.
        this.currentStepIndex = 0;
        this.showCurrentStep();
    }

    endTutorial() {
        console.log(`[TUTORIAL] Completado: ${this.activeTutorialId}`);
        this.activeTutorialId = null;

        // Sync with global state
        state.isTutorialActive = false;
        state.activeTutorialId = null;
        state.tutorialStep = 0;

        this.currentStepIndex = 0;
        this.isModalOpen = false;
        bus.emit('UI_MODAL_CLOSE'); // Asegurar cierre

        // Feedback visual de completado
        bus.emit('TERMINAL_PRINT', {
            text: '>>> INSTRUCCIÓN COMPLETADA.',
            type: 'SUCCESS'
        });
    }

    showCurrentStep() {
        // Seleccionar contenido según la ruta narrativa
        const contentPool = state.storyPath === 1 ? TUTORIAL_CONTENT_SECTARIAN : TUTORIAL_CONTENT;
        const content = contentPool[this.activeTutorialId] || TUTORIAL_CONTENT[this.activeTutorialId];
        
        if (!content) return;

        // Sincronizar estado global para que UI reaccione (Highlights, Unlocks)
        state.tutorialStep = this.currentStepIndex;

        const rawText = content.steps[this.currentStepIndex];
        const stepText = localizeTutorialText(rawText, state.storyPath);
        const title = `${content.title} (${this.currentStepIndex + 1}/${content.steps.length})`;

        this.isModalOpen = true;
        bus.emit('STORY_MODAL_OPEN', {
            mode: 'Briefing', // Reutilizamos el estilo de briefing
            isTutorial: true,
            title: title,
            content: stepText,
            allowClose: false // Obligar a completar o tener botón de "Entendido" que emita TUTORIAL_CONTINUE
        });
    }

    nextStep() {
        const contentPool = state.storyPath === 1 ? TUTORIAL_CONTENT_SECTARIAN : TUTORIAL_CONTENT;
        const content = contentPool[this.activeTutorialId] || TUTORIAL_CONTENT[this.activeTutorialId];
        
        if (!content) return;

        this.currentStepIndex++;
        // Sync here too just in case though showCurrentStep does it
        state.tutorialStep = this.currentStepIndex;

        if (this.currentStepIndex < content.steps.length) {
            // Siguiente paso
            // Pequeño delay visual
            setTimeout(() => this.showCurrentStep(), 300);
        } else {
            // Fin del tutorial
            this.endTutorial();
        }
    }

    // Método para cancelar tutoriales activos forzosamente (ej: al saltar de nivel)
    cancelActiveTutorial() {
        if (!this.activeTutorialId) return;

        console.log(`[TUTORIAL] Cancelando tutorial activo: ${this.activeTutorialId}`);
        this.activeTutorialId = null;
        this.currentStepIndex = 0;
        state.isTutorialActive = false;
        state.activeTutorialId = null;
        state.tutorialStep = 0;
        this.isModalOpen = false;
        bus.emit('UI_MODAL_CLOSE');
    }

    /** Configuración: vuelve a ofrecer las instrucciones y la guía del primer turno. */
    reactivate() {
        ['nakasthu_skip_tutorials', 'nakasthu_tutorial_seen', COACH_KEY].forEach(storageRemove);
        this.coachDecisions = 0;
        state.hasSeenTutorial = false;
    }

    // Reabre la instrucción de un módulo concreto
    replayTutorial(moduleId) {
        const module = Object.values(MODULES).find(m => m.id === moduleId);
        if (module && module.tutorial) {
            this.startModuleTutorial(module.tutorial);
        }
    }
}

export const tutorialController = new TutorialController();
