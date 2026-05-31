const statusEl = document.getElementById('status')!;
statusEl.textContent = 'Загрузка CanvasKit WASM...';

async function main() {
}

main().catch((err: unknown) => {
	statusEl.textContent = `Ошибка: ${(err as { message: string }).message}`;
	console.error(err);
});