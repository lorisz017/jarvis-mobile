# Come si lavora su questo progetto

Appunti di lavoro fra lorisz017 e Claude. Non è documentazione del codice —
per quella ci sono `README.md` e `STATO_FUNZIONI.md`. Qui stanno le cose che
altrimenti vivrebbero solo nella conversazione, e che si perdono quando la
conversazione viene compattata.

## ⭐ DA LEGGERE PER PRIMO — a che punto siamo (1° gennaio 2027)

Questo repository è nato oggi, vergine e non fork. Il codice viene dal vecchio
(`lorisz017/jarvis-app`), ripulito di tutto quello che non era suo o del
modello di Expo. La prima versione è la **4.0.0**: per Android è
un'app nuova, pacchetto `com.lorisz017.jarvis`, che si installa **accanto**
alla vecchia.

**La 4.0.0 (commit `cdffa74`) cade all'avvio**: una pulizia aveva tolto
`onOverlayRemoved` insieme alla funzione accanto, e nessun controllo accendeva
la schermata. Corretta nella **4.0.1 / `versionCode 2`**, con
`prove/schermata.prova.js` che monta l'app intera. Quella prova ha trovato
anche un giro infinito nelle impostazioni, che c'era già nell'app vecchia.

**La sequenza, e dove si è arrivati:**

1. ✅ Dati esportati dall'app vecchia (7 ricordi, 11 messaggi, nota di 49
   caratteri, impostazioni). **Il file e l'app vecchia si tengono** finché la
   nuova non è provata.
2. ✅ Codice pulito, Android rifatto dal modello di Expo, sicurezza, prove.
3. ✅ **La firma.** Creata dal workflow *Crea la firma* del privato
   (`lorisz017/jarvis-app-build`, run 53148026892) e messa da lui nel secret
   `JARVIS_FIRMA` **di quel repository soltanto**. La sua impronta, che è
   pubblica, sta in `strumenti/impronta-firma.txt`: build e release si fermano
   se la firma è un'altra. **Se ne crea una sola nella vita dell'app.**
   Mai in chat, mai nel codice.
   **Nel pubblico non l'ha voluta mettere** ("guarda che quella repo è
   pubblica"), e alla build non serve. Alla prima release si decide: o il
   secret anche lì (è cifrato, ma la scelta è sua), o APK senza chiavi
   compilato nel privato e caricato a mano da lui.
4. ✅ **La 4.0.1 è confermata da lui** ("va praticamente tutto"):
   **`funzionante` = `1ded427`**. Anche gli eventi cancellati ora spariscono
   da Google Calendar. Le liste non le ha provate, ma le dà per buone.
   L'app vecchia la può disinstallare.
5. **La 4.0.2 / `versionCode 3`**, su `main`, da mettere in una build quando
   lo chiede: dalla bolla calendario, chiamate e WhatsApp restavano appesi
   fino al rientro (il permesso si richiedeva ogni volta).
6. Alla conferma: `funzionante` sul suo commit, poi la release quando lo dice
   lui. Il repository vecchio lo cancella lui, dal browser.

**Dopo, in lista:** leggere e rispondere ai messaggi (build a parte: sono
testo scritto da altri, vanno trattati come il web); le due colonne sul tablet
in orizzontale (non ha ancora risposto se le vuole). **Scartati da lui**: i
suoni dell'interfaccia, la parola di attivazione, le ore di silenzio.

## Che cos'è

J.A.R.V.I.S. Mobile: un assistente vocale Android in italiano, che oltre a
rispondere **agisce sul telefono** — sveglie, timer, chiamate, messaggi,
navigazione, calendario.

L'idea viene da **[FatihMakes/Mark-LIII](https://github.com/FatihMakes/Mark-LIII)**,
un assistente desktop in Python. Non è codice di partenza: va nei crediti come
ringraziamento, e la nota sulla sua licenza CC BY-NC (che non si combina con
MIT) sta in fondo al README, sotto Licenza. Il più avanzato dei suoi è
`Mark-LVIII` (lo stesso repository, rinominato man mano), con lo stesso modello
Live nostro. È anche la migliore documentazione che abbiamo: quando qualcosa
qui non funziona e lì sì, **conviene leggere come lo fa lui**. **Le idee si
leggono, il codice non si copia.**

**L'indipendenza, com'è stata verificata**, se servisse rifarlo: confronto di
ogni file con tutte le versioni dell'autore originale, non solo l'ultima. In
comune restano il testo standard della licenza MIT, i nomi degli attributi del
manifest, i file del modello di Expo (licenza 0BSD, non chiede attribuzione) e
le forme obbligate della lingua (`useEffect(() => {`). Nessun blocco di
codice. **Non si riporta qui niente dal repository vecchio senza guardare di
chi è.**

## La sicurezza, e le regole che ne vengono

- **Il sì lo controlla il codice** (`confermeService.jsx`). Un'azione
  distruttiva si propone con `proponi`, e si esegue solo se `verdetto` dice
  "si": stessa azione, pochi minuti fa, lui ha parlato dopo la domanda, e le
  sue parole sono un sì. Un'azione distruttiva nuova passa di qui.
- **Le parole dell'utente** si annotano in due posti soli: la trascrizione del
  microfono e il campo di testo. Mai il testo che l'app manda da sé (il
  riepilogo, le note), mai quello che viene da fuori.
- **Testo scritto da altri**: si marca come fa `dalWeb` in `tools.jsx`, e si
  chiama `annotaTestoEsterno()`. Vale per il web e varrà per i messaggi.
- **A telefono bloccato** (`Blocco.kt`, `telefonoBloccato()`) le azioni
  sull'elenco `SERVE_SBLOCCATO` si rifiutano. Un'azione nuova che legge o tocca
  dati personali va aggiunta lì.
- **Le chiavi** stanno in `expo-secure-store`, cifrate. Niente copie in Google:
  `allowBackup` spento e `niente_copie.xml`.
- **Il formato del file esportato** (`jarvis-mobile-dati`, `formato: 1`) non si
  cambia: si può aggiungere, non togliere. `prove/dati/dalla-3.6.5.json` è un
  file della vecchia app, e la prova che lo importa deve passare sempre.

## Com'è fatto

React Native 0.81 con Expo SDK 54, ma in **bare workflow**: la cartella
`android/` è committata nel repository. Ha una conseguenza che costa una
giornata a scoprirla da soli:

- **Nessuno esegue il prebuild**, quindi le impostazioni native in
  `app.config.js` — permessi, temi — vengono **ignorate**. Un permesso nuovo
  va scritto a mano in `android/app/src/main/AndroidManifest.xml`.
- La versione che finisce nell'APK è `versionName` in
  `android/app/build.gradle`. Va alzata in **tre posti**: lì (con
  `versionCode`), in `package.json`, e in `APP_VERSION` in
  `SettingsModal.jsx`. La release si ferma se non combaciano.
- Le dipendenze sono fissate da `package-lock.json`: si aggiungono con `npm
  install`, che da qui funziona, e il lock va committato.
- **L'icona è generata da codice**, da `strumenti/icona.py`. Non c'è nessuna
  libreria di immagini in questo ambiente, quindi i PNG sono scritti a mano
  con `zlib`. Il disegno è il radar dell'app: ogni elemento è una funzione
  che dice quanta luce accende un punto, i bordi si calcolano invece che
  campionarli — così restano netti anche a 48 pixel — e la luce si somma,
  che è quello che fa sembrare l'icona accesa invece che disegnata.
  `python3 strumenti/icona.py` rifà tutte le densità e il logo d'avvio, `anteprima 512 file.png`
  ne fa una sola grande da guardare. L'area sicura di un'icona adattiva è il
  cerchio centrale, un terzo del raggio del lato: fuori di lì ogni telefono
  taglia in modo diverso, e sotto una certa misura i dettagli fini (tacche,
  reticolo) vanno tolti o diventano sporcizia.

### Il percorso di una richiesta (modalità a comandi)

1. **Si parla** → la registrazione va a Whisper su Groq e torna trascritta.
2. **Ragiona** → il testo va a Gemini, con l'elenco delle azioni disponibili.
   Groq resta sotto come riserva.
3. **Agisce** → se il modello chiede delle azioni, l'app le esegue in ordine
   e le conferma tutte insieme.
4. **Risponde** → la voce di Edge legge la risposta, con Deepgram sotto e la
   voce di sistema in fondo.

La **conversazione continua** non fa niente di tutto questo: una connessione
aperta con Gemini Live, audio che entra ed esce a flusso, un modello solo che
ascolta e risponde con la propria voce.

Dalla stessa connessione passa anche **quello che vede la fotocamera**:
`realtimeInput.video` sta accanto ad `audio`, con `image/jpeg` e un
fotogramma al secondo — è il ritmo che consiglia Google, di più è banda
buttata. Le foto della fotocamera sono enormi rispetto a quello che serve,
quindi si chiede al telefono quali misure sa fare e si prende la più piccola
sopra i 640 pixel: sotto, il modello non distingue più le scritte. Uno scatto
per volta, se no un telefono lento accoda fotogrammi che non guarderà
nessuno.

Dallo stesso canale passa anche **lo schermo del telefono** (da dicembre,
chiesto da lui dopo una partita a scacchi: la condivisione schermo di Gemini
non gli bastava, la fotocamera di J.A.R.V.I.S. puntata sulla scacchiera sì).
Si accende dall'occhio, tasto SCHERMO. È la `MediaProjection` di Android, la
stessa delle app di registrazione: la finestra di sistema chiede il permesso,
lo schermo viene copiato su un display invisibile e se ne legge un'immagine
al secondo — solo quando cambia qualcosa, perché il display ne produce una
nuova solo allora. Lato corto 720 pixel, JPEG al 60%. Tre regole che vengono
da Android 14 e non si aggirano:

- **Il servizio va in primo piano col tipo `mediaProjection` *prima* di
  chiedere la proiezione**, e solo dopo il sì nella finestra. Al contrario
  lancia un'eccezione.
- **La richiamata si registra prima di creare il display**, altrimenti
  `createVirtualDisplay` lancia un'eccezione.
- **Il permesso vale una volta sola**: ogni condivisione rifà la domanda.

È un **servizio a parte** (`JarvisScreenService`), non un tipo in più sul
servizio della bolla: quello è confermato, e cambiare tipo a un servizio già
partito da dietro le altre app è proprio il genere di cosa che Android
rifiuta. La condivisione **accende la bolla** se è spenta, perché è lei che
tiene viva la conversazione fuori dall'app — e guardare lo schermo dall'app
stessa non servirebbe a niente.

Con le immagini, una sessione Live senza compressione ha un tetto di pochi
minuti: per questo la configurazione chiede `contextWindowCompression` con
la finestra scorrevole. Messo insieme allo schermo, **non verificato contro
la documentazione** (il sito di Google non è raggiungibile da qui): se la
conversazione non si aprisse più, è la prima cosa da togliere.

**La conversazione è la modalità normale.** Quella a comandi esiste ancora ma
va chiesta: si accende da Impostazioni → Modalità comandi, e solo allora
compare in cima alla schermata la leva per passare dall'una all'altra.

La scelta è sua, presa dopo averle confrontate sullo stesso compito: quattro
azioni insieme (due sveglie, un timer, una chiamata) la conversazione le ha
fatte in un istante, la modalità a comandi ci ha messo qualche secondo e ne ha
completate due. E si sente anche da come parla: in conversazione il modello
riceve la voce, con tono e pause, mentre a comandi riceve un testo trascritto
e ripulito di tutto.

La leva non è una preferenza da ricordare — spostarla apre o chiude davvero la
sessione, e una sessione che si chiude da sola la riporta indietro, così
quello che si vede e quello che succede restano la stessa cosa. Ogni modalità
mostra la sua parte: il campo di testo appartiene ai comandi, e in
conversazione il radar apre e chiude la sessione.

Interrompere J.A.R.V.I.S. mentre parla non aspetta che se ne accorga il
server: l'app misura quanto entra dal microfono e si zittisce da sola. La
soglia sta a 0,04 perché la voce vera misura molto meno di quanto sembri a
orecchio, ed è protetta da due pezzi consecutivi sopra soglia più la
cancellazione dell'eco della sorgente da telefonata. **Se dovesse
interrompersi da solo, la soglia va alzata; se non si ferma quando gli si
parla sopra, abbassata.**

"Sta parlando" vuol dire però **l'altoparlante**, non il server: Gemini manda
un turno molto più in fretta di quanto lo si ascolti, e quando smette di
mandare ce ne sono ancora secondi da sentire. Si stima dai byte consegnati
all'altoparlante, e anche il congedo si regola su quello — prima poteva
chiudere l'app a metà frase.

### La sera in cui la voce si accavallava, e cosa NON era

Su un OPPO e su un telefono più vecchio la voce usciva incomprensibile: la
richiesta sentita due volte, parole vecchie sopra le nuove. Sullo Xiaomi non
succedeva. Sono state percorse due strade sbagliate prima di quella giusta, e
**non vanno ripercorse**:

- *Che quei telefoni non cancellassero l'eco*, e l'app si sentisse parlare.
  Smentita dalla riga di diagnosi: l'eco lì è cancellabile e le interruzioni
  decise dall'app erano zero.
- *Che fosse il modo audio* — uscita dichiarata come musica invece che come
  voce. Provata per una build: il telefono è finito in modo conversazione con
  l'uscita forzata sulla cassa, la riga diceva "eco cancellato"… e il difetto
  era identico. Tolto tutto: cambiava il volume di riferimento (quello delle
  telefonate invece dei video) senza risolvere niente.

Nel mezzo è stato anche **trattenuto il microfono** mentre lui parlava, per
non fargli sentire la propria voce: era la correzione giusta per il problema
sbagliato e ha fatto un danno peggiore — 741 pezzi su 1783 mai arrivati al
modello, cioè frasi col buco in mezzo, che per chi ascolta a flusso sono due
frasi. Anche quello è stato tolto. **Il microfono va sul filo sempre.**

Era tutt'altro: **erano due conversazioni aperte insieme** — e da lì discende
anche l'altro sintomo, quello che sembrava scollegato: *"all'inizio non si
sente l'audio, poi esco e rientro e si sente"*. Il microfono e l'altoparlante
nativi sono **uno solo per tutta l'app**. Quando una sessione superata viene
fermata, rilascia l'altoparlante **di sotto a quella viva**: da lì in poi i
pezzi di voce arrivano e vengono buttati, il testo compare, il modello
risponde, e non si sente niente. Uscire e rientrare funzionava perché ne
faceva nascere uno nuovo. Perciò: **una sessione rilascia microfono e
altoparlante solo se sono ancora suoi.** Vedi anche la trappola sulla
serratura fatta con uno stato di React, più sotto.

La morale, che vale oltre questo caso: i numeri in **Impostazioni → Info**
hanno chiuso due teorie in dieci secondi l'una, e ogni volta la risposta
stava nella parte della riga che non si stava guardando. **Prima di toccare
una soglia si guarda lì, e si legge tutta la riga.**

Quella riga adesso dice quattro cose, e ognuna si è guadagnata il posto:

- **Conversazioni aperte** — deve dire 1. Se dice di più, ne sono nate altre e
  il difetto è tornato.
- **Microfono e altoparlante** — accesi o fermi. Un altoparlante *fermo* a
  conversazione aperta è la differenza fra "non risponde" e "risponde e non si
  sente".
- **Pezzi dal microfono e di voce** — distinguono "non è successo" da "quel
  codice non è mai girato".
- **Interruzioni decise dall'app e dal server.**

### Dove sta cosa

| File | Cosa fa |
|---|---|
| `src/services/azioniService.jsx` | Quello che le azioni possono usare, uguale per conversazione e comandi |
| `src/services/comandiService.jsx` | La modalità a comandi: trascrizione, ragionamento, ciclo delle azioni |
| `src/services/confermeService.jsx` | Il sì dell'utente, e il testo scritto da altri |
| `src/services/avvioService.jsx` | Permessi, sessione audio e voce di riserva, una volta per avvio |
| `src/services/geminiChatService.jsx` | Traduce fra il formato di Groq e quello di Gemini, nei due sensi |
| `src/services/liveService.jsx` | La conversazione continua e l'interruzione |
| `src/components/ModeSwitch.jsx` | La leva fra le due modalità |
| `src/components/FoglioLiquido.jsx` | L'apertura dei pannelli: vetro sul fondo, foglio che sale |
| `src/components/TastoLiquido.jsx` | Il tasto che si abbassa e si vela sotto il dito |
| `src/components/Occhio.jsx` | La fotocamera al posto del radar, un fotogramma al secondo |
| `src/components/Schermo.jsx` | Il riquadro mentre guarda lo schermo del telefono |
| `src/services/schermoService.jsx` | Il ponte con la condivisione dello schermo nativa |
| `src/components/Avviso.jsx` | L'avviso che si toglie toccando fuori |
| `src/components/ResponseBox.jsx` | L'ultima risposta: scorre, si seleziona, si copia col doppio tocco |
| `src/components/ActivityLog.jsx` | Il registro: segue la conversazione, si ferma se si risale |
| `src/services/tools.jsx` | Le 29 azioni: schema per il modello ed esecuzione |
| `src/services/ttsService.jsx` | La catena della voce e il pareggiamento del volume |
| `src/services/edgeTtsService.jsx` | La voce di Edge |
| `src/services/webSearchService.jsx` | Ricerca via DuckDuckGo, con lettura delle pagine |
| `src/services/deviceActions.jsx` | Sveglie, timer, meteo, calendario |
| `src/services/overlayService.jsx` | Il ponte con la bolla nativa, e la chiamata dell'assistente digitale |
| `src/services/memoryService.jsx` | La memoria personale: la nota e i ricordi |
| `src/services/backupService.jsx` | Esportare e importare tutto in un file JSON, chiavi escluse |
| `src/services/listeService.jsx` | Le liste, in un file sul telefono |
| `src/services/chiaviService.jsx` | Le chiavi API: quelle scritte a mano e quelle compilate dentro |
| `src/components/Benvenuto.jsx` | Il primo avvio di chi non ha le chiavi nell'APK |
| `src/utils/constants.jsx` | Il prompt di sistema, costruito con la memoria dentro |
| `src/utils/misure.jsx` | Le misure che dipendono dallo schermo: telefono, telefono girato, tablet |
| `src/utils/lingua.jsx` | La lingua dell'interfaccia, italiano o inglese: `scegli('it', 'en')` e `useLingua()` |
| `src/utils/rete.jsx` | Le richieste di rete con una scadenza |
| `src/utils/sha256.jsx`, `base64.jsx` | Funzioni pure, verificate contro Node |
| `prove/` | L'app vera sopra un telefono finto: `node prove/esegui.mjs` |
| `strumenti/privato/` | I due workflow del repository privato, da copiare lì |
| `android/.../overlay/` | Il codice nativo: bolla, servizio, audio a flusso, schermo (`JarvisScreenService`) |

Il codice nativo è registrato **a mano** in `MainApplication.kt`
(`packages.add(JarvisOverlayPackage())`): non essendo una libreria di
terze parti, non viene agganciato in automatico.

## I fornitori, e i loro limiti

| Servizio | A cosa serve | Limite da ricordare |
|---|---|---|
| **Groq** | Trascrizione (Whisper), ragionamento di riserva | **8000 token al minuto.** Una sola richiesta di quest'app ne consuma ~3000 |
| **Gemini** | Ragionamento, conversazione continua, vista | Tetto alto. La **ricerca Google** però non è nel piano gratuito |
| **Edge** | Voce principale | Nessuna chiave, nessuna quota. **Non è una API ufficiale** |
| **Deepgram** | Voce di riserva | $200 di credito che non scade. Ottimizzata per la latenza, non per la qualità |
| **DuckDuckGo** | Ricerca sul web | Nessuna chiave. Pagine HTML da leggere, non una API |
| **Open-Meteo** | Meteo | Nessuna chiave |

Scartati, e perché — per non ripercorrerli:

- **Tavily** — funzionerebbe, ma era una registrazione in più per un problema
  che DuckDuckGo risolve senza chiedere niente.
- **Kokoro** (open source, illimitato) — ha un difetto aperto: le voci
  italiane pronunciano con accento inglese.
- **ElevenLabs** — la voce migliore in assoluto, ma 10.000 crediti al mese
  sono dieci minuti di parlato.
- **Sintesi vocale di Gemini** — provata e tolta: suona peggio di Deepgram e
  ci mette molto di più, perché genera l'audio con una richiesta completa al
  modello invece che con un servizio fatto per parlare.
- **Speechify** (50.000 caratteri al mese, senza carta, prima nelle
  classifiche indipendenti) e **Cartesia Sonic-3** (20.000 al mese) — **non
  scartati**: sono il piano B se la voce di Edge si chiude.

## Le trappole di Android, imparate una alla volta

Ognuna di queste è costata almeno una build, alcune parecchie:

- `Linking.sendIntent` manda ogni numero come **decimale**, quindi gli intent
  che leggono interi (`SET_ALARM`, `SET_TIMER`) si ritrovano i valori di
  default **senza dare errore**. Si usa `expo-intent-launcher`.
- Un servizio in primo piano ottiene il tipo **microfono** solo se l'app è in
  primo piano **nel momento in cui il servizio parte**. Farlo partire mentre
  si esce — il momento ovvio per una bolla — è l'unico che Android rifiuta, e
  l'eccezione esce da `onCreate` portandosi giù l'applicazione.
- Per riprodurre audio da fuori serve **anche** il tipo riproduzione
  multimediale. Senza, Android fa partire l'audio e non lo manda da nessuna
  parte.
- Prima di riprodurre si esce dalla modalità registrazione: finché la
  sessione è impegnata dal microfono, si può suonare nel vuoto.
- Un'app in secondo piano **non può aprire la schermata di un'altra app**.
  Impostare una sveglia apre l'orologio, e da lì ogni azione successiva della
  catena viene scartata in silenzio. Il permesso di sovrapposizione è
  l'eccezione prevista: si torna davanti, e si **aspetta di esserci davvero**.
- La conversazione continua sopravvive all'uscita dall'app **solo se c'è un
  servizio in primo piano**: è quello che tiene vivo il processo e mantiene il
  permesso del microfono. Al primo collaudo funzionava per caso, perché la
  bolla era accesa; ora la conversazione accende da sé il servizio che le
  serve, invece di dipendere da un interruttore che non la riguarda.
- Ogni richiesta di rete vuole un limite di tempo. Dentro l'app una richiesta
  bloccata sembra lenta; da una bolla non c'è schermo, ed è indistinguibile
  da un'app morta.
- Le richieste che comportano azioni vogliono una **temperatura bassa**. Col
  valore predefinito il modello ripianifica ogni volta la stessa frase in modo
  diverso, e quale azione sopravviva a una catena diventa un sorteggio.
- In Kotlin gli **apici singoli sono un carattere**, non una stringa.
- **Svuotare una `AudioTrack` da un thread mentre un altro ci sta scrivendo è
  una corsa**, e il pezzo già consegnato esce lo stesso, *dopo*: si sentono
  parole vecchie sopra le nuove. Si scrive a fette (40 ms) ricontrollando fra
  l'una e l'altra, e svuotamento e arresto si fanno **sullo stesso thread che
  scrive**. Per l'arresto non è nemmeno una questione di suono: rilasciare la
  traccia mentre qualcuno ci scrive dentro è un modo di far cadere l'app.
- **Una serratura fatta con uno stato di React non chiude niente.** Aprire la
  conversazione passa per una funzione che aspetta — il permesso della bolla,
  l'altoparlante, la connessione — e in tutto quel tratto lo stato a schermo
  dice ancora "spenta". Su un telefono lento quell'attesa dura abbastanza
  perché un secondo tocco, o un altro pezzo dell'app che la apre da sé, ne
  faccia partire **un'altra**: due microfoni sullo stesso filo e **due voci
  nello stesso altoparlante**, mescolate pezzo per pezzo. Chi guarda vede la
  richiesta sentita due volte e un discorso incomprensibile, e pensa all'audio.
  La serratura va chiusa **subito**, con un riferimento, e chi possiede la
  risorsa — il servizio della conversazione — deve rifiutarsi di averne due.
  E le richiamate di una sessione superata vanno ignorate: la sua chiusura,
  arrivando dopo, spegne quella viva.

  **"Subito" vuol dire prima della prima attesa, non prima dell'ultima.** Al
  primo tentativo la serratura era chiusa appena prima di aprire la
  connessione, cioè *dopo* l'attesa del permesso della bolla: lasciava aperta
  esattamente la finestra che doveva chiudere, e il difetto si è ripresentato
  identico. Va presa come prima istruzione dopo i controlli, con tutto il
  resto dentro un `try`/`finally` che la riapre.

  E serve anche il verso opposto: **una chiusura arrivata mentre l'apertura
  era per strada deve invalidarla.** Un contatore che sale a ogni chiusura
  basta — chi si è avviato con il numero vecchio si ferma da sé. Senza,
  nasce una sessione *dopo* la chiusura e resta in ascolto mentre
  l'interfaccia dice "tocchi per parlare".
- **Con l'app dietro, React Native ferma tutti i timer di JavaScript**
  (`JavaTimerManager.onHostPause`) — e con loro ogni `fetch`, che consegna
  la risposta passando da un `setTimeout(…, 0)`. La conversazione non se ne
  accorge perché vive di eventi nativi, quindi dalla bolla le domande
  semplici vanno e una ricerca resta appesa fino al rientro. L'eccezione
  prevista è un compito headless in corso: per questo ce n'è uno aperto
  finché la conversazione è aperta. **Qualunque cosa nuova che debba
  funzionare dalla bolla e usi un timer o la rete passa da qui.**
- **Chiedere un permesso passa dalla schermata, anche se è già stato dato.**
  Con l'app dietro la risposta arriva solo al rientro. Mai chiamare
  `request…PermissionsAsync` da un'azione: si usa `serveIlPermesso`, che prima
  guarda.
- **Uscire dall'app per una propria azione non è uscire dall'app.** Impostare
  una sveglia apre l'orologio, quindi una catena di diciassette sveglie fa
  uscire e rientrare l'app diciassette volte. Se ogni uscita chiude la
  conversazione e ogni rientro ne apre una, si smonta e rimonta tutto
  diciassette volte di fila, ed è lì che ogni corsa viene a galla. Mentre le
  azioni girano, l'uscita si ignora — l'app torna davanti da sola — con un
  ricontrollo dopo qualche secondo, perché se invece è rimasta fuori davvero
  il microfono non può restare acceso.
- **Un conteggio a zero non è una diagnosi**, è un'ambiguità: può voler dire
  "il fenomeno non è successo" oppure "quel pezzo di codice non è mai girato".
  Ogni numero mostrato vuole accanto il numero che distingue i due casi — i
  pezzi visti dal microfono e quelli di voce.
- **Microfono e altoparlante nativi sono uno solo per tutta l'app.** Chi li
  spegne deve prima chiedersi se sono ancora suoi: una sessione superata che
  rilascia l'altoparlante lo toglie di sotto a quella viva, e da lì i pezzi di
  voce arrivano e vengono buttati in silenzio — testo a schermo, modello che
  risponde, e niente da sentire. Vale per qualunque risorsa nativa condivisa.

  E accanto al permesso ci vuole la **rete**: l'altoparlante si ricostruisce
  al primo pezzo che lo trova mancante. Un guasto che dura per il resto della
  conversazione diventa così un istante di silenzio, e questo vale anche per
  la causa che non si è ancora trovata — che è il punto di una rete.

### Come si muove l'interfaccia

**Aggiornato a dicembre, per sua richiesta:** il vetro ora resta anche a
riposo in tre posti — la **barra in fondo** (una capsula sola, con
sfocatura vera), il **pannello delle impostazioni** (più vetro che
pannello), la **bolla e la linguetta "Rimuovi"**. Tutto il resto segue
ancora la regola di prima, qui sotto. Due cose scoperte facendolo:

- **`expo-blur` su Android non sfoca niente** se non gli si chiede
  `experimentalBlurMethod="dimezisBlurView"`: disegna solo un velo. Il
  "vetro" dei pannelli finora era un colore. La sfocatura vera funziona
  dentro la stessa finestra (la barra); dentro una `Modal`, che è un'altra
  finestra, non è detto — per questo le impostazioni restano col velo e
  il vetro lo fanno trasparenza e bordo chiaro in alto.
- **Sopra le altre app il vetro si disegna**, non si calcola: un'app non
  può leggere quello che disegnano le altre. Bolla e linguetta sono vetro
  fatto di luce — riflesso in alto, bordo che si accende verso la luce,
  centro che lascia intravedere. La ricerca su GitHub ("liquid glass")
  porta a librerie vere — `Kyant0/AndroidLiquidGlass` (solo Compose),
  `QWEA0/Liquid-Glass-Android` (View, AGSL da Android 13) — ma rifrangono
  quello che sta **nella stessa finestra**: per le finestre sopra le altre
  app non servono, e dentro l'app vorrebbero un modulo nativo apposta.

Una regola sola, e tiene insieme tutto il resto: **il vetro vive solo durante
il movimento.** A riposo ogni cosa è identica a com'era — stessi colori,
stesse misure, nessun velo residuo — perché è da ferma che si legge, e un
pannello perennemente traslucido è un pannello che si fatica a leggere.

- `FoglioLiquido` apre i pannelli: il fondo si vela di vetro smerigliato
  mentre il foglio sale di poco e si apre da 92 a 100 con una molla. Resta
  montato finché l'animazione di chiusura non è finita, altrimenti sparirebbe
  di scatto a metà.
- `TastoLiquido` sostituisce `TouchableOpacity` sui tasti che si premono di
  continuo, ed è **un nodo solo**: l'animazione si aggiunge allo stesso
  premibile che porta lo stile, senza contenitori attorno.

  **Un contenitore in mezzo rompe la schermata**, ed è costato una build.
  Uno stile non descrive solo l'aspetto: dice anche **dove sta la cosa** —
  `position: absolute`, `flex: 1`, i margini — e quelle proprietà valgono
  rispetto al genitore. Infilando un contenitore fra il genitore e il tasto,
  i due tondi in alto (che sono assoluti) si sono messi a posizionarsi
  rispetto a un riquadro di dimensione zero: si vedevano al loro posto e non
  ricevevano più il tocco, perché su Android quello che esce dai confini del
  genitore non viene toccato. Le tre pastiglie in fondo, che si dividono la
  riga con `flex: 1`, si sono accartocciate in un angolo. Vale per qualunque
  componente che avvolga qualcosa di già disposto: **lo stile di disposizione
  non si sposta di nodo.**
- La leva delle modalità si stira nel verso in cui va (`scaleX` in su,
  `scaleY` in giù) e un velo la attraversa: è la stessa idea della goccia che
  si allunga e si ricompone.
- Tutto passa dal driver nativo, quindi si animano **trasformazioni e
  opacità**, mai l'intensità della sfocatura: quella si accende scoprendo un
  `BlurView` già montato.
- Su Android la sfocatura dentro una finestra modale non sempre prende quello
  che c'è sotto. Sotto al vetro resta perciò un velo scuro vero: se il vetro
  non si vede, il pannello si legge lo stesso.
- **Un riquadro scorrevole dentro un altro non scorre**, su Android, senza
  `nestedScrollEnabled`: il gesto se lo prende quello esterno e il contenuto
  lungo resta tagliato senza modo di risalire. Messo quello però si scorre in
  due: il riquadro interno si muove e **la pagina sotto lo segue**. La pagina
  va fermata da sé — `scrollEnabled` a falso appena il dito tocca il riquadro
  — e basta che regga l'istante in cui Android decide chi prende il gesto:
  da lì in poi il riquadro interno se lo tiene da solo fino al distacco. Il
  rilascio non può dipendere dal tocco finale: quando il riquadro interno
  prende il gesto, l'app riceve un annullamento e poi **non riceve più niente**,
  quindi serve anche una sicura a tempo, se no la pagina resta bloccata.
- **Le misure dello schermo stanno in `src/utils/misure.jsx`**, e la regola
  che le tiene insieme è una sola: **sul telefono in verticale i numeri
  restano quelli di sempre** — colonna 380, radar 240, registro 190, risposta
  200. Quella disposizione è confermata e non si tocca. Cambiano solo dove
  prima non c'era niente di pensato: il tablet (lato corto ≥ 600, che è la
  misura con cui Android stessa distingue i due) e il telefono in orizzontale,
  dove i riquadri prendono una quota dell'altezza invece di mangiarsela tutta.
  Chi aggiunge una misura fissa nuova la aggiunge lì, non negli stili.
- **Il radar si ingrandisce con una trasformazione, non rifacendo gli anelli.**
  Sono dieci stili con lo stesso numero dentro, più gli angoli e il braccio:
  rifarli tutti a runtime è il tipo di cosa che rompe una schermata. Una
  trasformazione non cambia lo spazio occupato, quindi glielo si restituisce
  con un margine verticale — negativo quando rimpicciolisce.
- **La rotazione non ricrea la schermata**, perché il manifest elenca già
  `orientation|screenSize|screenLayout` fra i cambi che l'attività gestisce da
  sé. È il motivo per cui la conversazione sopravvive a un giro del tablet:
  senza quella riga Android rifarebbe l'attività da capo e la sessione
  morirebbe a metà frase.
- **Copiare al tocco singolo impedisce di selezionare**: ogni tentativo di
  prendere una parola fa partire la copia di tutto. Copia il doppio tocco.
- La tastiera: il manifest ha `adjustResize`, **e non serve a niente**. Il tema
  è `Theme.EdgeToEdge` e da lì in poi la finestra non si accorcia più: la
  tastiera si apre *sopra* l'applicazione, che resta immobile, e il campo di
  testo sparisce sotto. Lo spazio va fatto a mano — si ascolta
  `keyboardDidShow`, si aggiunge in fondo alla pagina un margine alto quanto la
  tastiera e ci si sposta. E ci vuole una riserva: se l'evento non arriva, lo
  spazio si prende a stima (~42% dell'altezza dello schermo), perché un campo
  di testo invisibile è peggio di un po' di spazio di troppo.

## Cosa si può verificare prima di una build

Qui non c'è un telefono né l'SDK di Android, ma si può controllare molto, e
**sempre prima di dire che è pronto**:

- **`node prove/esegui.mjs`** — l'app vera sopra un telefono finto
  (`prove/mondo.js`): esportazione e importazione, conferme, chiavi,
  conversazione con un server finto, modalità a comandi. Un difetto trovato si
  aggiunge lì.
- **`python3 strumenti/controlla.py`** — componenti usati in JSX e mai
  importati, `styles.X` inesistenti, costanti mai dichiarate. Ognuno di questi
  è costato una build: compilano, e l'app si chiude all'apertura.
- **Il pacchetto vero**, con Metro: `npx expo export:embed --platform android
  --dev false --entry-file index.js --bundle-output /tmp/app.js`. Dura dieci
  secondi ed è quello che finisce nell'APK.
- **Eseguire davvero** i pezzi di shell dei workflow prima di spingerli.
- **Ogni sostituzione automatica va verificata che abbia davvero sostituito.**
  Una `replace` che non trova niente non dà errore: serve un `assert` sul testo
  cercato.
- **Un crash si legge dallo screenshot.** I numeri `1:804828` sono posizioni
  nel pacchetto Hermes: si rifà il pacchetto con `--sourcemap-output`, lo si
  compila con `hermesc -O -output-source-map`, e le due mappe dicono file e
  riga. Il 1° gennaio ci ha messo un minuto.
- **Il Kotlin** lo verifica la compilazione sul repository pubblico (workflow
  *Verifica*, avviato a mano), che è gratuita. Alla fine stampa la carta
  d'identità dell'APK: permessi, firma, backup, chiavi dentro.

Quello che **non** si può verificare: il telefono vero, e qualunque cosa passi
da un WebSocket verso Google. E **gli artifact di GitHub non si scaricano**: la
rete della sessione blocca il server che li consegna. Gli si dà il link.

## Chi fa cosa

lorisz017 lavora **solo dal browser del telefono**: niente ambiente di
sviluppo, niente terminale, nessuna possibilità di modificare file a mano.
Quindi ogni modifica la scrive Claude direttamente su GitHub. Chiedergli di
"aprire un file e cambiare una riga" non è un'opzione.

Il collaudo invece lo può fare solo lui, e ora su **tre telefoni**:

| Telefono | Che parte fa |
|---|---|
| **Xiaomi 17, Android 17** | Il suo. È dove si sviluppa e dove quasi tutto funziona al primo colpo — ed è proprio per questo che non basta |
| **OPPO, Android più vecchio** | Non è suo e non ce l'ha sempre. È lì che sono saltati fuori il doppio input e l'audio muto all'avvio |
| **Un secondo telefono più vecchio** | Quello dove prova l'APK senza chiavi, cioè il primo avvio di chi scarica dalla release |
| **Xiaomi Pad 8** (Snapdragon 8s Gen 4) | Il tablet, schermo 3:2. È dove si provano le misure grandi e la rotazione |
| **Il telefono di un amico** | Con l'APK pubblico e una chiave sua: il caso di chi scarica e basta |

Tutti di fascia altissima — il suo Xiaomi ha un 8 Elite Gen 5 — quindi **il
processore non è mai il sospetto**. Quando qualcosa va lento su uno e non
sull'altro, la prima domanda è **su che rete** era.

**I difetti che contano sono usciti tutti sui telefoni che non sono il suo**,
e quasi sempre perché lì le cose sono più lente e una finestra temporale che
sul suo è troppo stretta per contare, lì conta. Quando qualcosa "funziona",
la domanda successiva è: su quale telefono. E quando non si ha in mano quello
che sbaglia, la sola strada è farsi riportare dei numeri — vedi la riga di
diagnosi in Impostazioni → Info.

## Le chiavi API

**Non passano mai dalla conversazione.** Vanno nei Secrets del repository
privato, oppure le scrive lui nell'app. Se serve una chiave nuova, si dice il
nome del secret e dove registrarsi, mai il valore.

**Due strade, e l'ordine conta.** `chiaviService.jsx` legge prima quella
scritta a mano nell'app, poi quella compilata dentro l'APK. Chi si compila
l'app da sé non si accorge di niente: le sue chiavi sono già dentro, l'app
parte e non chiede nulla. Chi installa un APK senza chiavi vede al primo
avvio **una schermata sola con un campo solo** — Gemini — e le altre tre le
aggiunge da Impostazioni → Chiavi quando gli servono.

Da qui discendono tre regole:

- Nessun servizio legge più `process.env` per conto suo: lo fa solo
  `chiaviService`, e lo fa **al momento dell'uso**. Una costante letta
  all'importazione del modulo si fisserebbe prima che l'utente possa scrivere
  la sua chiave.
- Una chiave **non si mostra mai**, nemmeno la propria: le impostazioni
  dicono da dove viene e quanti caratteri ha, non qual è. Una chiave visibile
  è una chiave che finisce in uno screenshot.
- Una chiave mancante non è un guasto da annunciare. Solo Gemini è
  necessaria; Groq, Deepgram e GitHub servono a pezzi che sono spenti o
  facoltativi, e chi non li usa non deve vedere avvisi su di loro.

**Niente servizi che richiedono una fatturazione attiva**, nemmeno se il
piano gratuito basterebbe e la carta non verrebbe mai addebitata. È una
condizione ferma, non una preferenza.

## Le build

| Dove | A cosa serve |
|---|---|
| `lorisz017/jarvis-mobile` (pubblico) | Il codice. Minuti illimitati, **nessuna chiave**: qui si verifica che compili, e si pubblicano le release |
| `lorisz017/jarvis-app-build` (privato) | Le chiavi, la firma e l'APK vero. Scarica il codice dal pubblico, quindi non c'è niente da sincronizzare |

Il giro è questo:

1. Le modifiche si scrivono su **`main`**. I controlli partono da soli.
2. La build si lancia sul **repository privato** (*J.A.R.V.I.S. Mobile*, con
   l'hash intero in `ref`), e **solo dopo che l'ha chiesto lui**. Mai di
   propria iniziativa: consuma i suoi minuti ed è lui a decidere quando gli
   serve un APK. Quello che si fa senza chiedere è arrivare pronti, e dirlo.
3. **Prima di toccare il codice, se una build sta girando la si annulla.**
4. Se una build fallisce, il debug si fa sul **pubblico**, che è gratuito.
5. Ogni volta che si lancia qualcosa, **si manda il link**.
6. Lo spazio degli artifact del privato è di **500 MB**: pieno quello, la
   build compila e non consegna. Ora scadono dopo 30 giorni; i vecchi si
   cancellano chiedendoglielo.

**La release** la fa *Pubblica una release*, lanciata da `funzionante` e non da
`main`. Si ferma se le versioni non combaciano, se dentro c'è una chiave, o se
la firma non è quella dell'app.

**La firma** è un secret solo, `JARVIS_FIRMA`, per ora nel solo privato.
Nessuno può rileggerlo, nemmeno lui: la copia al sicuro è l'unica.

Il workflow del privato ha una copia in `strumenti/privato/`, per **darla a
qualcun altro**. Cambiandone uno si cambia l'altro.

## I rami

| Ramo | Significato |
|---|---|
| `main` | Dove si lavora |
| `funzionante` | **L'ultima versione che lorisz017 ha provato sul telefono e che funziona.** Si sposta solo quando lo conferma lui |

`funzionante` è l'unico ramo che contiene un'informazione che git da solo non
ha: quale versione è stata davvero provata. Serve a tornare indietro con
certezza invece che a memoria.

**Va spostato appena lui conferma che una build funziona**, senza aspettare
che lo chieda: è il momento in cui l'informazione esiste, e rimandare vuol
dire perderla. Ci va il commit **da cui è stata costruita quella build** —
non l'ultimo di `main`, che nel frattempo si è già mosso. Lo si dice quando
si fa, così sa dove si è fermato il punto sicuro.

Attenzione: tornare indietro col codice **non riporta indietro il telefono**.
Conversazione salvata, preferenze e permessi concessi restano come sono.

## Come si risponde

- **In italiano.** Il README ha due metà, inglese e italiano; quella italiana
  è scritta in forma impersonale, non dando del lei.
- **Ogni messaggio finisce con la lista da testare.** Sempre, anche quando il
  messaggio è breve o non si è toccato codice. Il formato è quello qui sotto
  e l'ha scelto lui: va rispettato, non reinventato ogni volta.
- **Gli orari si scrivono nel suo fuso**, quello italiano: **un'ora** avanti
  rispetto a UTC d'inverno, due d'estate (visto da un suo screenshot).
  GitHub mostra tutto in UTC: va tradotto prima di scriverlo.
- **Aggiornarlo mentre si lavora**, detto da lui il 17 dicembre ("aggiorna
  mentre lavoro, ricordatelo, non fare tutto da te"): un messaggio breve a
  ogni passo che conta — cosa ho capito, cosa sto per scrivere, cosa è
  finito, cosa sta girando — invece di sparire e tornare a lavoro fatto.
  Vale anche per le decisioni: se una richiesta si può fare in due modi,
  glielo si dice prima di sceglierne uno.
- **Niente attese a tempo fisso** per aspettare una build: sono tiri a
  indovinare, e se la build finisce prima si resta fermi per niente. Si
  controlla lo stato quando lui scrive.

Le build lanciate da Claude compaiono su GitHub a nome di lorisz017, perché
Claude agisce con la sua autorizzazione e non ha un'identità propria lì
dentro. Non vuol dire che le abbia lanciate lui.

## Il formato della lista da testare

Va in fondo a **ogni** messaggio, così com'è:

```markdown
---

## 📋 DA TESTARE ALLA PROSSIMA BUILD

### [Nome del gruppo]

1. **[Cosa provare]** — [come provarlo, e cosa deve succedere perché sia a posto]
2. **[Cosa provare]** — [...]

### [Un altro gruppo]

3. **[...]** — [...]

### ⏳ In attesa di configurazione

- **`NOME_DEL_SECRET`** → [a cosa serve, e cosa resta fermo senza]
```

Le regole che lo rendono utile invece che decorativo:

- **La numerazione è continua** attraverso i gruppi: 1, 2, 3, 4… non riparte
  da capo a ogni titolo. Serve per poter dire "il punto 4 non funziona".
- **I gruppi si nominano in base al giro in corso** — "La bolla", "Le
  catene", "La voce" — non con etichette fisse.
- **Le cose nuove o rischiose stanno in cima**, le conferme di routine in
  fondo.
- **Ogni punto dice anche come si capisce che è andato bene**, non solo cosa
  toccare. "Deve rispondere con la sua voce restando fuori dall'app" è utile;
  "prova la bolla" non lo è.
- Quando una cosa si sa già rotta, ci va **un gruppo che dice di non
  provarla** e perché: fargli ricollaudare un problema noto è tempo suo
  buttato.
- Se il titolo dice "IN QUESTA BUILD" invece di "ALLA PROSSIMA", è perché la
  build è già pronta da installare.

## I documenti da tenere aggiornati

- **`README.md`** — le due metà vanno tenute allineate fra loro. La sezione
  per chi sviluppa raccoglie le trappole di Android che sono costate tempo:
  vale la pena aggiungerne ogni volta che se ne scopre una.
- **`STATO_FUNZIONI.md`** — cosa funziona, cosa no, e **perché**. La sezione
  "Cosa resta aperto" è quella che conta: ci va la diagnosi, non solo il
  sintomo.

## Cosa è deciso, e cosa è aperto

**Bolla e congedo, le regole definitive dette da lui:**

- **"Vai a dormire"**: dentro l'app smette di ascoltare e va alla schermata
  iniziale; **da fuori** chiude la bolla, come Rimuovi.
- **"Chiudi la bolla"**: dentro l'app spegne **solo l'interruttore**, senza
  conferma; conversazione e schermo condiviso restano, e se lo schermo è
  condiviso **lo avvisa** che uscendo la condivisione finirà. Da fuori è come
  Rimuovi.
- **Rimuovi**: smette di ascoltare e di guardare, e la bolla se ne va con la
  sua notifica. Le notifiche programmate restano.
- **Chiudere dalle recenti** ferma tutto, processo compreso.
- **La nota a SMETTI è muta**, e toccare la bolla non ferma la condivisione.

**L'assistente ad app chiusa** mostra un lampo dell'app, ed è il prezzo: React
Native fa nascere la schermata solo se l'attività è davanti un istante.

**Lo schermo condiviso** di base manda fotogrammi solo quando lui parla; la
vista continua sta dietro un interruttore, perché consuma molto.

**La ripresa della conversazione** scatta solo se cade: finché non cade non
deve cambiare niente, l'ha chiesto lui così.

**Ogni scritta nuova va nelle due lingue**, `scegli('italiano', 'english')`, e
il componente chiama `useLingua()`. In italiano resta solo la modalità a
comandi.

**Funziona e va lasciato stare:** la conversazione continua, la sua voce, le
azioni concatenate, la ricerca, l'interruzione immediata, la bolla, la **vista**
dalla fotocamera e le **immagini allegate**.

Sulle catene: la prova più dura è **diciassette sveglie a mezz'ora fra le 9 e
le 17 in una richiesta sola**, poi rifatta ogni quarto d'ora e ogni dieci
minuti — su un telefono che non è il suo. Le ha messe tutte, ogni volta.
Quella parte non è più in discussione. Una volta sola, al primo tentativo, ne
aveva fatte alcune doppie e altre slittate di un minuto: **non è mai più
successo in decine di prove, e lui ha detto esplicitamente di non intervenire.**
Sta scritto qui perché non venga "corretto" da solo un giorno.

Sulla vista: il ritmo di un fotogramma al secondo e la misura sopra i 640
pixel erano due numeri scelti a tavolino e sono risultati giusti al primo
collaudo — legge le scritte, capisce il contesto e lo racconta con naturalezza.
Non si toccano senza un motivo.

Sul congedo, la regola che ha smesso di sbagliare è una domanda sola: **sta
salutando te, o sta parlando di sé?** Allargare gli esempi allarga il sospetto
e l'app comincia a chiudersi quando uno dice che è stanco. Nel dubbio non
chiudere: chiudere per sbaglio interrompe tutto, non chiudere costa una frase.

**Confermato sul telefono** (versione 3.0.0): la memoria personale in tutte e
due le metà, il campo di testo dentro la conversazione, la voce spegnibile, il
riconoscimento del creatore, l'icona nuova, la riservatezza delle istruzioni —
che ha retto anche alle richieste di traverso — i tasti e le pastiglie dopo la
correzione del contenitore, i pannelli in vetro, il riepilogo d'apertura detto
dalla conversazione con la sua voce, il congedo sullo scambio di saluti e sui
commiati non espliciti, e **le immagini allegate** in tutte le loro parti:
miniatura, invio con la domanda, domande successive sulla stessa immagine.
Confermato anche il giro successivo: il congedo non si chiude più su "sono
stanco, vado a letto io", il riquadro della risposta scorre e si seleziona, e
il registro non taglia più le risposte.

**Confermato nella 3.2.0**, sui telefoni che non sono il suo: una conversazione
sola anche dopo le catene lunghe, l'audio che si sente al primo tentativo,
l'interruzione parlandogli sopra, lo scorrimento dei riquadri con la pagina
ferma, e la tastiera che lascia vedere il campo di testo. Il numero
*Conversazioni aperte* in Info conta le aperture **dall'avvio dell'app**, non
quelle vive adesso: 4 dopo una serata di prove è normale, quello che
preoccuperebbe è vederlo salire di molti colpi dopo **una** catena.

Confermato anche il resto della 3.2.0: in conversazione parla una voce sola,
e le impostazioni riordinate — prima quello che l'app fa, in fondo le chiavi
sotto *Configurazione* — stanno in piedi.

**Ancora aperto davvero:**

- **"Chiave non valida" con una chiave valida, e risposte lente**, su due
  dispositivi con l'APK pubblico (il suo tablet e il telefono di un amico) e
  mai sul telefono di sviluppo. Non è il processore: sono tutti telefoni e
  tablet di fascia altissima. L'unica differenza certa è che sull'APK pubblico
  la chiave arriva solo da quella scritta a mano. Le cause possibili danno le
  stesse parole — chiave vuota arrivata a Google, chiave appena creata che si
  sta ancora propagando, limite del piano gratuito — e **non si è tentata
  nessuna correzione**: l'app riporta in Info i numeri che le separano (secondi
  di vita, lunghezza e forma della chiave, chiusure non volute, attesa della
  risposta). **Prima si leggono quelli.**

  **Quasi certamente è la rete.** Tutte e due le volte si era sul Wi-Fi di un
  posto di lavoro, condiviso da molti dipendenti; **a casa, sullo stesso
  tablet con la stessa build vecchia, non succede niente**. Il test di
  velocità era buono, ma misura quanto si scarica, non se regge una
  connessione tenuta aperta per minuti — che è esattamente la conversazione
  dal vivo. Una rete aziendale può chiudere le connessioni lunghe, toccarne
  l'indirizzo (e **la chiave viaggia proprio lì**, nell'indirizzo: arrivata
  storta, Google risponde "chiave non valida"), o far sembrare a Google un
  utente solo tutti i dipendenti. Da confermare sentendo l'amico da casa sua.
  **Non si corregge niente nell'app per questo**, a meno che non si riveli
  comune: allora il rimedio è riaprire la conversazione da sola quando cade.
- **Un test di velocità non misura quello che serve a questa app.** Dice
  quanto scarica una pagina, non se una connessione tenuta aperta per minuti
  regge. Su una rete di lavoro o pubblica il primo può essere ottimo e la
  seconda morire: è la prima cosa da chiedere quando un difetto compare solo
  "fuori casa".

- **La voce di Edge non è più un problema aperto, e non va rimessa in lista.**
  Non parla e si sente la riserva, ma la sintesi vocale riguarda solo la
  modalità a comandi, che ora è un ripiego dietro un interruttore: in
  conversazione la voce è il modello stesso. Resta scritto qui perché è già
  stato affrontato, non perché serva ricollaudarlo. Se un giorno la modalità
  a comandi tornasse in primo piano, il piano B è Speechify o Cartesia.
- **`EXPO_PUBLIC_GITHUB_TOKEN_KEY`** non è mai stata configurata: i tre
  comandi GitHub sono fermi lì. Si può anche scrivere nell'app.
- **`expo-calendar` è rimasto alla 14**, mentre l'SDK 54 vorrebbe la 15: con
  quella il calendario è confermato, e non si cambia senza un motivo. Se gli
  eventi cancellati restassero in Google, è il primo posto dove guardare.

Cose decise, da non rimettere in discussione:

- **La voce della conversazione non va cambiata**, nemmeno per proporre di
  meglio. È quella che voleva dall'inizio.
- **La modalità a comandi non si cancella.** Ha detto che si potrebbe
  togliere del tutto, ma la conclusione è stata un'altra: sparisce
  dall'interfaccia, resta nel codice e si riaccende da un interruttore. Il
  motivo è che è l'unica strada che non passa da Gemini: il giorno che il
  modello Live non risponde — è in anteprima — quella è la differenza fra
  un'app più lenta e un'app morta. Lo ha ripetuto anche dopo ("piano piano
  andrà a morire"), come previsione e non come richiesta: la **voce di
  sistema** invece è sparita dall'interfaccia su sua richiesta — la pastiglia
  VOCE è diventata BOLLA — ma resta nel codice come ultima riserva della
  modalità a comandi, che senza non parlerebbe.
  **Il 1° gennaio**: "per me non esiste più quasi". Ad accenderla l'app avvisa
  che è instabile e pressoché inutile, l'ha chiesto lui. **Non gli si chiede
  più di collaudarla.**
- Per lo stesso motivo **Groq e Deepgram restano**. Non servono a niente
  finché tutto funziona: sono lì proprio per quando qualcosa non funzionerà.

## Una cosa imparata a caro prezzo

Quando qualcosa non funziona fuori dall'app, o dentro una sessione che non si
può ispezionare, **la prima mossa non è tentare una correzione: è farsi dire
il motivo.** Tre problemi di questo progetto sono rimasti aperti per giorni e
si sono chiusi in un colpo appena l'app ha cominciato a riportare l'errore
esatto invece di fallire in silenzio — il limite di token di Groq, il campo
deprecato della sessione vocale, il permesso del servizio in primo piano.

Una correzione tentata alla cieca costa una build da venti minuti e una sera.
Una riga di diagnostica costa lo stesso e dice quale correzione fare.
