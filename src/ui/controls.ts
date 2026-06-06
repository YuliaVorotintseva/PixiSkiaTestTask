import { App } from '@/app';

export function setupUI(app: App) {
  const ui = document.getElementById('ui-overlay')!;

  const btnPdf = document.createElement('button');
  btnPdf.textContent = 'Export to PDF';
  btnPdf.onclick = async () => {
    if (!app.isReady()) {
      return;
    }

    const container = (app as any).containers.get((app as any).activeKey);

    try {
      const blob = await app.exportContainerToPDF(container, 800, 600);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'scene.pdf';
      a.click();
      URL.revokeObjectURL(url);
    } catch (error: unknown) {
      console.error((error as { message: string }).message);
    }
  };

  const btnAdd = document.createElement('button');
  btnAdd.textContent = 'Add new figure';
  btnAdd.onclick = () => app.addRandomGraphics();

  const btnSwitch = document.createElement('button');
  btnSwitch.textContent = 'Switch scene';
  btnSwitch.onclick = () => {
    const current = (app as any).activeKey;
    app.switchContainer(current === 'default' ? 'dynamic' : 'default');
  };

  ui.appendChild(btnPdf);
  ui.appendChild(btnAdd);
  ui.appendChild(btnSwitch);
}