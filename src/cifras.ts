/** 1250 · 57.500 · 1,25 M */
export const cifra = (n: number): string => (n < 1e6 ? n.toLocaleString('es') : `${(n / 1e6).toLocaleString('es', { maximumFractionDigits: 2 })} M`);
