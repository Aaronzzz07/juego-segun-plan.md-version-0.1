// Sacar cosas del juego: copiar texto o imágenes, descargar y compartir. Cada navegador deja unas y otras no.
interface Descargas { save(x: { filename: string; data: Blob | string }): Promise<unknown> }
interface Claude { use(cual: string): Promise<unknown> }
const claude = (): Claude | undefined => (globalThis as { claude?: Claude }).claude;

let descargas: Descargas | null = null;
/** ¿Se puede descargar? Dentro de claude.ai solo a veces, y tarda en saberse: avisa cuando lo sepa. */
export function siSePuedeDescargar(f: () => void): void {
  const c = claude(); if (!c?.use) { f(); return; }
  c.use('downloads').then((d) => { if (d) { descargas = d as Descargas; f(); } }, () => { /* no se ofrece */ });
}
/** true si se ha descargado, false si se ha dicho que no y 'mal' si no se ha podido. */
export async function descargar(nombre: string, datos: Blob): Promise<boolean | 'mal'> {
  if (descargas) try { await descargas.save({ filename: nombre, data: datos }); return true; } catch (e) { return (e as { code?: string })?.code === 'declined' ? false : 'mal'; }
  if (claude()) return 'mal';
  // En la app del iPhone una descarga tapa el juego con una pantalla sin botón de volver: se usa la hoja de compartir, que deja guardar.
  const f = new File([datos], nombre, { type: datos.type });
  if ((navigator as { standalone?: boolean }).standalone && puedeCompartir(f)) try { await navigator.share({ files: [f] }); return true; } catch (e) { return (e as Error).name === 'AbortError' ? false : 'mal'; }
  const a = document.createElement('a'), url = URL.createObjectURL(datos); a.href = url; a.download = nombre; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
  return true;
}
/** Tiene que llamarse desde un toque. `de` es donde está el texto, por si hay que copiarlo a la antigua. Si no se puede, lo deja seleccionado. */
export async function copiarTexto(texto: string, de?: HTMLElement): Promise<boolean> {
  try { await navigator.clipboard.writeText(texto); return true; } catch { /* se prueba de la otra forma */ }
  if (!de) return false;
  if (de instanceof HTMLTextAreaElement) { de.focus(); de.select(); de.setSelectionRange(0, de.value.length); } else getSelection()?.selectAllChildren(de);
  try { return document.execCommand('copy'); } catch { return false; }
}
export const puedeCopiarImagen = (): boolean => typeof ClipboardItem !== 'undefined' && !!navigator.clipboard?.write;
export async function copiarImagen(png: Blob): Promise<boolean> { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]); return true; } catch { return false; } }
/** Compartir con otra aplicación. Dentro de claude.ai no está permitido. */
export function puedeCompartir(f: File): boolean { try { return !claude() && !!navigator.canShare?.({ files: [f] }); } catch { return false; } }
export async function compartir(f: File): Promise<void> { try { await navigator.share({ files: [f] }); } catch { /* se ha cerrado sin compartir */ } }
