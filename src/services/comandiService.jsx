import {AppState} from 'react-native';
import {chiave} from './chiaviService';
import {annotaParoleUtente, annotaVoceJarvis, haParlatoLUtente} from './confermeService';
import {hasGeminiChat, requestGeminiCompletion} from './geminiChatService';
import {bringAppToFront} from './overlayService';
import {TOOLS, executeTool} from './tools';
import {chiediConLimite} from '../utils/rete';

// La modalità a comandi: la strada che non passa dalla conversazione.
//
// Si registra, Whisper trascrive, un modello ragiona e chiede le azioni, la
// voce sintetizzata legge la risposta. È spenta salvo richiesta, e resta qui
// per il giorno in cui il modello della conversazione non rispondesse.

const GROQ = 'https://api.groq.com/openai/v1';
const MODELLO_ASCOLTO = 'whisper-large-v3-turbo';
const MODELLO_RISERVA = 'openai/gpt-oss-120b';

// Quanta conversazione si manda al modello, oltre al messaggio di sistema.
// A schermo resta tutta.
const SCAMBI_MANDATI = 19;

// Quante volte si torna dal modello a chiedere se resta altro da fare: un
// tetto, per non girare a vuoto se insistesse.
const GIRI_MASSIMI = 6;

// Dopo una di queste azioni davanti c'è un'altra app, e Android non lascia
// che ne apra un'altra chi sta dietro: prima si torna davanti.
const APRONO_ALTRO = new Set([
    'set_alarm', 'set_timer', 'call_contact', 'send_whatsapp', 'start_navigation',
    'open_app', 'open_camera', 'open_telegram', 'open_youtube', 'play_music',
]);

const pausa = (ms) => new Promise((fatto) => setTimeout(fatto, ms));

async function tornaDavanti() {
    bringAppToFront();
    const limite = Date.now() + 4000;
    while (AppState.currentState !== 'active') {
        if (Date.now() > limite) return;
        await pausa(150);
    }
    // Un istante perché la finestra si assesti.
    await pausa(350);
}

// === Parlare con i modelli ===

const intestazioniGroq = () => ({authorization: `Bearer ${chiave('groq')}`});

async function leggiGroq(risposta) {
    const dati = await risposta.json().catch(() => ({}));
    if (risposta.ok) return dati;
    throw new Error(dati.error?.message || `Groq ha risposto ${risposta.status}`);
}

async function trascrivi(uri) {
    const modulo = new FormData();
    modulo.append('file', {uri, name: 'voce.m4a', type: 'audio/m4a'});
    modulo.append('model', MODELLO_ASCOLTO);
    modulo.append('language', 'it');

    const risposta = await chiediConLimite(`${GROQ}/audio/transcriptions`, {
        method: 'POST', headers: intestazioniGroq(), body: modulo,
    }, {chi: 'Trascrizione'});
    return String((await leggiGroq(risposta)).text || '').trim();
}

// Gemini davanti, Groq di riserva: il piano gratuito di Groq concede 8000
// token al minuto, e una sola richiesta con gli strumenti ne usa tremila.
// Temperatura bassa, o la stessa frase verrebbe pianificata ogni volta in un
// modo diverso.
async function ragiona(messaggi) {
    if (hasGeminiChat()) {
        try {
            return (await requestGeminiCompletion(messaggi, TOOLS)).choices[0].message;
        } catch (errore) {
            console.warn('Gemini non risponde, si passa a Groq:', errore.message);
        }
    }

    const risposta = await chiediConLimite(`${GROQ}/chat/completions`, {
        method: 'POST',
        headers: {...intestazioniGroq(), 'content-type': 'application/json'},
        body: JSON.stringify({
            model: MODELLO_RISERVA, messages: messaggi, tools: TOOLS, tool_choice: 'auto', temperature: 0.2,
        }),
    }, {chi: 'Groq'});
    const scelta = (await leggiGroq(risposta)).choices?.[0]?.message;
    if (!scelta) throw new Error('Groq ha risposto senza dire niente');
    return scelta;
}

// I messaggi a schermo portano campi che servono solo all'interfaccia, e le
// API li rifiutano: passa solo quello che il modello deve vedere.
function daMandare(storia) {
    const [sistema, ...scambi] = storia;
    return [sistema, ...scambi.slice(-SCAMBI_MANDATI)].map(({role, content}) => ({role, content: content ?? ''}));
}

/**
 * Toglie la formattazione e lascia le parole. I simboli si tolgono solo dove
 * valgono da formattazione: "1-2 euro" e "COVID-19" restano come sono.
 */
export function senzaFormattazione(testo) {
    return String(testo || '')
        .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/^[ \t]*(?:#{1,6}[ \t]+|>[ \t]?|[-*+][ \t]+)/gm, '')
        .replace(/(\*\*|~~|`)(.+?)\1/g, '$2')
        .replace(/\*([^*\n]+)\*/g, '$1')
        .replace(/\n{2,}/g, '\n')
        .trim();
}

// === Il giro ===

const RILEGGI = 'Rileggi la mia richiesta e controlla azione per azione. Se ne resta anche una '
    + 'sola da fare, falla adesso con lo strumento giusto. Se è tutto fatto, rispondimi in una o '
    + 'due frasi partendo dagli esiti che hai ricevuto, senza usare altri strumenti.';

async function esegui(chiamata, contesto) {
    const nome = chiamata.function?.name;
    try {
        return await executeTool(nome, JSON.parse(chiamata.function?.arguments || '{}'), contesto);
    } catch (errore) {
        console.warn(`Azione ${nome}:`, errore);
        return `Non riuscita: ${errore.message}`;
    }
}

/**
 * Fa ragionare il modello finché chiede azioni, e restituisce la risposta da
 * dire. Il modello ne chiede spesso una per volta, e si considera arrivato
 * appena la prima riesce: quando smette gli si fa rileggere la richiesta, una
 * volta sola.
 */
async function risolvi(messaggi, contesto) {
    const filo = [...messaggi];
    const esiti = [];
    let riletta = false;
    let altraAppDavanti = false;

    let detto = await ragiona(filo);
    for (let giro = 0; giro < GIRI_MASSIMI; giro += 1) {
        const chiamate = detto.tool_calls || [];
        if (!chiamate.length && (!esiti.length || riletta)) break;

        filo.push(detto);
        for (const chiamata of chiamate) {
            if (altraAppDavanti) await tornaDavanti();
            const esito = await esegui(chiamata, contesto);
            altraAppDavanti = APRONO_ALTRO.has(chiamata.function?.name);
            esiti.push(esito);
            filo.push({role: 'tool', tool_call_id: chiamata.id, content: esito});
        }
        if (!chiamate.length) {
            riletta = true;
            filo.push({role: 'user', content: RILEGGI});
        }

        try {
            detto = await ragiona(filo);
        } catch (errore) {
            if (!esiti.length) throw errore;
            // Quello che è stato fatto resta fatto, e si dice.
            console.warn('Giro interrotto:', errore.message);
            detto = {content: ''};
            break;
        }
    }

    return senzaFormattazione(detto.content) || esiti.join(' ') || '...';
}

/**
 * Un messaggio scritto, dall'inizio alla risposta detta.
 *
 * `schermata` è quello che serve della schermata: la conversazione e come
 * cambiarla (`chatHistory`, `setChatHistory`), `mostra` per il riquadro della
 * risposta, `speak` per la voce, `setIsLoading`, e il `contesto` delle azioni.
 */
export async function rispondiAlTesto(testo, schermata) {
    const richiesta = String(testo || '').trim();
    if (!richiesta) return;

    const {chatHistory, setChatHistory, mostra, speak, setIsLoading, contesto} = schermata;
    setIsLoading(true);
    mostra('Un momento, signore...');
    haParlatoLUtente();
    annotaParoleUtente(richiesta);

    const storia = [...chatHistory, {role: 'user', content: richiesta}];
    setChatHistory(storia);

    try {
        const risposta = await risolvi(daMandare(storia), contesto);
        setChatHistory([...storia, {role: 'assistant', content: risposta}]);
        annotaVoceJarvis();
        mostra(risposta);
        await speak(risposta);
    } catch (errore) {
        await scusati(errore, schermata);
    } finally {
        setIsLoading(false);
    }
}

/** Una registrazione: la si trascrive, e da lì è un messaggio come gli altri. */
export async function rispondiAllAudio(uri, schermata) {
    schermata.setIsLoading(true);
    schermata.mostra('Ascolto la registrazione...');
    let detto;
    try {
        detto = await trascrivi(uri);
        if (!detto) throw new Error('non si sente nessuna parola');
    } catch (errore) {
        await scusati(errore, schermata);
        schermata.setIsLoading(false);
        return;
    }
    await rispondiAlTesto(detto, schermata);
}

// Detto a voce e non in una finestra: dalla bolla una finestra non si vede.
async function scusati(errore, {mostra, speak}) {
    console.warn('Modalità a comandi:', errore);
    const scusa = `Signore, non ci sono riuscito: ${errore.message}`;
    mostra(scusa);
    await Promise.resolve(speak(scusa)).catch(() => {});
}
