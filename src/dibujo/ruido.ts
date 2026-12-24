// Ruido para el dibujo: una versión en TypeScript y otra para la tarjeta gráfica.
import type { Vec3 } from '../reglas/azar.ts';

function picadillo(x: number, y: number, z: number): number {
  let h = Math.imul(x, 0x27d4eb2d) ^ Math.imul(y, 0x165667b1) ^ Math.imul(z, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  return (h ^ (h >>> 13)) >>> 0;
}
const GX = [1, -1, 1, -1, 1, -1, 1, -1, 0, 0, 0, 0, 1, -1, 0, 0];
const GY = [1, 1, -1, -1, 0, 0, 0, 0, 1, -1, 1, -1, 1, 1, -1, -1];
const GZ = [0, 0, 0, 0, 1, 1, -1, -1, 1, 1, -1, -1, 0, 0, 1, -1];
const g = (h: number, x: number, y: number, z: number): number => { const i = h & 15; return GX[i]! * x + GY[i]! * y + GZ[i]! * z; };
const s = (t: number): number => t * t * t * (t * (t * 6 - 15) + 10);

/** Ruido suave, más o menos entre -1 y 1. */
export function ruido(x: number, y: number, z: number): number {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  x -= X; y -= Y; z -= Z;
  const u = s(x), v = s(y), w = s(z);
  const a = g(picadillo(X, Y, Z), x, y, z), b = g(picadillo(X + 1, Y, Z), x - 1, y, z);
  const c = g(picadillo(X, Y + 1, Z), x, y - 1, z), d = g(picadillo(X + 1, Y + 1, Z), x - 1, y - 1, z);
  const e = g(picadillo(X, Y, Z + 1), x, y, z - 1), f = g(picadillo(X + 1, Y, Z + 1), x - 1, y, z - 1);
  const h = g(picadillo(X, Y + 1, Z + 1), x, y - 1, z - 1), i = g(picadillo(X + 1, Y + 1, Z + 1), x - 1, y - 1, z - 1);
  const p = a + (b - a) * u, q = c + (d - c) * u, r = e + (f - e) * u, t = h + (i - h) * u;
  const m = p + (q - p) * v, n = r + (t - r) * v;
  return m + (n - m) * w;
}
export const ruidoDe = (d: Vec3, k: number, o: Vec3): number => ruido(d[0] * k + o[0], d[1] * k + o[1], d[2] * k + o[2]);

export const GLSL_RUIDO = /* glsl */ `
uvec3 _pcg(uvec3 v){ v=v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return v; }
vec3 azar3(ivec3 c){ return vec3(_pcg(uvec3(c+ivec3(40000)))>>8u)*(1./16777216.); }
float _g(ivec3 c, vec3 f){ return dot(azar3(c)*2.-1., f); }
float ruido(vec3 p){
  vec3 i=floor(p), f=p-i; ivec3 c=ivec3(i); vec3 u=f*f*f*(f*(f*6.-15.)+10.);
  return 1.15*mix(mix(mix(_g(c,f),_g(c+ivec3(1,0,0),f-vec3(1,0,0)),u.x),mix(_g(c+ivec3(0,1,0),f-vec3(0,1,0)),_g(c+ivec3(1,1,0),f-vec3(1,1,0)),u.x),u.y),
             mix(mix(_g(c+ivec3(0,0,1),f-vec3(0,0,1)),_g(c+ivec3(1,0,1),f-vec3(1,0,1)),u.x),mix(_g(c+ivec3(0,1,1),f-vec3(0,1,1)),_g(c+ivec3(1,1,1),f-vec3(1,1,1)),u.x),u.y),u.z);
}
float fbm(vec3 p, int n){ float a=.5, r=0.; for(int i=0;i<n;i++){ r+=a*ruido(p); p=p*2.03+vec3(17.1,3.7,9.2); a*=.5; } return r; }
// x = distancia al centro de celda más cercano, y = al segundo, z = número propio de la celda
vec3 celdas(vec3 p){
  ivec3 c=ivec3(floor(p)); float a=9., b=9., id=0.;
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){
    ivec3 q=c+ivec3(x,y,z); vec3 r=azar3(q); vec3 v=vec3(q)+r-p; float d=dot(v,v);
    if(d<a){ b=a; a=d; id=fract(r.x*7.31+r.y*3.17+r.z); } else if(d<b) b=d; }
  return vec3(sqrt(a),sqrt(b),id);
}
`;
