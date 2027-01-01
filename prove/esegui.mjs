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
const prove = readdirSync(qui).filter((f) => f.endsWith('.prova.js'));

const telefonoFinto = {
    name: 'telefono-finto',
    setup(b) {
        b.onResolve({filter: /^(react|react-native|expo-.*)(\/.*)?$/}, () => ({path: join(qui, 'mondo.js')}));
    },
};

await build({
    entryPoints: prove.map((f) => join(qui, f)),
    outdir: uscita,
    outExtension: {'.js': '.mjs'},
    bundle: true,
    platform: 'node',
    format: 'esm',
    loader: {'.js': 'jsx', '.jsx': 'jsx', '.json': 'json'},
    define: {'process.env.EXPO_PUBLIC_GEMINI_API_KEY': '""', 'process.env.EXPO_PUBLIC_GROQ_API_KEY': '""',
        'process.env.EXPO_PUBLIC_DEEPGRAM_API_KEY': '""', 'process.env.EXPO_PUBLIC_GITHUB_TOKEN_KEY': '""'},
    plugins: [telefonoFinto],
    logLevel: 'error',
});

const esito = spawnSync(process.execPath, ['--test', '--test-reporter=spec', ...prove.map((f) => join(uscita, f.replace(/\.js$/, '.mjs')))], {stdio: 'inherit'});
rmSync(uscita, {recursive: true, force: true});
process.exit(esito.status ?? 1);
