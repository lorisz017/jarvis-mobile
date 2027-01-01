// Quello che Expo vuole sapere mentre prepara il JavaScript, e niente di più.
// Nome, icona, permessi e versione dell'APK stanno in android/: con quella
// cartella nel repository, qui non avrebbero effetto.
const {version} = require('./package.json');

module.exports = {
    name: 'J.A.R.V.I.S.',
    slug: 'jarvis-mobile',
    version,
    platforms: ['android'],
    icon: './assets/icon.png',
    newArchEnabled: true,
    userInterfaceStyle: 'dark',
    android: {package: 'com.lorisz017.jarvis'},
};
