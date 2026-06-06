import * as PIXI from 'pixi.js';

export interface ISkiaEngine {
  renderContainerToCanvas(container: PIXI.Container, canvas: HTMLCanvasElement): Promise<void>;
  exportContainerToPDF(container: PIXI.Container, width: number, height: number): Promise<Blob>;
  initialize(): Promise<void>;
  isReady(): boolean;
}

export interface IAppConfig {
  width: number;
  height: number;
  autoSwitchInterval?: number;
}

export type CanvasKitInstance = Awaited<ReturnType<typeof import('canvaskit-wasm').default>>;

export interface SkCanvas {
  save(): void;
  restore(): void;
  concat(matrix: Float32Array): void;
  clear(color: [number, number, number, number]): void;
  drawRect(rect: Float32Array, paint: any): void;
  drawPath(path: any, paint: any): void;
  drawImageRect(img: any, src: Float32Array, dst: Float32Array, paint?: any, fastSample?: boolean): void;
}