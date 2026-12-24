// La partida se guarda en el navegador tras cada golpe y cada compra.
import { type Partida, leerPartida } from './reglas/partida.ts';

const CLAVE = 'geoda-partida';

export function cargarPartida(): Partida | null { try { return leerPartida(localStorage.getItem(CLAVE)); } catch { return null; } }
/** false si este navegador no deja guardar: el juego sigue, pero hay que decirlo. */
export function guardarPartida(p: Partida): boolean { try { localStorage.setItem(CLAVE, JSON.stringify(p)); return true; } catch { return false; } }
/** Avisa si otra pestaña con el juego abierto ha seguido la partida. */
export function siCambiaFuera(f: () => void): void { addEventListener('storage', (e) => { if (e.key === CLAVE || e.key === null) f(); }); }
