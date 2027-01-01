// Le azioni chieste dalla bolla, cioè con l'app dietro. Al collaudo della
// 4.0.1 un evento chiesto da fuori restava appeso fino al rientro nell'app.
import test, {beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import * as mondo from './mondo.js';
import {executeTool} from '../src/services/tools';
import {contestoAzioni} from '../src/services/azioniService';
import {createCalendarEvent} from '../src/services/deviceActions';
import {callContact, sendWhatsAppToContact} from '../src/services/contactsService';
import {buildBriefing} from '../src/services/briefingService';

const ctx = contestoAzioni({createCalendarEvent, callContact, sendWhatsAppToContact});
// Un'azione appesa non deve appendere anche la prova.
const entro = (promessa) => Promise.race([
    promessa, new Promise((_, no) => setTimeout(() => no(new Error('APPESA: aspetta il rientro nell\'app')), 400)),
]);

beforeEach(() => {
    mondo.AppState.currentState = 'background';
    mondo.permessi.dati = true;
    mondo.permessi.chiesti = 0;
});

for (const [nome, args, atteso] of [
    ['create_calendar_event', {day: 'domani', hour: 15, minute: 0, title: 'Prova'}, /Ho aggiunto "Prova"/],
    ['list_calendar_events', {day: 'domani'}, /Dentista/],
    ['update_calendar_event', {title: 'dentista', day: 'domani', new_hour: 17}, /Diventerebbe/],
    ['delete_calendar_event', {title: 'dentista', day: 'domani'}, /Chiedi all'utente/],
    ['call_contact', {name: 'Marco'}, /Chiamo Marco/],
    ['send_whatsapp', {name: 'Marco', message: 'arrivo'}, /messaggio per Marco/],
]) {
    test(`${nome} dalla bolla risponde subito`, async () => {
        assert.match(await entro(executeTool(nome, args, ctx)), atteso);
        assert.equal(mondo.permessi.chiesti, 0, 'un permesso già dato non si richiede');
    });
}

test('il riepilogo dalla bolla non si blocca', async () => {
    assert.ok(await entro(buildBriefing('Roma')));
});

test('senza permesso: da fuori lo dice, dentro l\'app lo chiede', async () => {
    mondo.permessi.dati = false;
    const crea = () => entro(executeTool('create_calendar_event', {day: 'domani', hour: 9, title: 'X'}, ctx));
    await assert.rejects(crea(), /apra l'app/);
    await assert.rejects(entro(executeTool('call_contact', {name: 'Marco'}, ctx)), /apra l'app/);
    mondo.AppState.currentState = 'active';
    await assert.rejects(crea(), /negato/);
    assert.equal(mondo.permessi.chiesti, 1);
});
