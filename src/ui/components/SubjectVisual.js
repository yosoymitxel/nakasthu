/**
 * SUBJECTVISUAL.JS (MOD-04)
 * Visualización del sujeto en la cámara de contención.
 */
import { html } from '../utils/html.js';
import { useGameState } from '../hooks/useGameState.js';
import { bus } from '../../core/Bus.js';
import { PixelPortrait, morphFor } from './PixelPortrait.js';
import { SubjectCard } from './Verdicts.js';
import { findLoreCharacter } from '../../data/loreCharactersConfig.js';

import { Icon } from '../shared/Icon.js';
const { useState, useEffect } = React;

export const SubjectVisual = () => {
    const subject = useGameState('currentEntity');
    const stability = useGameState('stability');
    const moduleLock = useGameState('moduleLock');
    const storyPath = useGameState('storyPath') || 0;
    const isSectarian = storyPath === 1;

    const [authFlash, setAuthFlash] = useState(false);
    const [sacrificeFlash, setSacrificeFlash] = useState(false);
    const [localFlash, setLocalFlash] = useState(null);
    const [cardOpen, setCardOpen] = useState(false);
    const activeScan = useGameState('activeScan');

    useEffect(() => {
        const onAuth = () => {
            setAuthFlash(true);
            setTimeout(() => setAuthFlash(false), 300);
        };

        const onSacrifice = () => {
            setSacrificeFlash(true);
            setTimeout(() => setSacrificeFlash(false), 300);
        };

        const onFlash = (data) => {
            if (data.target === 'MOD-04') {
                setLocalFlash({ color: data.color, duration: data.duration });
                setTimeout(() => setLocalFlash(null), data.duration || 300);
            }
        };

        bus.on('AUTHORIZE_EFFECT', onAuth);
        bus.on('SACRIFICE_PEAK', onSacrifice);
        bus.on('TRIGGER_FLASH', onFlash);
        return () => {
            bus.off('AUTHORIZE_EFFECT', onAuth);
            bus.off('SACRIFICE_PEAK', onSacrifice);
            bus.off('TRIGGER_FLASH', onFlash);
        };
    }, []);

    const isLocked = moduleLock && moduleLock.subject;
    const isPaused = useGameState('isPaused');
    const mode = useGameState('mode');
    const isEclipse = mode === 'ECLIPSE';

    if (isLocked) {
        return html`
            <div className="flex flex-col items-center justify-center h-full text-red-500 font-mono p-4 text-center border border-red-900/50 bg-red-950/20 overflow-hidden relative">
                <div className="text-2xl mb-2">${html`<${Icon} name="alert" tone=${isSectarian ? 'sect' : 'warn'} />`}</div>
                <div className="text-[12px] font-bold tracking-widest uppercase mb-1">
                    ${isSectarian ? 'VISIÓN OSCURECIDA' : 'VISUALIZER OFFLINE'}
                </div>
                <div className="text-[12px] opacity-70">
                    ${isSectarian ? 'VELO DESGARRADO' : 'NEURAL LINK SEVERED'}
                </div>
                <!-- Efecto de estática -->
                <div className="absolute inset-0 opacity-10 pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/asfalt-dark.png')]"></div>
            </div>
        `;
    }

    if (!subject) return html`
        <div className="flex items-center justify-center h-full italic text-zinc-400 text-[12px]">
            CÁMARA VACÍA
        </div>
    `;

    const { visual, type, id, species } = subject;
    const loreChar = (subject.isLoreCore ? subject.loreCore : findLoreCharacter(id, subject.name)) || null;
    
    // Regla 3: Si es EIDOLON y estabilidad < 40, aplicar filtro de corrupción
    const isCorrupted = species === 'EIDOLON' && stability < 40;

    return html`
        <div 
            className=${`relative h-full w-full overflow-hidden flex flex-col items-center justify-center transition-all duration-700
                ${authFlash ? (isSectarian ? 'bg-purple-900/40 shadow-[0_0_30px_rgba(168,85,247,0.4)]' : 'bg-[#064e3b]') : 
                  sacrificeFlash ? (isSectarian ? 'bg-red-900/40 shadow-[0_0_30px_rgba(239,68,68,0.4)]' : 'bg-[#7f1d1d]') : 
                  (isSectarian ? 'bg-purple-950/5' : 'bg-transparent')} 
                ${isPaused ? 'filter grayscale blur-[1px]' : ''} 
                ${isEclipse || isSectarian ? 'shadow-[inset_0_0_50px_rgba(147,51,234,0.1)]' : ''}`}
            style=${{
                ...(localFlash ? { backgroundColor: localFlash.color, transitionDuration: '75ms' } : {}),
                filter: isEclipse || (isSectarian && stability < 50) ? 'hue-rotate(280deg) brightness(0.9) contrast(1.1)' : 'none'
            }}
        >
            <!-- Scanlines / Grid overlay -->
            <div className=${`absolute inset-0 pointer-events-none z-10 ${isSectarian ? 'bg-[radial-gradient(rgba(147,51,234,0.1)_1px,transparent_1px)] bg-[size:20px_20px] opacity-30' : 'bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.1)_50%)] bg-[length:100%_4px] opacity-20'}`}></div>
            
            <!-- Pause Overlay -->
            ${isPaused && html`
                <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60">
                    <div className=${`border px-2 py-1 bg-black/60 ${isSectarian ? 'border-purple-500/20' : 'border-cyan-500/20'}`}>
                        <span className=${`text-[12px] tracking-[0.4em] animate-pulse ${isSectarian ? 'text-purple-500' : 'text-cyan-500'}`}>
                            ${isSectarian ? 'COMUNIÓN_SUSPENDIDA' : 'PAUSA'}
                        </span>
                    </div>
                </div>
            `}

            ${cardOpen && html`<${SubjectCard} subject=${subject} onClose=${() => setCardOpen(false)} />`}

            <!-- Silueta o Representación Visual (Maximizado 80%) -->
            ${isSectarian && !loreChar && html`
                <div className="flex-none max-w-[90%] truncate text-[8px] font-mono tracking-wider text-purple-400/80 leading-tight" title=${id}>᚛ ${id} ᚜</div>
            `}
                <button onClick=${() => setCardOpen(true)} aria-label="Abrir ficha del sujeto" className=${`
                    relative w-[85%] flex-1 min-h-0 mt-1 border flex items-center justify-center overflow-hidden transition-all duration-500
                    ${loreChar 
                        ? 'bg-black/50' 
                        : (isSectarian ? 'border-purple-500/20 rounded-full shadow-[0_0_40px_rgba(168,85,247,0.1)] bg-purple-950/10' : 'border-zinc-800')}
                    ${isCorrupted ? 'hue-rotate-90 border-red-500/50 scale-105' : ''}
                    ${isPaused ? 'transition-none' : ''}
                `} style=${loreChar ? { borderColor: `${loreChar.glowColor || '#22d3ee'}66` } : undefined}>
                    <!-- Lore: sólo una etiqueta discreta; lo distintivo está en el propio retrato -->
                    ${loreChar && html`
                        <div className="absolute top-1 left-1/2 -translate-x-1/2 max-w-[94%] px-1 bg-black/80 text-[8px] leading-tight font-mono tracking-wider uppercase z-30 truncate" style=${{ color: loreChar.glowColor }} title=${loreChar.badge}>
                            ${loreChar.name}
                        </div>
                    `}

                    <!-- Efecto de aura giratoria (Sectario) -->
                    ${isSectarian && !loreChar && html`<${React.Fragment}>
                        <div className="absolute inset-0 border border-purple-500/5 rounded-full animate-spin-slow scale-110 pointer-events-none"></div>
                        <div className="absolute inset-0 border border-indigo-500/5 rounded-full animate-slow-spin direction-reverse scale-105 pointer-events-none"></div>
                    <//>`}

                    <!-- Glitch Effect Container -->
                    <div className=${`
                        w-full h-full bg-zinc-950/40 flex items-center justify-center transition-all duration-1000
                        ${isSectarian ? 'bg-transparent' : ''}
                        ${visual.glitch === 'CHROMATIC' || isCorrupted ? 'shadow-[inset_0_0_15px_rgba(255,0,0,0.2)]' : ''}
                        ${visual.glitch === 'VOID' ? 'grayscale opacity-50' : ''}
                    `}>
                        <!-- Retrato píxel determinista por id y rol -->
                    <${PixelPortrait}
                        key=${id}
                        seed=${id}
                        subject=${subject}
                        role=${subject.type}
                        species=${subject.species}
                        morph=${morphFor(species, id, subject.type)}
                        hooded=${isSectarian}
                        corrupt=${isCorrupted}
                        className=${`feel-enter h-[92%] select-none transition-all duration-1000 ${isCorrupted ? 'saturate-150' : ''} ${isSectarian ? 'drop-shadow-[0_0_10px_rgba(168,85,247,0.4)]' : ''} ${loreChar ? 'drop-shadow-[0_0_15px_rgba(6,182,212,0.5)]' : ''}`}
                    />
                        
                        <!-- Capas de glitch aleatorio -->
                        ${visual.glitch !== 'NONE' && html`
                            <div className="absolute inset-0 mix-blend-overlay opacity-30 bg-repeat bg-[length:20px_20px] bg-[url('https://www.transparenttextures.com/patterns/asfalt-dark.png')]"></div>
                        `}

                        <!-- Efecto místico para el sectario -->
                        ${isSectarian && html`
                            <div className="absolute inset-0 pointer-events-none">
                                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-purple-500/5 rounded-full blur-[60px] animate-slow-pulse"></div>
                                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(168,85,247,0.1)_0%,_transparent_70%)] opacity-40"></div>
                            </div>
                        `}
                    </div>

                    ${activeScan && html`<div className="scan-beam" style=${{ '--scan-progress': `${activeScan.progress || 0}%` }}></div>`}

                    <!-- ID del sujeto: chapa mínima en la esquina; antes era un recuadro que tapaba la cabeza.
                         El lore ya lleva su nombre arriba, así que no se repite. -->
                    ${!loreChar && !isSectarian && html`
                        <div className="absolute top-0.5 left-0.5 max-w-[60%] px-1 bg-black/70 z-30 truncate leading-tight" title=${id}>
                            <span className="text-[8px] font-mono tracking-wider text-zinc-400">${id}</span>
                        </div>
                    `}
                </button>

            <!-- Etiquetas de Estado -->
            <div className="flex-none py-1 flex flex-wrap items-center justify-center gap-x-2 leading-tight w-full min-w-0 px-1 whitespace-nowrap">
                <span title=${loreChar?.title} className=${`max-w-full truncate text-[10px] tracking-[0.1em] uppercase ${loreChar ? 'text-cyan-300 font-black' : (isSectarian && type === 'EIDOLON' ? 'text-purple-400 font-black' : (isSectarian && type === 'HUMAN' ? 'text-purple-400 font-black' : 'text-zinc-400'))}`}>
                    ${loreChar ? loreChar.title : (isSectarian && type === 'EIDOLON' ? 'CORRUPTO' : (isSectarian && type === 'HUMAN' ? 'DEVOTO' : type))}
                </span>
                <div className="flex gap-1 items-center">
                    <div className=${`w-1 h-1 rounded-full ${loreChar ? 'bg-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.8)]' : (visual.glitch === 'NONE' ? 'bg-green-500' : 'bg-red-500')} ${isSectarian ? 'shadow-[0_0_5px_currentColor]' : ''}`}></div>
                    <span className=${`text-[10px] font-mono ${loreChar ? 'text-cyan-300' : (isSectarian ? 'text-purple-400' : 'text-zinc-400')}`}>
                        ${isSectarian ? 'SINTONÍA' : 'SINC. NEURAL'}: ${subject.scannedTypes?.includes('NEURAL')
                            // Sincronía alta = sano. En color para que no se lea como «% de corrupción»
                            ? html`<b className=${(subject.scannedData?.neuralSync || 0) < 50 ? 'text-red-400' : 'text-emerald-400'}>${subject.scannedData?.neuralSync || 0}%</b>`
                            : '??'}
                    </span>
                </div>
            </div>
        </div>
    `;
};
