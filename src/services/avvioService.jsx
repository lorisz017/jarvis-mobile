import {AudioModule, setAudioModeAsync} from 'expo-audio';
import * as Calendar from 'expo-calendar';
import * as Notifications from 'expo-notifications';
import {scegliVoceDiSistema} from './ttsService';

// Quello che va pronto una volta sola, quando l'app parte.

// Con l'app davanti una notifica si vede e si sente come con l'app chiusa.
Notifications.setNotificationHandler({
    handleNotification: () => Promise.resolve({
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
    }),
});

/** La sessione audio per registrare. In sottofondo, o dalla bolla sarebbe muta. */
export const audioPerRegistrare = () =>
    setAudioModeAsync({allowsRecording: true, playsInSilentMode: true, shouldPlayInBackground: true});

// Uno dopo l'altro: Android mostra una finestra per volta, e due richieste
// insieme vogliono dire che una delle due va persa.
async function chiediPermessi() {
    const permessi = [
        ['microfono', () => AudioModule.getRecordingPermissionsAsync(), () => AudioModule.requestRecordingPermissionsAsync()],
        ['notifiche', () => Notifications.getPermissionsAsync(), () => Notifications.requestPermissionsAsync()],
        ['calendario', () => Calendar.getCalendarPermissionsAsync(), () => Calendar.requestCalendarPermissionsAsync()],
    ];
    const esiti = {};
    for (const [nome, guarda, chiedi] of permessi) {
        try {
            // Già dato: niente domanda, che passerebbe dalla schermata.
            if ((await guarda()).granted) {
                esiti[nome] = true;
                continue;
            }
            // Il tetto è per il telefono che non rispondesse mai: l'app parte
            // lo stesso, e quel permesso lo richiederà chi ne ha bisogno.
            const esito = await Promise.race([chiedi(), new Promise((r) => setTimeout(r, 30000, null))]);
            esiti[nome] = Boolean(esito?.granted);
        } catch (errore) {
            console.warn(`Permesso ${nome}:`, errore);
            esiti[nome] = false;
        }
    }
    return esiti;
}

let giaPronta = null;

/** Permessi, sessione audio e voce di riserva. Chiamata due volte, lavora una. */
export function preparaApp() {
    giaPronta = giaPronta || (async () => {
        const permessi = await chiediPermessi();
        if (permessi.microfono) {
            await audioPerRegistrare().catch((errore) => console.warn('Sessione audio:', errore));
        }
        scegliVoceDiSistema();
        return permessi;
    })();
    return giaPronta;
}
