/**
 * SCANICONS.JS
 * Icono pixel art (24×24) de cada escaneo del Bio-escáner, para sus registros en el Archivo.
 * El arte se edita en art/scans/scans.px.js (npm run art:scans).
 */
export const SCAN_TYPES = ['THERMAL', 'NEURAL', 'NAKARA', 'BIOMETRIC', 'RESONANCE'];

// Nombres que imprime cada ruta (Orden y Trascendencia), para registros viejos sin `scanType`
const NAMES = [
    ['THERMAL', ['TÉRMICO', 'ALIENTO ÍGNEO']],
    ['NEURAL', ['NEURAL', 'PULSACIÓN DEL ALMA']],
    ['NAKARA', ['SONDA NAKARA', 'SONDA_NAKARA', 'PROFUNDIDAD DEL VACÍO']],
    ['BIOMETRIC', ['BIO-MÉTRICO', 'BIOMÉTRICO', 'RASTRO DE SANGRE']],
    ['RESONANCE', ['RESONANCIA ETERNA', 'RESONANCIA']]
];

export const scanTypeOf = (entry) => {
    if (!entry || entry.loreId) return null;
    if (SCAN_TYPES.includes(entry.scanType)) return entry.scanType;
    const text = String(entry.content || entry.text || '');
    const m = text.match(/(?:SCAN|AUSPICIO):\s*([^|]+)/);
    if (!m) return null;
    const name = m[1].trim();
    const hit = NAMES.find(([, names]) => names.includes(name));
    return hit ? hit[0] : null;
};

// Rótulo del registro: la Trascendencia los llama auspicios
export const scanLabel = (entry) => /AUSPICIO:/.test(String(entry?.content || entry?.text || '')) ? 'Auspicio' : 'Escaneo';

export const scanIconSrc = (type) => `assets/scans/${type.toLowerCase()}.png`;
