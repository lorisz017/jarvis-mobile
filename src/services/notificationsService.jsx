import * as Notifications from 'expo-notifications';
import {getLingua} from '../utils/lingua';

// === I mattoni di tutte le notifiche ===

/** Come si presenta una notifica dell'app; `dati` resta attaccato a lei. */
const aspetto = (titolo, testo, dati) => ({
    title: titolo || 'J.A.R.V.I.S.',
    body: testo,
    data: dati,
    sound: 'default',
    priority: Notifications.AndroidNotificationPriority.HIGH,
});

const programma = (content, trigger, altro = {}) =>
    Notifications.scheduleNotificationAsync({...altro, content, trigger});

/**
 * Quelle in attesa, senza il buongiorno: lui si accende e si spegne dalle
 * impostazioni, e a voce non si tocca né si elenca.
 */
async function inAttesa() {
    const tutte = await Notifications.getAllScheduledNotificationsAsync();
    return tutte.filter((n) => !n.content?.data?.buongiorno);
}

const annulla = async (quali) => {
    for (const {identifier} of quali) await Notifications.cancelScheduledNotificationAsync(identifier);
};

const dueCifre = (n) => String(n).padStart(2, '0');
const orario = (ore, minuti) => `${dueCifre(ore)}:${dueCifre(minuti)}`;

// ============================================================
// IL BUONGIORNO — una notifica ogni mattina all'ora scelta nelle
// impostazioni. Il testo non contiene il riepilogo: quello si prepara al
// tocco, così meteo e impegni sono quelli di quel momento e non quelli
// della sera prima.
// ============================================================

const ID_BUONGIORNO = 'jarvis-buongiorno';

export async function programmaBuongiorno(b) {
    try {
        await Notifications.cancelScheduledNotificationAsync(ID_BUONGIORNO);
    } catch (error) {
        // Non c'era.
    }
    if (!b?.attivo) return;
    const inglese = getLingua() === 'en';
    const testo = inglese
        ? 'Good morning, Sir. Your briefing is ready: tap to hear it.'
        : 'Buongiorno, Signore. Il riepilogo della giornata è pronto: tocchi per ascoltarlo.';
    await programma(
        aspetto('', testo, {buongiorno: true}),
        {type: 'daily', hour: b.ora, minute: b.minuto},
        {identifier: ID_BUONGIORNO}
    );
}

/** Le notifiche che arriveranno oggi, per il buongiorno: testo e ora. */
export async function notificheDiOggi() {
    const adesso = new Date();
    const oggi = adesso.getDay();
    const fine = new Date(adesso);
    fine.setHours(23, 59, 59, 999);
    const righe = [];
    for (const n of await inAttesa()) {
        const t = n.trigger || {};
        const testo = n.content?.body || '';
        if (t.type === 'daily') righe.push({quando: orario(t.hour, t.minute), testo});
        else if (t.type === 'weekly' && t.weekday === oggi + 1) righe.push({quando: orario(t.hour, t.minute), testo});
        else {
            const d = new Date(t.date ?? t.value ?? NaN);
            if (!Number.isNaN(d.getTime()) && d >= adesso && d <= fine) righe.push({quando: orario(d.getHours(), d.getMinutes()), testo});
        }
    }
    return righe.sort((a, b) => a.quando.localeCompare(b.quando));
}

// ============================================================
// NOTIFICHE PROGRAMMATE — quando, quante volte, con che parole.
//
// Il testo lo scrive il modello, con la sua voce di sempre ("Signore, alle
// 17 ha la riunione"): qui non si aggiunge niente davanti, se no diventa
// "Signore, Signore". Il quando può essere fra N secondi (anche 0, cioè
// adesso), oppure un giorno e un'ora; e può ripetersi ogni giorno, ogni
// settimana, o dal lunedì al venerdì.
//
// L'orario è preciso al minuto perché il manifest dichiara USE_EXACT_ALARM:
// senza, Android può ritardare una notifica di parecchi minuti per
// risparmiare batteria, e "alle 16:50" diventerebbe "verso le 17".
// ============================================================

const GIORNI_NOTIFICA = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const RIPETIZIONI = {
    none: '',
    daily: 'ogni giorno',
    weekly: 'ogni settimana',
    weekdays: 'dal lunedì al venerdì',
};

function quandoLeggibile(data) {
    return data.toLocaleDateString('it-IT', {weekday: 'long', day: 'numeric', month: 'long'}) +
        ' alle ' + data.toLocaleTimeString('it-IT', {hour: '2-digit', minute: '2-digit'});
}

/**
 * Programma una notifica. `giornoData` è un Date già risolto (il giorno), o
 * null quando si usa `secondi`. Restituisce la frase che dice cosa è stato
 * programmato.
 */
export async function programmaNotifica({testo, titolo, secondi, giornoData, ora, minuto = 0, ripeti = 'none'}) {
    const corpo = String(testo || '').trim();
    if (!corpo) throw new Error('manca il testo della notifica');
    const contenuto = aspetto(String(titolo || '').trim(), corpo, {jarvis: true, ripeti});
    const tipo = RIPETIZIONI[ripeti] !== undefined ? ripeti : 'none';

    // Adesso, o fra un po': nessuna ripetizione ha senso qui.
    if (giornoData == null && ora == null) {
        const s = Math.max(0, Math.round(Number(secondi) || 0));
        // Una notifica "fra N secondi", una volta programmata, non dice più a
        // che ora scade: la si segna adesso, se no non si può esportare.
        contenuto.data.alle = Date.now() + s * 1000;
        await programma(contenuto, s < 1 ? null : {type: 'timeInterval', seconds: s, repeats: false});
        if (s < 1) return 'Notifica mandata adesso.';
        return `Notifica programmata per ${quandoLeggibile(new Date(Date.now() + s * 1000))}.`;
    }

    const h = Number(ora ?? 9);
    const m = Number(minuto ?? 0);
    const quando = new Date(giornoData || new Date());
    quando.setHours(h, m, 0, 0);

    if (tipo === 'daily') {
        await programma(contenuto, {type: 'daily', hour: h, minute: m});
        return `Notifica programmata ogni giorno alle ${orario(h, m)}.`;
    }
    if (tipo === 'weekly' || tipo === 'weekdays') {
        // Android numera i giorni da 1 (domenica) a 7 (sabato).
        const giorni = tipo === 'weekly' ? [quando.getDay()] : [1, 2, 3, 4, 5];
        for (const g of giorni) {
            await programma(contenuto, {type: 'weekly', weekday: g + 1, hour: h, minute: m});
        }
        return tipo === 'weekly'
            ? `Notifica programmata ogni ${GIORNI_NOTIFICA[quando.getDay()]} alle ${orario(h, m)}.`
            : `Notifica programmata dal lunedì al venerdì alle ${orario(h, m)}.`;
    }

    if (quando.getTime() <= Date.now()) {
        return `${quandoLeggibile(quando)} è già passato: chiedi all'utente se intendeva un altro giorno.`;
    }
    await programma(contenuto, {type: 'date', date: quando});
    return `Notifica programmata per ${quandoLeggibile(quando)}.`;
}

/** Le notifiche in attesa, ognuna con il suo quando e la sua ripetizione. */
export async function elencaNotifiche() {
    const programmate = await inAttesa();
    if (!programmate.length) return 'Non ci sono notifiche né promemoria in attesa.';
    const righe = programmate.map((n) => {
        const t = n.trigger || {};
        const testo = n.content?.body || 'promemoria';
        if (t.type === 'daily') return `"${testo}" ogni giorno alle ${orario(t.hour, t.minute)}`;
        if (t.type === 'weekly') return `"${testo}" ogni ${GIORNI_NOTIFICA[(t.weekday || 1) - 1]} alle ${orario(t.hour, t.minute)}`;
        const valore = t.date ?? t.value;
        const data = valore != null ? new Date(valore) : null;
        return data && !Number.isNaN(data.getTime()) ? `"${testo}" ${quandoLeggibile(data)}` : `"${testo}"`;
    });
    return righe.join('; ') + '.';
}

// Il "quando" di una notifica in una forma che non dipende dalla libreria:
// è quella che va nel file esportato. Null se l'ora non si può sapere.
function quandoDi(n) {
    const t = n.trigger || {};
    if (t.type === 'daily') return {tipo: 'ogni giorno', ora: t.hour, minuto: t.minute};
    if (t.type === 'weekly') return {tipo: 'ogni settimana', giorno: t.weekday, ora: t.hour, minuto: t.minute};
    const alle = Number(new Date(t.date ?? t.value ?? n.content?.data?.alle ?? NaN));
    return Number.isFinite(alle) ? {tipo: 'data', alle} : null;
}

/**
 * Le notifiche in attesa, pronte per il file. Il buongiorno no: rinasce dalle
 * impostazioni. `senzaOra` conta quelle che non si possono portare via.
 */
export async function notificheDaEsportare() {
    const programmate = await inAttesa();
    const notifiche = programmate
        .map((n) => ({titolo: n.content?.title || '', testo: n.content?.body || '', quando: quandoDi(n)}))
        .filter((n) => n.quando && n.testo);
    return {notifiche, senzaOra: programmate.length - notifiche.length};
}

/** Riprogramma quelle di un file: niente doppioni, niente già passate. */
export async function ripristinaNotifiche(notifiche) {
    const impronta = (n) => JSON.stringify([n.testo, n.quando.tipo, n.quando.alle, n.quando.giorno, n.quando.ora, n.quando.minuto]);
    const giaPresenti = new Set((await notificheDaEsportare()).notifiche.map(impronta));
    let rimesse = 0;
    let scadute = 0;
    for (const n of notifiche) {
        const q = n.quando;
        if (q.tipo === 'data' && q.alle <= Date.now()) {
            scadute += 1;
            continue;
        }
        if (giaPresenti.has(impronta(n))) continue;
        giaPresenti.add(impronta(n));
        await programma(
            aspetto(n.titolo, n.testo, {jarvis: true, ...(q.tipo === 'data' ? {alle: q.alle} : {})}),
            q.tipo === 'data' ? {type: 'date', date: new Date(q.alle)}
                : q.tipo === 'ogni giorno' ? {type: 'daily', hour: q.ora, minute: q.minuto}
                    : {type: 'weekly', weekday: q.giorno, hour: q.ora, minute: q.minuto}
        );
        rimesse += 1;
    }
    return {rimesse, scadute};
}

/** Annulla quelle il cui testo contiene `filtro`; senza filtro, tutte. */
export async function annullaNotifiche(filtro) {
    const cercato = String(filtro || '').toLowerCase().trim();
    if (!cercato) {
        const tutte = await inAttesa();
        await annulla(tutte);
        return tutte.length ? `Annullate tutte le notifiche in attesa (${tutte.length}).` : 'Non c\'era niente da annullare.';
    }
    const programmate = await inAttesa();
    const scelte = programmate.filter((n) =>
        `${n.content?.title || ''} ${n.content?.body || ''}`.toLowerCase().includes(cercato));
    await annulla(scelte);
    return scelte.length
        ? `Annullate ${scelte.length === 1 ? 'una notifica' : `${scelte.length} notifiche`}: ${scelte.map((n) => `"${n.content?.body}"`).join('; ')}.`
        : `Nessuna notifica in attesa contiene "${filtro}".`;
}
