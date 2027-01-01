// Le prove che non hanno bisogno di un telefono: node prove/esegui.mjs
//
// Il codice dell'app gira com'è, con sotto il telefono finto di mondo.js. Ogni
// file *.prova.js diventa un programma a sé, e Node li esegue tutti insieme.
import {build} from 'esbuild';
import {readdirSync, mkdtempSync, rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const qui = dirname(fileURLToPath(import.meta.url));
const uscita = mkdtempSync(join(tmpdir(), 'prove-'));
// Con un nome accanto, solo quella: node prove/esegui.mjs schermata
const solo = process.argv[2] || '';
const prove = readdirSync(qui).filter((f) => f.endsWith('.prova.js') && f.startsWith(solo));

const telefonoFinto = {
    name: 'telefono-finto',
    setup(b) {
        b.onResolve({filter: /^(react-native|react-native-safe-area-context|expo-.*)(\/.*)?$/}, () => ({path: join(qui, 'mondo.js')}));
    },
};

await build({
    entryPoints: prove.map((f) => join(qui, f)),
    outdir: uscita,
    outExtension: {'.js': '.mjs'},
    bundle: true,
    // Come fa Metro: React non serve importarlo per scrivere JSX.
    jsx: 'automatic',
    platform: 'node',
    format: 'esm',
    loader: {'.js': 'jsx', '.jsx': 'jsx', '.json': 'json'},
    define: {'process.env.EXPO_PUBLIC_GEMINI_API_KEY': '""', 'process.env.EXPO_PUBLIC_GROQ_API_KEY': '""',
        'process.env.EXPO_PUBLIC_DEEPGRAM_API_KEY': '""', 'process.env.EXPO_PUBLIC_GITHUB_TOKEN_KEY': '""'},
    plugins: [telefonoFinto],
    // Anche un avviso ferma tutto: un nome importato che non esiste compila lo
    // stesso, e si scopre sul telefono, con l'app che si chiude all'avvio.
    logOverride: {'import-is-undefined': 'error'},
    logLevel: 'error',
});

// Da sola, una prova gira senza intermediari: quello che stampa si vede subito,
// anche se si blocca.
const file = prove.map((f) => join(uscita, f.replace(/\.js$/, '.mjs')));
const come = solo ? [] : ['--test', '--test-timeout=30000', '--test-force-exit', '--test-reporter=spec'];
const esito = spawnSync(process.execPath, [...come, ...file], {stdio: 'inherit', timeout: 60000, killSignal: 'SIGKILL'});
rmSync(uscita, {recursive: true, force: true});
process.exit(esito.status ?? 1);
