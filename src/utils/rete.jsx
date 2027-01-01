// Le richieste di rete, tutte con un limite di tempo.
//
// Una richiesta senza scadenza, se il server tace, non finisce mai. Dentro
// l'app si vede girare la rotella; dalla bolla non si vede niente, e
// J.A.R.V.I.S. sembra morto.

const LIMITE_MS = 45000;

export async function chiediConLimite(indirizzo, opzioni = {}, {limite = LIMITE_MS, chi = ''} = {}) {
    const interruttore = new AbortController();
    const sveglia = setTimeout(() => interruttore.abort(), limite);

    try {
        return await fetch(indirizzo, {...opzioni, signal: interruttore.signal});
    } catch (errore) {
        // Una scadenza arriva come un "Aborted" che non dice niente.
        if (errore.name !== 'AbortError') throw errore;
        throw new Error(`${chi ? `${chi}: ` : ''}nessuna risposta entro ${Math.round(limite / 1000)} secondi`);
    } finally {
        clearTimeout(sveglia);
    }
}
