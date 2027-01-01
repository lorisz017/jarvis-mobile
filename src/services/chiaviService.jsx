import * as Cassaforte from 'expo-secure-store';

// Le chiavi API, da due posti diversi.
//
// Chi si compila l'app col proprio workflow le ha già dentro l'APK: l'app
// parte e non chiede niente. Chi installa l'APK pubblico, che di chiavi non
// ne ha, ne incolla una sola al primo avvio. L'ordine è questo: **prima
// quella scritta a mano, poi quella della compilazione**.
//
// Quelle scritte a mano stanno cifrate. La chiave che le cifra la custodisce
// il Keystore di Android, fuori dalla portata delle altre app e di chi
// copiasse i file del telefono: senza quel telefono non si leggono.
//
// La chiave scritta a mano vince su quella compilata anche quando ci sono
// tutte e due: è l'unico modo che ha l'utente di cambiarne una senza
// ricompilare.

// Questi vanno scritti per esteso: il compilatore sostituisce il testo
// `process.env.EXPO_PUBLIC_QUALCOSA` con il valore, e non saprebbe cosa fare
// di un nome costruito al volo.
const DALLA_COMPILAZIONE = {
    gemini: process.env.EXPO_PUBLIC_GEMINI_API_KEY || '',
    groq: process.env.EXPO_PUBLIC_GROQ_API_KEY || '',
    deepgram: process.env.EXPO_PUBLIC_DEEPGRAM_API_KEY || '',
    github: process.env.EXPO_PUBLIC_GITHUB_TOKEN_KEY || '',
};

export const CHIAVI = [
    {
        id: 'gemini',
        nome: 'Gemini',
        dove: 'https://aistudio.google.com/apikey',
        necessaria: true,
        aCosaServe: 'La conversazione, il ragionamento e la vista dalla fotocamera. '
            + "Senza questa l'app non ha la sua strada principale.",
        aCosaServeEn: 'The conversation, the reasoning and the camera and screen view. '
            + 'Without it the app has no main road.',
    },
    {
        id: 'groq',
        nome: 'Groq',
        dove: 'https://console.groq.com/keys',
        necessaria: false,
        aCosaServe: 'Trascrizione e ragionamento della modalità a comandi, che è '
            + 'spenta salvo richiesta. Senza, tutto il resto funziona lo stesso.',
        aCosaServeEn: 'Transcription and reasoning for command mode, which is off unless '
            + 'turned on. Everything else works without it.',
    },
    {
        id: 'deepgram',
        nome: 'Deepgram',
        dove: 'https://console.deepgram.com',
        necessaria: false,
        aCosaServe: 'Voce di riserva della sola modalità a comandi. In '
            + 'conversazione la voce è il modello stesso.',
        aCosaServeEn: 'Backup voice for command mode only. In the conversation the voice '
            + 'is the model itself.',
    },
    {
        id: 'github',
        nome: 'GitHub',
        dove: 'https://github.com/settings/tokens',
        necessaria: false,
        aCosaServe: 'Solo per i tre comandi sui repository: crearne uno, '
            + 'eliminarlo, leggere gli ultimi commit.',
        aCosaServeEn: 'Only for the three repository commands: create one, delete it, '
            + 'read the latest commits.',
    },
];

// Una voce per chiave.
const voce = (id) => `jarvis.chiave.${id}`;

let scritteAMano = {};

export async function caricaChiavi() {
    const lette = {};
    for (const {id} of CHIAVI) {
        try {
            const valore = (await Cassaforte.getItemAsync(voce(id)))?.trim();
            if (valore) lette[id] = valore;
        } catch (errore) {
            // Una che non si decifra più — un ripristino, un cambio di blocco
            // schermo — vale come assente: si riscrive.
            console.warn(`Chiave ${id} non leggibile:`, errore?.message || errore);
        }
    }
    scritteAMano = lette;
    return scritteAMano;
}

/** La chiave da usare adesso, da qualunque delle due strade arrivi. */
export function chiave(id) {
    return scritteAMano[id] || DALLA_COMPILAZIONE[id] || '';
}

/**
 * Salva una chiave scritta a mano, o la toglie se è vuota: da lì torna a
 * valere quella dell'APK. Restituisce il motivo se non ci riesce, o null.
 */
export async function setChiave(id, valore) {
    const pulito = String(valore || '').trim();
    try {
        if (pulito) await Cassaforte.setItemAsync(voce(id), pulito);
        else await Cassaforte.deleteItemAsync(voce(id));
    } catch (errore) {
        console.warn(`Chiave ${id} non salvata:`, errore);
        return String(errore?.message || errore);
    }
    const {[id]: _prima, ...altre} = scritteAMano;
    scritteAMano = pulito ? {...altre, [id]: pulito} : altre;
    return null;
}

/**
 * Da dove viene ogni chiave, **senza mai restituirne il valore**: le
 * impostazioni devono poter dire "c'è" senza mostrarla, e una chiave
 * arrivata dalla compilazione non è dell'utente e non si fa vedere.
 */
export function statoChiavi() {
    return CHIAVI.map((c) => ({
        ...c,
        origine: scritteAMano[c.id]
            ? 'tua'
            : DALLA_COMPILAZIONE[c.id] ? 'installazione' : 'mancante',
        // Quanto è lunga, per far capire che qualcosa c'è davvero.
        lunghezza: chiave(c.id).length,
    }));
}

/** Vero se manca quello che serve per funzionare: solo Gemini lo è. */
export function mancaIlNecessario() {
    return !chiave('gemini');
}
