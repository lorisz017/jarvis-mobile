// L'app intera, accesa. Nasce da un crash all'avvio della 4.0.0: una funzione
// importata che non esisteva più, e nessun controllo apriva la schermata.
import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {act, create} from 'react-test-renderer';
import * as mondo from './mondo.js';
import daVecchiaApp from './dati/dalla-3.6.5.json';
import App from '../App';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const fili = [];
globalThis.WebSocket = class {
    static OPEN = 1;
    constructor() { this.readyState = 1; this.mandati = []; fili.push(this); }
    send(x) { this.mandati.push(JSON.parse(x)); }
    close() { this.readyState = 3; }
};
mondo.file['/app/jarvis-state.json'] = '{"lingua":"it"}';
mondo.telefono.rispostaAvviso = 1;

const errori = [];
console.error = (...x) => {
    const testo = x.map(String).join(' ');
    if (!testo.includes('react-test-renderer is deprecated')) errori.push(testo);
};

const respiro = (ms = 60) => act(() => new Promise((r) => setTimeout(r, ms)));
const scritte = (n) => (typeof n === 'string' ? n : (n?.children || []).map(scritte).join(''));
const preme = (app, testo) => act(async () => {
    const tasto = app.root.findAll((n) => n.props?.onPress && typeof n.type === 'string' && scritte(n).includes(testo)).at(-1);
    assert.ok(tasto, `manca il tasto "${testo}"`);
    await tasto.props.onPress();
});
const schermo = (app) => scritte(app.root);

test('senza chiave: chiede quella, e appena c\'è la conversazione parte', async () => {
    let app;
    await act(async () => { app = create(<App/>); });
    await respiro();
    assert.match(schermo(app), /chiave Gemini|Gemini key/);
    await act(async () => app.root.findByType('TextInput').props.onChangeText('AIzaPROVA'));
    await act(async () => app.root.findAll((n) => n.props?.onPress && typeof n.type === 'string')[0].props.onPress());
    await respiro();
    assert.equal(fili.length, 1);
    await act(async () => app.unmount());
});

test('con la chiave: si accende, conversa, si tocca dappertutto e non cade', async () => {
    fili.length = 0;
    let app;
    await act(async () => { app = create(<App/>); });
    await respiro();
    assert.equal(fili.length, 1, 'una conversazione sola');
    await act(async () => {
        fili[0].onopen();
        fili[0].onmessage({data: '{"setupComplete":{}}'});
    });
    await act(async () => fili[0].onmessage({data: JSON.stringify({serverContent: {outputTranscription: {text: 'Bentornato, Signore.'}}})}));
    await respiro();
    assert.match(schermo(app), /Bentornato, Signore\./);

    await preme(app, '⋮');
    await preme(app, 'FUNZIONI');
    await preme(app, 'INFO');
    await respiro();
    assert.match(schermo(app), /4\.\d+\.\d+/);
    await preme(app, 'IMPOSTAZIONI');

    // L'importazione, com'è sul telefono: file, conferma, dati al loro posto.
    mondo.telefono.daAprire = JSON.stringify(daVecchiaApp);
    mondo.telefono.avvisi.length = 0;
    await preme(app, 'IMPORTA');
    await respiro();
    assert.match(mondo.telefono.avvisi[0].testo, /ricordi: 7/);
    assert.match(mondo.telefono.avvisi.at(-1).titolo, /Dati importati/);
    assert.match(schermo(app), /Messaggio 10/);
    await preme(app, 'ESPORTA');
    await respiro();
    assert.match(mondo.telefono.salvati[0].testo, /Ricordo di prova numero 7/);

    // La bolla accesa dall'importazione, poi trascinata su Rimuovi.
    assert.equal(mondo.telefono.bolla, true);
    await act(async () => mondo.emetti('jarvisOverlayRemoved'));
    await respiro();
    assert.equal(mondo.telefono.bolla, false);

    await preme(app, 'BOLLA');
    await preme(app, 'PULISCI');
    await preme(app, 'FERMA');
    await act(async () => app.unmount());
});

test('nessun errore di React per strada', () => assert.deepEqual(errori, []));
