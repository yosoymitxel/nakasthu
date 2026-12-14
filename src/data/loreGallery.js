/**
 * LOREGALLERY.JS
 * Láminas pixel art del Archivo de Zhyr. Cada una ilustra varias entradas de lore_database.json
 * y se desbloquea con la primera que entre al archivo. El arte se edita en art/lore/lore.px.js
 * (npm run art:lore); aquí solo se declara qué entrada usa qué lámina.
 */
export const LORE_PLATES = [
    { id: 'zhyr', title: 'Zhyr', caption: 'Dos soles. De noche, la arena queda peinada en cinco crestas.', lore: ['LORE_ORDER_SECRETS', 'LORE_ZHYR_TEMP', 'LORE_TXACUL'] },
    { id: 'monolito', title: 'El monolito', caption: 'Negro, sin base, sin escombro. Los símbolos se mueven por dentro.', lore: ['LORE_SYMBOLS_SHAPE', 'LORE_ALEXIA_TOUCH', 'LORE_AITOR_NETWORK'] },
    { id: 'piedad', title: 'Piedad', caption: 'El dron cayó entero junto a la piedra. Los sensores se apagaron de atrás hacia delante.', lore: ['LORE_DRON_VOICE', 'LORE_DEYAR_PIEDAD', 'LORE_DEYAR_SKEPTICISM'] },
    { id: 'libreta', title: 'La libreta de Alexia', caption: 'Página treinta y uno: «Cosas que no cuadran».', lore: ['LORE_LIBRETA_ALEXIA', 'LORE_FIRST_LINK', 'LORE_ALEXIA_VISION'] },
    { id: 'fragmento', title: 'El fragmento', caption: 'Un pulso cada diez segundos. Otro peso cada vez que se pesa.', lore: ['LORE_HEART_SYNC', 'LORE_VOID_FRAGMENT', 'LORE_PROTOCOL_14'] },
    { id: 'celda', title: 'La celda de Kael', caption: 'Seis por cuatro. El panel se reinicia a las 03:17.', lore: ['LORE_KAEL_REPORT', 'LORE_ALEXIA_BRIDGE', 'LORE_OS_AWAKENING'] },
    { id: 'eidolon', title: 'Eidolon', caption: 'Diecinueve niveles de racks. Un monitor con cinco letras.', lore: ['LORE_EIDOLON_DETECT', 'LORE_AITOR_EIDOLON', 'LORE_AITOR_FATE', 'LORE_PUREZA'] },
    { id: 'dispay', title: 'Las plazas de Dispay', caption: 'Pancartas con la foto de un desaparecido y el nombre a rotulador.', lore: ['LORE_PROTEST_RAGE', 'LORE_ELARA_RUMORS', 'LORE_STALKER_IDENTITY', 'LORE_SECTOR4_TRUTH'] },
    { id: 'mesa', title: 'La mesa servida', caption: 'El Gran Desvío: la comida todavía tibia, la ropa con la forma de alguien.', lore: ['LORE_GREAT_SHIFT', 'LORE_NEBOT_VOID', 'LORE_TRATADOS'] },
    { id: 'galeria7', title: 'La galería siete', caption: 'Prisiat. El techo cedió con veintiséis hombres dentro.', lore: ['LORE_GALERIA_SIETE', 'LORE_REASSIGN_TRAP', 'LORE_TALOK_AMBITION', 'LORE_SECT_HACK'] },
    { id: 'espejo', title: 'El espejo de Kamin', caption: 'En el reflejo, la boca se movía. La cara real estaba quieta.', lore: ['LORE_KAMIN_ESPEJO', 'LORE_KAMIN_ORIGIN', 'LORE_MESSENGER', 'LORE_SACRIFICE_TRUTH', 'LORE_KAMIN_EXPEDIENTE'] },
    { id: 'consola', title: 'La consola cuatro', caption: 'Rellenar la ficha, marcar la casilla por defecto, llamar al siguiente.', lore: ['LORE_OS_ORIGIN_TWIST', 'LORE_PROTOCOL_SLAVE', 'LORE_REVERSE_SIGNAL', 'LORE_TECH_MODS'] },
    { id: 'pradera', title: 'El otro lado', caption: 'Flores blancas y amarillas. Las colinas tienen pliegues, pelo y dientes.', lore: ['LORE_ASCENSION_COMPLETE', 'LORE_THE_CALL', 'LORE_LOS_46', 'LORE_EARTH_SCREAM', 'LORE_THE_BEYOND'] }
];

const BY_LORE = new Map(LORE_PLATES.flatMap((p) => p.lore.map((id) => [id, p])));

export const plateForLore = (loreId) => BY_LORE.get(loreId) || null;
export const plateSrc = (plate) => `assets/lore/${plate.id}.png`;
