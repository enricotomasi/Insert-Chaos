export interface Point {x:number; y:number}
export const clamp = (n:number, min:number, max:number) => Math.max(min, Math.min(n, max));
export const mod = (n:number, size:number) => ((n % size) + size) % size;
export const overlap = (a:Point, b:Point, x:number, y=x) => Math.abs(a.x-b.x) < x && Math.abs(a.y-b.y) < y;
export const mix = (a:number,b:number,t:number) => a+(b-a)*t;
export const arrows = [{x:0,y:-1},{x:-1,y:0},{x:0,y:1},{x:1,y:0}] as const;
