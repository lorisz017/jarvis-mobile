import {Alert} from 'react-native';
import {risolviGiorno, elencaEventi, modificaEvento, eliminaEvento} from './deviceActions';
import {creaRepository, eliminaRepository, ultimiCommit} from './githubService';
import {aggiungiAllaLista, leggiLista, togliDallaLista} from './listeService';
import {aggiungiRicordo} from './memoryService';
import {annullaNotifiche, elencaNotifiche, programmaNotifica} from './notificationsService';
import {comandoTelefono, riproduciMusica, tastoMusica} from './overlayService';
import {searchWebForTool} from './webSearchService';
import {scegli} from '../utils/lingua';

// Un repository eliminato non torna: lo decide sempre un tasto premuto da
// lui, qualunque sia la strada da cui arriva la richiesta.
function confermaEliminazione(nome) {
    return new Promise((risolvi) => {
        Alert.alert(
            scegli('Eliminare il repository?', 'Delete the repository?'),
            scegli(
                `"${nome}" sparisce da GitHub con tutta la sua storia, e non si recupera.`,
                `"${nome}" disappears from GitHub with its whole history, and cannot be recovered.`
            ),
            [
                {text: scegli('Annulla', 'Cancel'), style: 'cancel', onPress: () => risolvi(false)},
                {text: scegli('Elimina', 'Delete'), style: 'destructive', onPress: () => risolvi(true)},
            ]
        );
    });
}

/**
 * Tutto quello che le azioni di tools.jsx possono usare. Una parte arriva
 * dalla schermata, perché tocca lo stato di React; il resto sta qui.
 *
 * È una sola per la conversazione e per i comandi: se ognuna si costruisse la
 * propria, aggiungere un'azione vorrebbe dire ricordarsi di due posti.
 */
export function contestoAzioni(dallaSchermata) {
    return {
        ...dallaSchermata,
        searchWeb: searchWebForTool,
        rememberFact: aggiungiRicordo,
        // Notifiche e promemoria
        scheduleNotification: programmaNotifica,
        listNotifications: elencaNotifiche,
        cancelNotifications: annullaNotifiche,
        // Calendario
        resolveDay: (parola) => risolviGiorno(parola, {ancheOggi: true}),
        listCalendarEvents: elencaEventi,
        updateCalendarEvent: modificaEvento,
        deleteCalendarEvent: eliminaEvento,
        // Liste
        addToList: aggiungiAllaLista,
        readList: leggiLista,
        removeFromList: togliDallaLista,
        // Musica e telefono
        playMusic: riproduciMusica,
        controlMusic: tastoMusica,
        phone: comandoTelefono,
        // GitHub
        creaRepository,
        eliminaRepository,
        ultimiCommit,
        confermaEliminazione,
    };
}
