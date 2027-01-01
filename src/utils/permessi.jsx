import {AppState} from 'react-native';

// Un permesso, prima si guarda e solo se manca si chiede.
//
// Chiederlo passa sempre dalla schermata dell'app, **anche quando è già stato
// dato**, e con l'app dietro Android non risponde finché non si rientra. Dalla
// bolla, "metti in calendario" restava appeso così. Guardarlo invece si può
// sempre.

/**
 * `guarda` e `chiedi` sono le due funzioni della libreria. Lancia un errore
 * che si può dire a voce se il permesso non c'è.
 */
export async function serveIlPermesso(nome, guarda, chiedi) {
    if ((await guarda()).granted) return;
    if (AppState.currentState !== 'active') {
        throw new Error(`manca il permesso per ${nome}, e da fuori non si può chiedere: apra l'app e riprovi da lì`);
    }
    if (!(await chiedi()).granted) throw new Error(`permesso per ${nome} negato`);
}
