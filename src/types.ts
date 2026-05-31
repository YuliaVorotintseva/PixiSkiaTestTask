import * as PIXI from 'pixi.js';

export interface ISkiaEngine {
  renderContainerToCanvas(container: PIXI.Container, canvas: HTMLCanvasElement): void;
  exportContainerToPDF(container: PIXI.Container, width: number, height: number): Promise<Blob>;
  initialize(): Promise<void>;
  isReady(): boolean;
}

export interface IAppConfig {
  width: number;
  height: number;
  autoSwitchInterval?: number;
}