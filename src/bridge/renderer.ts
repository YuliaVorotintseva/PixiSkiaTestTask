import * as PIXI from 'pixi.js';

import { CanvasKitInstance, SkCanvas } from '@/types';

export function traverseToSkia(
  container: PIXI.Container,
  canvas: SkCanvas,
  ck: CanvasKitInstance
): void {
  canvas.save();
  const matrix = container.worldTransform;
  canvas.concat(
    new Float32Array([matrix.a, matrix.b, 0, matrix.c, matrix.d, 0, matrix.tx, matrix.ty, 1])
  );

  for (const child of container.children) {
    canvas.save();
    applyTransform(child, canvas, ck);

    if (child instanceof PIXI.Sprite) {
      renderSprite(child as PIXI.Sprite, canvas, ck);
    } else if (child instanceof PIXI.Graphics) {
      renderGraphics(child as PIXI.Graphics, canvas, ck);
    }
    canvas.restore();
  }
  canvas.restore();
}

function applyTransform(
  obj: PIXI.DisplayObject,
  canvas: SkCanvas,
  ck: CanvasKitInstance
): void {
  const parentWorld = obj.parent?.worldTransform ?? new PIXI.Matrix().identity();
  const parentInv = new PIXI.Matrix().copyFrom(parentWorld).invert();
  const localM = new PIXI.Matrix().copyFrom(obj.worldTransform).prepend(parentInv);

  const skMatrix = new Float32Array([
    localM.a, localM.b, 0,
    localM.c, localM.d, 0,
    localM.tx, localM.ty, 1
  ]);
  canvas.concat(skMatrix);
}

function renderGraphics(
  graphics: PIXI.Graphics,
  canvas: SkCanvas,
  ck: CanvasKitInstance
): void {
  const PathFactory = ck.Path as unknown as { Make(): any };
  const PaintFactory = ck.Paint as unknown as { (): any };

  const path = PathFactory.Make();
  const data = (graphics as any).geometry?.graphicsData || [];

  for (const cmd of data) {
    if (cmd.type === PIXI.SHAPES.RECT) {
      const { x, y, width, height } = cmd.shape;
      path.addRect([x, y, x + width, y + height]);
    } 
    else if (cmd.type === PIXI.SHAPES.POLY) {
      const pts = cmd.shape.points;
      if (pts.length >= 2) {
        path.moveTo(pts[0], pts[1]);
        for (let i = 2; i < pts.length; i += 2) {
          path.lineTo(pts[i], pts[i + 1]);
        }
        if (cmd.shape.closePath) path.close();
      }
    } 
    else if (cmd.type === PIXI.SHAPES.CIRC || cmd.type === PIXI.SHAPES.ELIP) {
      const s = cmd.shape as PIXI.Circle | PIXI.Ellipse;
      const r = 'radius' in s ? s.radius : (s as any).rx || 0;
      const cy = 'y' in s ? s.y : 0;
      const cx = 'x' in s ? s.x : 0;
      path.addOval([cx - r, cy - r, cx + r, cy + r]);
    }
  }

  const fillPaint = PaintFactory();
  if (graphics.fill) {
    fillPaint.setColor(graphics.fill.color | 0xFF000000);
    fillPaint.setStyle(ck.PaintStyle.Fill);
    canvas.drawPath(path, fillPaint);
  }

  const strokePaint = PaintFactory();
  if (graphics.line) {
    strokePaint.setColor(graphics.line.color | 0xFF000000);
    strokePaint.setStyle(ck.PaintStyle.Stroke);
    strokePaint.setStrokeWidth(graphics.line.width);
    canvas.drawPath(path, strokePaint);
  }

  path.delete();
  fillPaint.delete();
  strokePaint.delete();
}

async function renderSprite(
  sprite: PIXI.Sprite,
  canvas: SkCanvas,
  ck: CanvasKitInstance
): Promise<void> {
  const resource = sprite.texture?.baseTexture?.resource;
  if (!resource) return;

  const imgSource = (resource as { source?: HTMLImageElement | HTMLCanvasElement }).source;
  if (!imgSource) return;

  if (imgSource instanceof HTMLImageElement && !imgSource.complete) return;
  if (imgSource instanceof HTMLCanvasElement && (imgSource.width === 0 || imgSource.height === 0)) return;

  const skImage = ck.MakeImageFromCanvasImageSource(imgSource);
  if (!skImage) return;

  const w = skImage.width();
  const h = skImage.height();
  const srcRect = [0, 0, w, h] as unknown as Float32Array;

  const ax = sprite.anchor.x;
  const ay = sprite.anchor.y;
  const dstRect = [
    -ax * sprite.width,
    -ay * sprite.height,
    (1 - ax) * sprite.width,
    (1 - ay) * sprite.height
  ] as unknown as Float32Array;

  canvas.drawImageRect(skImage, srcRect, dstRect, 0);
  skImage.delete();
}