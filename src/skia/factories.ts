import { CanvasKitInstance } from "@/types";

export function getSkFactories(ck: CanvasKitInstance) {
  return {
    createPath: () => (ck.Path as unknown as { Make(): any }).Make(),
    
    createPaint: () => (ck.Paint as unknown as () => any)(),
    
    makeRect: (l: number, t: number, r: number, b: number) =>
      [l, t, r, b] as unknown as Float32Array,
      
    makeMatrix: (a: number, b: number, c: number, d: number, tx: number, ty: number) =>
      new Float32Array([a, b, 0, c, d, 0, tx, ty, 1]),
  };
}