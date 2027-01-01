import {Alert, AppState} from 'react-native';
import {attesa} from './overlayService';
import {scegli} from '../utils/lingua';

// Il sì dell'utente, controllato dal codice.
//
// Spostare e cancellare dal calendario si fanno solo dopo una conferma. Prima
// bastava che il modello dichiarasse "ha confermato": ma il modello legge
// anche pagine web e schermate scritte da altri, e una riga nascosta lì
// dentro poteva convincerlo a dirlo. Adesso la sua parola non basta. Servono
// quattro cose, e le controlla questo file:
//
// 1. che l'azione sia stata proposta, proprio quella, pochi minuti fa;
// 2. che J.A.R.V.I.S. abbia detto qualcosa dopo averla proposta;
// 3. che dopo abbia parlato (o scritto) l'utente;
// 4. che le sue parole siano un sì.
//
// Se ha parlato ma il sì non è chiaro, e l'app è davanti, decide una finestra
// con due tasti. Da fuori una finestra non si vede: si richiede a voce.

const VALE_PER_MS = 5 * 60 * 1000;
// La trascrizione di un "sì" può arrivare un istante dopo l'azione che ha
// fatto partire: la si aspetta un poco prima di dire che non c'è.
const ASPETTA_PAROLE_MS = 4000;

const SI = /(^|[^\p{L}])(s[iì]|ok|okay|okey|va bene|certo|certamente|conferm\p{L}*|proced\p{L}*|esatto|giusto|d'accordo|perfetto|assolutamente|vai|fallo|falla|cancell\p{L}*|elimin\p{L}*|togli\p{L}*|spost\p{L}*|cambi\p{L}*|rinomin\p{L}*|yes|yeah|yep|sure|go ahead|do it|delete|move|rename|right|correct|да|oui|ja|claro)(?=$|[^\p{L}])/iu;
const NO = /(^|[^\p{L}])(no|nope|annull\p{L}*|aspett\p{L}*|ferm\p{L}*|lascia\p{L}*|non (lo |la |li |le )?(cancell|elimin|togli|spost|cambi|rinomin|far|conferm|proced|ora|adesso)\p{L}*|cancel|don't|do not|stop|wait|нет)(?=$|[^\p{L}])/iu;
const TUTTA = /(^|[^\p{L}])(tutt[aeio]|serie|sempre|all|every|series)(?=$|[^\p{L}])/iu;
const UNA = /(^|[^\p{L}])(sol[oa]|soltanto|quest[aoe]|singol[aoe]|una volta|only|just|this|once)(?=$|[^\p{L}])/iu;

let proposta = null;

/** L'azione è stata descritta all'utente: da qui in poi si aspetta il suo sì. */
export function proponi(impronta, {serie} = {}) {
    proposta = {impronta, serie, alle: Date.now(), chiesto: false, parole: ''};
}

/** J.A.R.V.I.S. sta parlando: dopo una proposta, è il momento in cui la dice. */
export function annotaVoceJarvis() {
    if (proposta) proposta.chiesto = true;
}

/** Parole dell'utente, dette o scritte. Mai testo che viene da altre parti. */
export function annotaParoleUtente(testo) {
    if (proposta?.chiesto) proposta.parole += ` ${testo}`;
}

function giudica({parole, serie}, tuttaLaSerie) {
    if (NO.test(parole)) return 'no';
    // Alla domanda "solo questa volta o tutta la serie?" la risposta è la
    // scelta stessa, e deve essere quella che il modello dice di aver capito.
    if (serie === 'da scegliere') {
        const tutta = TUTTA.test(parole);
        if (tutta !== UNA.test(parole)) return tutta === Boolean(tuttaLaSerie) ? 'si' : 'no';
        return 'dubbio';
    }
    return SI.test(parole) ? 'si' : 'dubbio';
}

function finestra(descrizione) {
    return new Promise((risolvi) => {
        Alert.alert(scegli('Conferma', 'Please confirm'), descrizione, [
            {text: scegli('No', 'No'), style: 'cancel', onPress: () => risolvi(false)},
            {text: scegli('Sì, procedi', 'Yes, go ahead'), onPress: () => risolvi(true)},
        ], {cancelable: true, onDismiss: () => risolvi(false)});
    });
}

/**
 * Cosa ha risposto l'utente a questa proposta: "si", "no", o "chiedi" quando
 * un sì chiaro non c'è ancora e va (ri)chiesto. Una risposta vale una volta
 * sola: usata, la proposta si butta.
 */
export async function verdetto(impronta, descrizione, {tuttaLaSerie} = {}) {
    const mia = proposta;
    const valida = mia
        && mia.impronta === impronta
        && Date.now() - mia.alle < VALE_PER_MS
        && (mia.serie === undefined || mia.serie === 'da scegliere' || mia.serie === Boolean(tuttaLaSerie));
    if (!valida) return 'chiedi';

    const scadenza = Date.now() + ASPETTA_PAROLE_MS;
    while (!mia.parole.trim() && Date.now() < scadenza) await attesa(200);
    if (proposta !== mia || !mia.parole.trim()) return 'chiedi';

    let esito = giudica(mia, tuttaLaSerie);
    if (esito === 'dubbio') {
        if (AppState.currentState !== 'active') return 'chiedi';
        esito = (await finestra(descrizione)) ? 'si' : 'no';
    }
    if (proposta === mia) proposta = null;
    return esito;
}

// === Il testo scritto da altri ===
//
// Una ricerca porta dentro la conversazione parole di sconosciuti. Finché
// l'utente non riprende la parola, quello che il modello "viene a sapere"
// può venire da lì: non deve finire nella memoria, che vale per sempre.

let testoEsterno = false;

export function annotaTestoEsterno() {
    testoEsterno = true;
}

export function haParlatoLUtente() {
    testoEsterno = false;
}

export const soloTestoEsterno = () => testoEsterno;
