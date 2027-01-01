// Il telefono finto delle prove: quello che serve di React Native e di Expo,
// ridotto a memoria. Ogni prova gira in un processo suo, quindi parte pulita.

// === L'orologio: le attese non si aspettano, si saltano ===
const veroAdesso = Date.now.bind(Date);
export const orologio = {avanti: 0};
Date.now = () => veroAdesso() + orologio.avanti;

// === React Native ===
export const Platform = {OS: 'android', select: (o) => o.android ?? o.default};
export const AppState = {currentState: 'active', addEventListener: () => ({remove() {}})};
export const telefono = {bloccato: false, avvisi: [], rispostaAvviso: 1, aperti: [], rifiuta: [], audio: []};
export const Alert = {
    alert(titolo, testo, tasti) {
        telefono.avvisi.push({titolo, testo});
        tasti?.[telefono.rispostaAvviso]?.onPress?.();
    },
};
export const Linking = {
    async openURL(indirizzo) {
        if (telefono.rifiuta.some((r) => indirizzo.startsWith(r))) throw new Error('nessuna app');
        telefono.aperti.push(indirizzo);
    },
};
const ascolti = {};
export const emetti = (evento, dato) => ascolti[evento]?.(dato);
export class NativeEventEmitter {
    addListener(evento, f) {
        ascolti[evento] = f;
        return {remove: () => delete ascolti[evento]};
    }
}
const segna = (nome) => async () => { telefono.audio.push(nome); };
export const NativeModules = {
    JarvisOverlay: {
        aspetta: async (ms) => { orologio.avanti += ms; await new Promise((r) => setTimeout(r, 0)); },
        telefonoBloccato: async () => telefono.bloccato,
        bringAppToFront() {},
    },
    JarvisAudio: {
        startPlayback: segna('altoparlante su'), stopPlayback: segna('altoparlante giù'),
        startCapture: segna('microfono su'), stopCapture: segna('microfono giù'),
        flushPlayback() {}, playChunk() {},
    },
};
export const useSyncExternalStore = (_, leggi) => leggi();
export const useState = (v) => [v, () => {}];
export const useEffect = () => {};

// === File e cassaforte ===
export const file = {};
export const disco = {rompi: null};
export const documentDirectory = '/app/';
export const cacheDirectory = '/cache/';
export const getInfoAsync = async (f) => ({exists: f in file});
export const readAsStringAsync = async (f) => file[f];
export async function writeAsStringAsync(f, testo) {
    if (disco.rompi && f.includes(disco.rompi)) throw new Error('disco pieno');
    file[f] = testo;
}
export const cassaforte = {};
export const getItemAsync = async (k) => {
    if (cassaforte[k] === 'ROTTA') throw new Error('non si decifra');
    return cassaforte[k] ?? null;
};
export const setItemAsync = async (k, v) => {
    if (disco.rompi === 'cassaforte') throw new Error('Keystore non disponibile');
    cassaforte[k] = v;
};
export const deleteItemAsync = async (k) => { delete cassaforte[k]; };

// === Notifiche, com'è Android davvero ===
// La data torna come `value`, e "fra N secondi" non dice più a che ora scade.
export let programmate = [];
let numero = 0;
export const AndroidNotificationPriority = {HIGH: 'high'};
export const setNotificationHandler = () => {};
export async function scheduleNotificationAsync({identifier, content, trigger}) {
    const t = trigger?.type === 'date' ? {type: 'date', repeats: false, value: new Date(trigger.date).getTime()} : trigger;
    numero += 1;
    if (t) programmate.push({identifier: identifier || `n${numero}`, content: {...content}, trigger: t});
}
export const getAllScheduledNotificationsAsync = async () => programmate;
export const cancelScheduledNotificationAsync = async (id) => { programmate = programmate.filter((n) => n.identifier !== id); };

// === Calendario ===
const domani = (ore, minuti = 0) => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(ore, minuti, 0, 0);
    return d.toISOString();
};
export const calendario = {
    eventi: [
        {id: 'dentista', calendarId: 'mio', title: 'Dentista', startDate: domani(15), endDate: domani(16)},
        {id: 'palestra', calendarId: 'mio', title: 'Palestra', startDate: domani(18), endDate: domani(19), recurrenceRule: {frequency: 'weekly'}},
        {id: 'festa', calendarId: 'feste', title: 'Festa', startDate: domani(0), endDate: domani(23), allDay: true},
    ],
    cancellati: [],
    cambiati: [],
};
export const EntityTypes = {EVENT: 'event'};
export const requestCalendarPermissionsAsync = async () => ({status: 'granted', granted: true});
export const getCalendarsAsync = async () => [
    {id: 'mio', title: 'Personale', allowsModifications: true, source: {type: 'com.google'}},
    {id: 'feste', title: 'Festività', allowsModifications: false, source: {}},
];
export const getEventsAsync = async () => calendario.eventi;
export async function deleteEventAsync(id, opzioni) {
    calendario.cancellati.push({id, unaVolta: Boolean(opzioni?.instanceStartDate)});
    calendario.eventi = calendario.eventi.filter((e) => e.id !== id);
}
export const updateEventAsync = async (id, dettagli) => { calendario.cambiati.push({id, ...dettagli}); };
export const startActivityAsync = async (azione) => { telefono.aperti.push(azione); };
export const requestPermissionsAsync = async () => ({status: 'granted'});
export const getContactsAsync = async () => ({data: []});
export const Fields = {};

// === La rete ===
export const rete = {risposte: [], richieste: []};
globalThis.fetch = async (indirizzo, opzioni = {}) => {
    rete.richieste.push({indirizzo: String(indirizzo), ...opzioni});
    const r = rete.risposte.shift();
    if (!r) throw new Error('rete assente');
    if (r.errore) throw r.errore;
    return {
        ok: (r.stato ?? 200) < 400, status: r.stato ?? 200,
        json: async () => r.dati, text: async () => r.testo ?? JSON.stringify(r.dati ?? ''),
    };
};
