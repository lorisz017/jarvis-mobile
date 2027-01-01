import {chiave} from './chiaviService';
import {chiediConLimite} from '../utils/rete';

// I tre comandi su GitHub: creare un repository, eliminarlo, leggere gli
// ultimi commit del progetto. Usano il token scritto in Impostazioni → Chiavi.

const PROGETTO = 'lorisz017/jarvis-mobile';

async function github(percorso, {metodo = 'GET', corpo} = {}) {
    const token = chiave('github');
    if (!token) throw new Error('manca il token di GitHub: si aggiunge da Impostazioni → Chiavi');

    const risposta = await chiediConLimite(`https://api.github.com${percorso}`, {
        method: metodo,
        headers: {
            authorization: `Bearer ${token}`,
            accept: 'application/vnd.github+json',
            ...(corpo ? {'content-type': 'application/json'} : {}),
        },
        ...(corpo ? {body: JSON.stringify(corpo)} : {}),
    }, {chi: 'GitHub'});

    // Un'eliminazione riuscita torna senza niente dentro.
    const testo = await risposta.text();
    let dati = null;
    try {
        dati = testo ? JSON.parse(testo) : null;
    } catch (errore) {
        // Una pagina di errore non è JSON: conta il codice qui sotto.
    }

    if (!risposta.ok) throw new Error(`GitHub ha risposto ${risposta.status}${dati?.message ? `: ${dati.message}` : ''}`);
    return dati;
}

/** L'indirizzo del repository appena creato. */
export async function creaRepository(nome) {
    const creato = await github('/user/repos', {metodo: 'POST', corpo: {name: nome, auto_init: true}});
    return creato.html_url;
}

/** Solo fra i repository di chi ha scritto il token: il nome non basta a toccarne altri. */
export async function eliminaRepository(nome) {
    const {login} = await github('/user');
    await github(`/repos/${encodeURIComponent(login)}/${encodeURIComponent(nome)}`, {metodo: 'DELETE'});
}

/** Gli ultimi commit, il più recente per primo: chi e cosa, su una riga. */
export async function ultimiCommit(quanti = 5) {
    const elenco = await github(`/repos/${PROGETTO}/commits?per_page=${Math.min(30, Math.max(1, quanti))}`);
    return elenco.map(({commit}) => ({
        autore: commit.author?.name || 'sconosciuto',
        titolo: commit.message.split('\n', 1)[0],
    }));
}
