// La ricerca sul web, con DuckDuckGo: nessuna chiave, nessuna quota.
//
// DuckDuckGo restituisce pagine HTML pensate per un browser, non per un
// programma: i risultati vanno estratti dal testo. Non è elegante, ma è
// l'unico modo di cercare sul web senza registrarsi da nessuna parte. A
// scrivere la risposta è poi il modello che sta già parlando.

const DDG_HTML_URL = 'https://html.duckduckgo.com/html/';
const DDG_LITE_URL = 'https://lite.duckduckgo.com/lite/';

// Senza uno User-Agent da browser DuckDuckGo risponde con una pagina vuota.
const BROWSER_UA =
    'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) ' +
    'Chrome/120.0.0.0 Mobile Safari/537.36';

// Le pagine sono scritte per un browser, che i simboli scritti in codice li
// scioglie da solo. Qui vanno sciolti a mano, altrimenti finiscono nel testo
// che il modello legge — e poi nella frase che viene pronunciata.
const ENTITA = {
    nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'",
    ndash: '–', mdash: '—', hellip: '…', laquo: '«', raquo: '»',
    lsquo: '\u2018', rsquo: '\u2019', ldquo: '\u201c', rdquo: '\u201d',
    egrave: 'è', eacute: 'é', agrave: 'à', ograve: 'ò', igrave: 'ì', ugrave: 'ù',
    euro: '€', deg: '°', middot: '·',
};

function decodeEntities(testo) {
    return String(testo)
        .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
        .replace(/&#(\d+);/g, (_, num) => String.fromCodePoint(parseInt(num, 10)))
        .replace(/&([a-z]+);/gi, (intero, nome) => {
            const sciolto = ENTITA[nome.toLowerCase()];
            return sciolto === undefined ? intero : sciolto;
        });
}

function ripulisci(html) {
    return decodeEntities(String(html).replace(/<[^>]*>/g, ''))
        .replace(/\s+/g, ' ')
        .trim();
}

// Esportata per poterla provare senza fare richieste di rete.
export function parseDuckDuckGo(html) {
    if (!html) return [];

    const risultati = [];
    let inAttesaDiBrano = null;

    // Si scorrono i link uno per uno invece di cercare titoli e riassunti con
    // due ricerche separate: le due pagine di DuckDuckGo mettono gli attributi
    // in ordine diverso, e accoppiare per posizione sbagliava gli abbinamenti
    // appena una riga usciva dallo schema.
    const tag = /<(a|td)\b([^>]*)>([\s\S]*?)<\/\1>/g;
    let m;

    while ((m = tag.exec(html)) !== null) {
        const attributi = m[2];
        const contenuto = ripulisci(m[3]);
        if (!contenuto) continue;

        if (/result__a|result-link/.test(attributi)) {
            inAttesaDiBrano = {titolo: contenuto, url: estraiUrl(attributi), brano: ''};
            risultati.push(inAttesaDiBrano);
        } else if (/result__snippet|result-snippet/.test(attributi)) {
            if (inAttesaDiBrano && !inAttesaDiBrano.brano) {
                inAttesaDiBrano.brano = contenuto;
            } else {
                risultati.push({titolo: '', url: '', brano: contenuto});
            }
        }

        if (risultati.length >= 8) break;
    }

    return risultati.filter((r) => r.titolo || r.brano);
}

// DuckDuckGo non mette l'indirizzo vero nel link: lo nasconde dentro un
// proprio rimando, nel parametro uddg.
function estraiUrl(attributi) {
    const href = /href="([^"]*)"/.exec(attributi);
    if (!href) return '';

    const grezzo = decodeEntities(href[1]);
    const rimando = /[?&]uddg=([^&"]+)/.exec(grezzo);
    const indirizzo = rimando ? decodeURIComponent(rimando[1]) : grezzo;

    if (indirizzo.startsWith('//')) return `https:${indirizzo}`;
    return indirizzo.startsWith('http') ? indirizzo : '';
}

// Al primo collaudo la richiesta è tornata con "Network request failed": non
// una risposta sbagliata, proprio una richiesta mai partita. Dato che da qui
// non si può provare — il proxy di sviluppo blocca DuckDuckGo — invece di
// indovinare quale sia la forma giusta si provano tutte quelle plausibili, e
// l'errore riporta cosa ha risposto ciascuna.
const TENTATIVI = [
    {nome: 'lite GET', url: DDG_LITE_URL, metodo: 'GET'},
    {nome: 'html GET', url: DDG_HTML_URL, metodo: 'GET'},
    {nome: 'html POST', url: DDG_HTML_URL, metodo: 'POST'},
];

const TIMEOUT_MS = 12000;

async function scarica(tentativo, query) {
    const {url, metodo} = tentativo;

    // Senza un limite di tempo una richiesta che non risponde lascia
    // J.A.R.V.I.S. muto a tempo indeterminato.
    const controller = new AbortController();
    const scadenza = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
        const opzioni = {
            method: metodo,
            signal: controller.signal,
            headers: {
                'User-Agent': BROWSER_UA,
                Accept: 'text/html,application/xhtml+xml',
                'Accept-Language': 'it-IT,it;q=0.9',
            },
        };

        let indirizzo = url;
        if (metodo === 'POST') {
            opzioni.headers['Content-Type'] = 'application/x-www-form-urlencoded';
            opzioni.body = `q=${encodeURIComponent(query)}`;
        } else {
            indirizzo = `${url}?q=${encodeURIComponent(query)}`;
        }

        const response = await fetch(indirizzo, opzioni);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        return await response.text();
    } finally {
        clearTimeout(scadenza);
    }
}

// Toglie a una pagina tutto quello che non è testo leggibile.
function testoDellaPagina(html) {
    return ripulisci(
        String(html)
            .replace(/<script[\s\S]*?<\/script>/gi, ' ')
            .replace(/<style[\s\S]*?<\/style>/gi, ' ')
            .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    );
}

async function leggiPagina(url) {
    const controller = new AbortController();
    const scadenza = setTimeout(() => controller.abort(), 9000);

    try {
        const response = await fetch(url, {
            signal: controller.signal,
            headers: {'User-Agent': BROWSER_UA, Accept: 'text/html'},
        });
        if (!response.ok) return '';
        return testoDellaPagina(await response.text()).slice(0, 2500);
    } catch (error) {
        return '';
    } finally {
        clearTimeout(scadenza);
    }
}

/** Restituisce i brani trovati pronti da riassumere, o null. */
export async function searchWithDuckDuckGo(query) {
    const problemi = [];
    let risultati = [];

    for (const tentativo of TENTATIVI) {
        try {
            risultati = parseDuckDuckGo(await scarica(tentativo, query));
            if (risultati.length) break;
            problemi.push(`${tentativo.nome}: nessun risultato`);
        } catch (error) {
            problemi.push(`${tentativo.nome}: ${error.message}`);
        }
    }

    if (!risultati.length) {
        const error = new Error(problemi.join('; '));
        error.tutteFallite = true;
        throw error;
    }

    // I riassunti di DuckDuckGo spesso descrivono il sito, non la notizia: al
    // collaudo c'erano i risultati giusti ma nessuno diceva chi avesse vinto.
    // Quindi si aprono davvero le prime pagine e si legge cosa c'è scritto.
    const daLeggere = risultati.filter((r) => r.url).slice(0, 3);
    const pagine = await Promise.all(daLeggere.map((r) => leggiPagina(r.url)));

    const pezzi = risultati.slice(0, 6).map((r, i) => {
        const lettura = pagine[daLeggere.indexOf(r)];
        const corpo = lettura ? `${r.brano}\n${lettura}` : r.brano;
        return `[${i + 1}] ${r.titolo}\n${corpo}`.trim();
    });

    return pezzi.join('\n\n');
}

// Versione pensata per essere usata come azione dal modello: restituisce il
// testo trovato senza riassumerlo, perché a riassumerlo sarà il modello
// stesso, e accorciato perché in una conversazione a voce un muro di testo
// costa tempo senza aggiungere niente.
export async function searchWebForTool(query) {
    try {
        const trovato = await searchWithDuckDuckGo(query);
        return trovato ? trovato.slice(0, 4000) : null;
    } catch (error) {
        console.warn('Ricerca come azione non riuscita:', error.message);
        return null;
    }
}
