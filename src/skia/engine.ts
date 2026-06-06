import CanvasKitInit from 'canvaskit-wasm';

let CanvasKitInstance: Awaited<ReturnType<typeof CanvasKitInit>> | null = null;

export async function loadCanvasKit(): Promise<void> {
  if (CanvasKitInstance) return;

  CanvasKitInstance = await CanvasKitInit({
    locateFile: (path: string) => {
      if (path.endsWith('.wasm')) return '/canvaskit.wasm';
      return path;
    }
  });
}

export function getCanvasKit() {
  if (!CanvasKitInstance) {
    throw new Error('CanvasKit is not initialized');
  }
  return CanvasKitInstance;
}