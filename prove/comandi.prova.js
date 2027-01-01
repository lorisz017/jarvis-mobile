// La modalità a comandi, GitHub, le altre app e l'avvio.
import test, {beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import * as mondo from './mondo.js';
import {rispondiAlTesto, rispondiAllAudio, senzaFormattazione} from '../src/services/comandiService';
import {contestoAzioni} from '../src/services/azioniService';
import {executeTool} from '../src/services/tools';
import {apriFotocamera, apriTelegram, apriYoutube} from '../src/services/appLauncher';
import {setChiave} from '../src/services/chiaviService';

globalThis.FormData = class { append() {} };
const gemini = (...parts) => ({dati: {candidates: [{content: {parts}}]}});
const chiama = (name, args) => ({functionCall: {name, args}});
const {risposte, richieste} = mondo.rete;

function schermata() {
    const s = {detti: [], mostrati: [], chatHistory: [{role: 'system', content: 'S'}], fatte: [], carico: []};
    s.setChatHistory = (x) => { s.chatHistory = x; };
    s.mostra = (x) => s.mostrati.push(x);
    s.speak = async (x) => { s.detti.push(x); };
    s.setIsLoading = (x) => s.carico.push(x);
    s.contesto = contestoAzioni({
        setNativeAlarm: async (h, m) => { s.fatte.push(`sveglia ${h}:${m}`); },
        setNativeTimer: async (x) => { s.fatte.push(`timer ${x}`); },
        callContact: async (n) => { s.fatte.push(`chiama ${n}`); return n; },
    });
    return s;
}

beforeEach(async () => {
    risposte.length = 0;
    richieste.length = 0;
    await setChiave('gemini', 'AIzaPROVA');
    await setChiave('groq', 'gsk_PROVA');
});

test('una domanda semplice: una richiesta, una risposta', async () => {
    const s = schermata();
    risposte.push(gemini({text: '**Buongiorno**, Signore.'}));
    await rispondiAlTesto('ciao', s);
    assert.deepEqual(s.detti, ['Buongiorno, Signore.']);
    assert.equal(richieste.length, 1);
    assert.ok(!richieste[0].indirizzo.includes('AIza'), 'la chiave non sta nell\'indirizzo');
    assert.equal(richieste[0].headers['x-goog-api-key'], 'AIzaPROVA');
    assert.deepEqual(s.chatHistory.map((m) => m.role), ['system', 'user', 'assistant']);
    assert.equal(s.carico.at(-1), false);
});

test('una catena chiesta un pezzo per volta si completa', async () => {
    const s = schermata();
    risposte.push(
        gemini(chiama('set_alarm', {hour: 8, minute: 0})),
        gemini(chiama('set_timer', {seconds: 600})),
        gemini({text: 'Fatto.'}),                       // si crede arrivato
        gemini(chiama('call_contact', {name: 'Marco'})), // riletta la richiesta
        gemini({text: 'Sveglia alle 8, timer di dieci minuti, e chiamo Marco.'}),
    );
    await rispondiAlTesto('sveglia alle 8, timer di 10 minuti e chiama Marco', s);
    assert.deepEqual(s.fatte, ['sveglia 8:0', 'timer 600', 'chiama Marco']);
    assert.deepEqual(s.detti, ['Sveglia alle 8, timer di dieci minuti, e chiamo Marco.']);
});

test('rete che cade a metà: quello che è fatto si dice', async () => {
    const s = schermata();
    risposte.push(gemini(chiama('set_alarm', {hour: 7, minute: 30})));
    await rispondiAlTesto('sveglia alle 7 e mezza', s);
    assert.deepEqual(s.detti, ['Sveglia impostata per le 07:30.']);
});

test('un modello che chiede azioni all\'infinito si ferma', async () => {
    const s = schermata();
    for (let i = 0; i < 30; i += 1) risposte.push(gemini(chiama('set_timer', {seconds: 60})));
    await rispondiAlTesto('timer', s);
    assert.ok(s.fatte.length <= 6, `${s.fatte.length} volte`);
});

test('Gemini giù: risponde Groq; giù anche lui, lo dice a voce', async () => {
    const s = schermata();
    risposte.push({stato: 503, dati: {}}, {dati: {choices: [{message: {role: 'assistant', content: 'Eccomi.'}}]}});
    await rispondiAlTesto('ci sei?', s);
    assert.deepEqual(s.detti, ['Eccomi.']);
    await rispondiAlTesto('e adesso?', s);
    assert.match(s.detti[1], /non ci sono riuscito/);
    assert.equal(s.carico.at(-1), false, 'la rotella si ferma');
});

test('una registrazione si trascrive; una vuota si dice', async () => {
    const s = schermata();
    risposte.push({dati: {text: ' che ore sono? '}}, gemini({text: 'Le tre.'}));
    await rispondiAllAudio('file:///voce.m4a', s);
    assert.equal(s.chatHistory[1].content, 'che ore sono?');
    assert.deepEqual(s.detti, ['Le tre.']);
    risposte.push({dati: {text: ''}});
    await rispondiAllAudio('file:///voce.m4a', s);
    assert.match(s.detti[1], /nessuna parola/);
    assert.equal(s.carico.at(-1), false);
});

test('la formattazione sparisce, i trattini veri no', () => {
    assert.equal(senzaFormattazione('# Titolo\n- uno\n* due\n**forte** e *piano* `cod`'), 'Titolo\nuno\ndue\nforte e piano cod');
    assert.equal(senzaFormattazione('costa 1-2 euro, il COVID-19, [sito](http://x.it)'), 'costa 1-2 euro, il COVID-19, sito');
    assert.equal(senzaFormattazione(null), '');
});

test('GitHub: elimina solo fra i suoi, e solo col tasto', async () => {
    await setChiave('github', 'ghp_PROVA');
    const ctx = schermata().contesto;
    mondo.telefono.rispostaAvviso = 0;
    assert.match(await executeTool('delete_github_repo', {name: 'prova'}, ctx), /annullata/);
    assert.equal(richieste.length, 0);
    mondo.telefono.rispostaAvviso = 1;
    risposte.push({dati: {login: 'qualcuno'}}, {stato: 204, testo: ''});
    assert.match(await executeTool('delete_github_repo', {name: '../altro/repo'}, ctx), /eliminato/);
    assert.equal(richieste[1].indirizzo, 'https://api.github.com/repos/qualcuno/..%2Faltro%2Frepo');
    assert.equal(richieste[1].method, 'DELETE');
    risposte.push({dati: [{commit: {author: {name: 'L'}, message: 'Uno\n\ncorpo'}}]});
    assert.equal(await executeTool('get_latest_commits', {}, ctx), 'Ultimi commit, dal più recente: L: Uno.');
    risposte.push({stato: 401, dati: {message: 'Bad credentials'}});
    await assert.rejects(executeTool('create_github_repo', {name: 'x'}, ctx), /401: Bad credentials/);
});

test('le altre app: prima l\'app, poi il browser', async () => {
    const {aperti} = mondo.telefono;
    aperti.length = 0;
    await apriTelegram();
    await apriYoutube('gatti & cani');
    await apriFotocamera();
    mondo.telefono.rifiuta = ['tg:', 'vnd.youtube:'];
    await apriTelegram();
    await apriYoutube();
    mondo.telefono.rifiuta = [];
    assert.deepEqual(aperti, [
        'tg://', 'vnd.youtube://results?search_query=gatti%20%26%20cani', 'android.media.action.STILL_IMAGE_CAMERA',
        'https://web.telegram.org/', 'https://www.youtube.com/',
    ]);
});
