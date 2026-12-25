// Convierte dist/index.html en la app que se añade a la pantalla de inicio (carpeta dist/app). Uso: npm run app
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const de = 'app/', a = 'dist/app/';
rmSync(a, { recursive: true, force: true }); mkdirSync(a, { recursive: true });
const cabeza = `<link rel="manifest" href="app.webmanifest">
<link rel="apple-touch-icon" href="icono-180.png">
<meta name="apple-mobile-web-app-title" content="Geoda">
<script>if ('serviceWorker' in navigator) addEventListener('load', () => { navigator.serviceWorker.register('trabajador.js', { updateViaCache: 'none' }).catch(() => undefined); navigator.storage?.persist?.().catch(() => undefined); });</script>
`;
const juego = readFileSync('dist/index.html', 'utf8'), i = juego.indexOf('<link rel="icon"');
if (i < 0) throw new Error('No encuentro el icono en dist/index.html');
const pagina = juego.slice(0, i) + cabeza + juego.slice(i), h = createHash('sha256').update(pagina);
for (const f of ['app.webmanifest', 'icono-180.png', 'icono-192.png', 'icono-512.png']) { cpSync(de + f, a + f); h.update(readFileSync(de + f)); }
writeFileSync(a + 'index.html', pagina);
writeFileSync(a + 'trabajador.js', readFileSync(de + 'trabajador.js', 'utf8').replace('__HUELLA__', h.digest('hex').slice(0, 12)));
console.log('App lista en dist/app');
