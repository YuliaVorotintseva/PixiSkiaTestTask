import '@pixi/canvas-renderer';
import '@pixi/canvas-display';
import '@pixi/canvas-graphics';
import '@pixi/canvas-sprite';

import { App } from './app';
import { setupUI } from './ui/controls';

const statusEl = document.getElementById('status')!;
statusEl.textContent = 'Loading CanvasKit WASM...';

async function main() {
  const app = new App({ width: 1200, height: 800, autoSwitchInterval: 0 });
  await app.initialize();

  statusEl.textContent = 'Done! Сreate new objects and move them :)';
  setupUI(app);
}

main().catch(error => {
  statusEl.textContent = error.message;
});