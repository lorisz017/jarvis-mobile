// Il telefono finto delle prove: quello che serve di React Native e di Expo,
// ridotto a memoria. Ogni prova gira in un processo suo, quindi parte pulita.

// === L'orologio: le attese non si aspettano, si saltano ===
const veroAdesso = Date.now.bind(Date);
export const orologio = {avanti: 0};
Date.now = () => veroAdesso() + orologio.avanti;

// === React Native ===
export const Platform = {OS: 'android', select: (o) => o.android ?? o.default};
export const AppState = {currentState: 'active', addEventListener: () => ({remove() {}})};
export const telefono = {bloccato: false, bolla: false, daAprire: null, salvati: [], avvisi: [], rispostaAvviso: 1, aperti: [], rifiuta: [], audio: []};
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
        hasPermission: async () => true, requestPermission() {}, isVisible: async () => telefono.bolla,
        show: async () => { telefono.bolla = true; return true; }, hide() { telefono.bolla = false; },
        setVisible() {}, setState() {}, setBollaVoluta() {}, setKeepScreenOn() {}, setTimerSvegli() {}, setLanguage() {},
        statoTimerSvegli: async () => 'attivi', aperture: async () => 1, mandaDietro() {}, assistAccolto() {},
        prendiRichiestaAssistente: async () => false,
        bringAppToFront() {},
    },
    JarvisAudio: {
        startPlayback: segna('altoparlante su'), stopPlayback: segna('altoparlante giù'),
        startCapture: segna('microfono su'), stopCapture: segna('microfono giù'),
        flushPlayback() {}, playChunk() {}, livelloVoce: async () => 0, diagnosticaAudio: async () => ({}),
    },
    JarvisFile: {
        apri: async () => telefono.daAprire,
        salva: async (nome, testo) => { telefono.salvati.push({nome, testo}); return true; },
    },
    JarvisScreen: {start: async () => true, stop() {}, setLanguage() {}},
};

// I componenti di Android diventano nomi: si vede cosa c'è, non com'è disegnato.
export const View = 'View', Text = 'Text', ScrollView = 'ScrollView', TextInput = 'TextInput', Image = 'Image',
    TouchableOpacity = 'TouchableOpacity', Pressable = 'Pressable', ActivityIndicator = 'ActivityIndicator',
    Modal = 'Modal', Switch = 'Switch', BlurView = 'BlurView', CameraView = 'CameraView',
    TouchableWithoutFeedback = 'TouchableWithoutFeedback', KeyboardAvoidingView = 'KeyboardAvoidingView',
    SafeAreaView = 'SafeAreaView', SafeAreaProvider = 'SafeAreaProvider';
export const StyleSheet = {create: (x) => x, flatten: (x) => x, absoluteFill: {}, absoluteFillObject: {}, hairlineWidth: 1};
export const Dimensions = {get: () => ({width: 412, height: 915})};
export const useWindowDimensions = () => ({width: 412, height: 915, scale: 3, fontScale: 1});
export const Keyboard = {addListener: () => ({remove() {}}), dismiss() {}};
export const BackHandler = {addEventListener: () => ({remove() {}})};
class Valore {
    constructor(v) { this.v = v; }
    setValue(v) { this.v = v; }
    stopAnimation(f) { f?.(this.v); }
    interpolate() { return this; }
}
const movimento = (fine) => ({start: (f) => { fine?.(); if (f) setTimeout(() => f({finished: true}), 0); }, stop() {}});
const verso = (valore, {toValue}) => movimento(() => valore.setValue(toValue));
export const Animated = {
    Value: Valore, View: 'Animated.View', Text: 'Animated.Text', createAnimatedComponent: (c) => c,
    timing: verso, spring: verso, loop: () => movimento(), delay: () => movimento(),
    sequence: (x) => movimento(() => x.forEach((a) => a.start())), parallel: (x) => movimento(() => x.forEach((a) => a.start())),
    multiply: (a) => a, add: (a) => a,
};
const curva = () => 0;
export const Easing = {linear: curva, quad: curva, cubic: curva, ease: curva, in: () => curva, out: () => curva, inOut: () => curva, bezier: () => curva, back: () => curva};

// === Il resto di Expo che serve alla schermata ===
const si = async () => ({status: 'granted', granted: true});
export const RecordingPresets = {HIGH_QUALITY: {}};
export const useAudioRecorder = () => ({uri: null, prepareToRecordAsync: si, record() {}, stop: si});
export const useAudioRecorderState = () => ({isRecording: false});
export const AudioModule = {requestRecordingPermissionsAsync: () => chiediPermesso(), getRecordingPermissionsAsync: () => vediPermesso()};
export const setAudioModeAsync = si;
export const createAudioPlayer = () => ({play() {}, pause() {}, remove() {}});
export const getAvailableVoicesAsync = async () => [];
export const VoiceQuality = {Enhanced: 'Enhanced'};
export const speak = () => {};
export const stop = () => {};
export const addNotificationReceivedListener = () => ({remove() {}});
export const addNotificationResponseReceivedListener = () => ({remove() {}});
export const getLastNotificationResponseAsync = async () => null;
export const clearLastNotificationResponseAsync = si;
export const requestMediaLibraryPermissionsAsync = si;
export const launchImageLibraryAsync = async () => ({canceled: true});
export const useCameraPermissions = () => [{granted: true}, si];
export const setStringAsync = si;
export const BatteryState = {CHARGING: 2};
export const getBatteryLevelAsync = async () => 0.83;
export const getBatteryStateAsync = async () => 1;
export const addBatteryLevelListener = () => ({remove() {}});
export const addBatteryStateListener = () => ({remove() {}});
export const EncodingType = {Base64: 'base64'};
export const deleteAsync = si;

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
// Chiedere un permesso, anche già dato, passa dalla schermata: con l'app dietro
// Android non risponde finché non si rientra. Guardarlo invece si può sempre.
export const permessi = {dati: true, chiesti: 0};
const vediPermesso = async () => ({granted: permessi.dati, status: permessi.dati ? 'granted' : 'denied'});
const chiediPermesso = () => {
    permessi.chiesti += 1;
    return AppState.currentState === 'active' ? vediPermesso() : new Promise(() => {});
};
export const requestCalendarPermissionsAsync = chiediPermesso;
export const getCalendarPermissionsAsync = vediPermesso;
export const getCalendarsAsync = async () => [
    {id: 'mio', title: 'Personale', allowsModifications: true, source: {type: 'com.google'}},
    {id: 'feste', title: 'Festività', allowsModifications: false, source: {}},
];
export const getEventsAsync = async () => calendario.eventi;
export async function deleteEventAsync(id, opzioni) {
    calendario.cancellati.push({id, unaVolta: Boolean(opzioni?.instanceStartDate)});
    calendario.eventi = calendario.eventi.filter((e) => e.id !== id);
}
export const createEventAsync = async (id, evento) => { calendario.eventi.push({id: 'nuovo', calendarId: id, ...evento}); };
export const updateEventAsync = async (id, dettagli) => { calendario.cambiati.push({id, ...dettagli}); };
export const startActivityAsync = async (azione) => { telefono.aperti.push(azione); };
export const requestPermissionsAsync = chiediPermesso;
export const getPermissionsAsync = vediPermesso;
export const getContactsAsync = async () => ({data: [{name: 'Marco', phoneNumbers: [{number: '333 1234567'}]}]});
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
