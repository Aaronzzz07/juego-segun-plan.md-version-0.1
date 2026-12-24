import type { Calidad } from './config.ts';

export interface Opciones { calidad: 'auto' | Calidad; sonido: boolean; sacudida: boolean; destellos: boolean; vibracion: boolean }

const CLAVE = 'geoda-opciones';
const tranquilo = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function leerOpciones(): Opciones {
  const base: Opciones = { calidad: 'auto', sonido: true, sacudida: !tranquilo(), destellos: !tranquilo(), vibracion: true };
  try {
    const g = JSON.parse(localStorage.getItem(CLAVE) ?? '{}') as Partial<Opciones>;
    for (const k of ['sonido', 'sacudida', 'destellos', 'vibracion'] as const) if (typeof g[k] === 'boolean') base[k] = g[k]!;
    if (['auto', 'baja', 'media', 'alta'].includes(g.calidad as string)) base.calidad = g.calidad!;
  } catch { /* sin memoria del navegador: valores por defecto */ }
  return base;
}
export function guardarOpciones(o: Opciones): void { try { localStorage.setItem(CLAVE, JSON.stringify(o)); } catch { /* igual */ } }

const placaDe = (gl: WebGL2RenderingContext | WebGLRenderingContext): string => {
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  return String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).toLowerCase();
};
/** El navegador dibuja sin la tarjeta gráfica: todo irá lento por buena que sea. */
export const sinTarjeta = (gl: WebGL2RenderingContext | WebGLRenderingContext): boolean => /swiftshader|llvmpipe|software|basic render/.test(placaDe(gl));

/** Primera estimación según el aparato; luego se corrige midiendo los fotogramas. */
export function calidadInicial(gl: WebGL2RenderingContext | WebGLRenderingContext): Calidad {
  const placa = placaDe(gl);
  if (sinTarjeta(gl)) return 'baja';
  if (matchMedia('(pointer: coarse)').matches) return (navigator.hardwareConcurrency || 4) <= 4 && !/apple/.test(placa) ? 'baja' : 'media';
  return /nvidia|geforce|radeon rx|radeon pro|apple m|arc\(tm\)|rtx|gtx/.test(placa) ? 'alta' : 'media';
}
