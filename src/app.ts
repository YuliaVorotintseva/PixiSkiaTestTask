import * as PIXI from 'pixi.js';

import { IAppConfig, ISkiaEngine, SkCanvas } from './types';
import { loadCanvasKit, getCanvasKit } from './skia/engine';
import { exportToPDF } from './skia/pdf_exporter';
import { traverseToSkia } from './bridge/renderer';

export class App implements ISkiaEngine {
  private draggedObj: PIXI.DisplayObject | null = null;
  private dragOffsetX = 0;
  private dragOffsetY = 0;
  private interactionTarget: PIXI.DisplayObject | null = null;
  private pixiApp: PIXI.Application;
  private canvasElement: HTMLCanvasElement;
  private containers: Map<string, PIXI.Container> = new Map();
  private activeKey = 'default';
  private skiaReady = false;
  private skiaCanvas: HTMLCanvasElement | null = null;
  private autoSwitchTimer: NodeJS.Timeout | null = null;

  constructor(config: IAppConfig) {
    this.pixiApp = new PIXI.Application({
      width: config.width,
      height: config.height,
      forceCanvas: true,
      backgroundColor: 0x111111,
      antialias: true
    });

    this.canvasElement = this.pixiApp.view as HTMLCanvasElement;
    this.canvasElement.style.position = 'absolute';
    this.canvasElement.style.top = '0';
    this.canvasElement.style.left = '0';
    this.canvasElement.style.zIndex = '2';
    document.body.appendChild(this.canvasElement);

    this.skiaCanvas = document.createElement('canvas');
    this.skiaCanvas.width = config.width;
    this.skiaCanvas.height = config.height;
    this.skiaCanvas.style.position = 'absolute';
    this.skiaCanvas.style.top = '0';
    this.skiaCanvas.style.left = '0';
    this.skiaCanvas.style.pointerEvents = 'auto';
    this.skiaCanvas.style.opacity = '0.8';
    this.skiaCanvas.style.zIndex = '1';
    document.body.appendChild(this.skiaCanvas);

    this.setupScenes(config);
    this.setupInteraction();
    this.startAutoSwitch(config.autoSwitchInterval);
  }

  async initialize(): Promise<void> {
    await loadCanvasKit();
    this.skiaReady = true;
  }

  isReady(): boolean {
    return this.skiaReady;
  }

  private setupScenes(config: IAppConfig) {
    const c1 = new PIXI.Container();
    this.createDemoGraphics(c1);
    this.containers.set('default', c1);
    this.pixiApp.stage.addChild(c1);

    const c2 = new PIXI.Container();
    this.containers.set('dynamic', c2);
    c2.visible = false;
    this.pixiApp.stage.addChild(c2);
  }

  private createDemoGraphics(container: PIXI.Container) {
    const rect = new PIXI.Graphics();
    rect.beginFill(Math.floor(Math.random() * 0xFFFFFF));
    rect.drawRect(100, 100, 150, 80);
    rect.endFill();
    rect.eventMode = 'static';
    rect.cursor = 'pointer';
    rect.on('pointerdown', () => console.log('[Pixi] rect pointerdown'));
    rect.on('pointerup', () => console.log('[Pixi] rect pointerup'));
    container.addChild(rect);

    const circle = new PIXI.Graphics();
    circle.beginFill(Math.floor(Math.random() * 0xFFFFFF));
    circle.drawCircle(400, 250, 50);
    circle.endFill();
    circle.eventMode = 'static';
    circle.cursor = 'pointer';
    circle.on('pointerdown', () => console.log('[Pixi] rect pointerdown'));
    circle.on('pointerup', () => console.log('[Pixi] rect pointerup'));
    container.addChild(circle);
  }

  async renderContainerToCanvas(container: PIXI.Container, canvasEl: HTMLCanvasElement): Promise<void> {
    if (!this.skiaReady) {
      throw new Error('Skia is not ready');
    }
    const ck = getCanvasKit();

    const surface = ck.MakeCanvasSurface(canvasEl);
    if (!surface) {
      return;
    }

    const skCanvas = surface.getCanvas();

    skCanvas.clear([0x11, 0x11, 0x11, 1]);

    traverseToSkia(container, skCanvas as unknown as SkCanvas, ck);

    surface.flush();
    surface.delete();
  }

  async exportContainerToPDF(container: PIXI.Container, w: number, h: number): Promise<Blob> {
    if (!this.skiaReady){
      throw new Error('Skia is not ready');
    }
    const ck = getCanvasKit();
    return exportToPDF(container, w, h, ck);
  }

  private setupInteraction() {
    const handle = (canvas: HTMLCanvasElement, e: PointerEvent, type: 'down' | 'move' | 'up') => {
      const worldPos = this.screenToWorld(e, canvas);

      if (type === 'down') this.startDrag(worldPos);
      if (type === 'move') this.updateDrag(worldPos);
      if (type === 'up') this.stopDrag();

      const target = this.getHitObject(worldPos);
      if (target && type === 'down') {
        this.interactionTarget = target;
        target.alpha = 0.7;
        (target as any).emit?.('pointerdown', { type: 'pointerdown', global: worldPos, originalEvent: e });
      }
      if (type === 'up' && this.interactionTarget) {
        this.interactionTarget.alpha = 1;
        (this.interactionTarget as any).emit?.('pointerup', { type: 'pointerup', global: worldPos, originalEvent: e });
        this.interactionTarget = null;
      }
    };

    const bindCanvas = (canvas: HTMLCanvasElement | null) => {
      if (!canvas) return;
      canvas.addEventListener('pointerdown', (e: Event) => handle(canvas, e as PointerEvent, 'down'));
      canvas.addEventListener('pointermove', (e: Event) => handle(canvas, e as PointerEvent, 'move'));
      canvas.addEventListener('pointerup', (e: Event) => handle(canvas, e as PointerEvent, 'up'));
    };

    bindCanvas(this.canvasElement);
    bindCanvas(this.skiaCanvas);

    window.addEventListener('pointerup', () => this.stopDrag());
    window.addEventListener('pointermove', (e: Event) => { });
  }

  private screenToWorld(e: PointerEvent, canvas: HTMLCanvasElement): PIXI.Point {
    const rect = canvas.getBoundingClientRect();
    const screenPt = new PIXI.Point(e.clientX - rect.left, e.clientY - rect.top);
    return this.pixiApp.stage.worldTransform.applyInverse(screenPt, new PIXI.Point());
  }

  private getHitObject(worldPos: PIXI.Point): PIXI.DisplayObject | null {
    const active = this.containers.get(this.activeKey);
    if (!active) return null;
    for (let i = active.children.length - 1; i >= 0; i--) {
      const child = active.children[i];
      if (child.getBounds().contains(worldPos.x, worldPos.y)) return child;
    }
    return null;
  }

  private startDrag(pos: PIXI.Point) {
    const target = this.getHitObject(pos);
    if (target && target.eventMode === 'static') {
      this.draggedObj = target;
      this.dragOffsetX = target.x - pos.x;
      this.dragOffsetY = target.y - pos.y;
      if (target.parent) target.parent.setChildIndex(target, target.parent.children.length - 1);
    }
  }

  private updateDrag(pos: PIXI.Point) {
    if (this.draggedObj) {
      this.draggedObj.x = pos.x + this.dragOffsetX;
      this.draggedObj.y = pos.y + this.dragOffsetY;
    }
  }

  private stopDrag() {
    this.draggedObj = null;
  }

  private startAutoSwitch(interval?: number) {
    if (!interval) return;
    const keys = Array.from(this.containers.keys());
    let idx = 0;
    this.autoSwitchTimer = setInterval(() => {
      this.switchContainer(keys[(idx + 1) % keys.length]);
      idx++;
    }, interval * 1000);
  }

  switchContainer(key: string) {
    if (!this.containers.has(key)) return;

    for (const [k, c] of this.containers) {
      c.visible = k === key;
    }
    this.activeKey = key;
    console.log(`Switched to container: ${key}`);
  }

  addRandomGraphics() {
    const container = this.containers.get(this.activeKey)!;
    const g = new PIXI.Graphics();
    const color = Math.floor(Math.random() * 0xFFFFFF);
    const x = Math.random() * 1040 + 80;
    const y = Math.random() * 640 + 80;

    g.x = x;
    g.y = y;
    g.rotation = Math.random() * Math.PI;
    g.scale.set(0.8 + Math.random() * 0.8);

    g.beginFill(color);
    if (Math.random() > 0.5) {
      g.drawRect(-30, -30, 50 + Math.random() * 100, 50 + Math.random() * 100);
    } else {
      g.drawCircle(0, 0, 50);
    }
    g.endFill();

    g.eventMode = 'static';
    g.cursor = 'pointer';
    g.on('pointerdown', () => console.log('[Pixi] rect pointerdown'));
    g.on('pointerup', () => console.log('[Pixi] rect pointerup'));

    container.addChild(g);
    console.log('Added random graphics');
  }
}