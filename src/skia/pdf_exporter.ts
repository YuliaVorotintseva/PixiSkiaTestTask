import * as PIXI from 'pixi.js';

import type { CanvasKitInstance, SkCanvas } from '@/types';
import { traverseToSkia } from '@/bridge/renderer';

export async function exportToPDF(
  container: PIXI.Container,
  width: number,
  height: number,
  ck: CanvasKitInstance
): Promise<Blob> {
  const pdfDocFactory = (ck as any).MakePDFDocument;
  if (!pdfDocFactory) {
    throw new Error(
      'MakePDFDocument not found.\n' +
      'canvaskit-wasm does not have PDF-backend.'
    );
  }

  const pdfDoc = pdfDocFactory();
  const surface = pdfDoc.beginPage(width, height);
  if (!surface){
    throw new Error('Failed to create PDF page');
  }

  const pageCanvas = surface.getCanvas();

  const bgPaint = (ck.Paint as unknown as () => any)();
  bgPaint.setColor(0xFFFFFFFF);
  bgPaint.setStyle(ck.PaintStyle.Fill);
  pageCanvas.drawRect(new Float32Array([0, 0, width, height]), bgPaint);

  try {
    traverseToSkia(container, pageCanvas as unknown as SkCanvas, ck);
  } catch (error: unknown) {
    console.error(error);
    throw error;
  }

  pdfDoc.endPage();
  const bytes = pdfDoc.close();

  bgPaint.delete();
  surface.delete();
  pdfDoc.delete();

  return new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' });
}