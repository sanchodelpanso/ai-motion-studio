// Whether headless Chrome gives the bake page a WebGPU adapter, and which (the WebGPU test).
import { chromium } from 'playwright';
for (const args of [[], ['--enable-unsafe-webgpu'], ['--enable-unsafe-webgpu', '--use-angle=metal']]) {
  const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args });
  const p = await b.newPage();
  await p.goto('http://127.0.0.1:5173/scripts/world/world.html');
  const r = await p.evaluate(async () => {
    if (!navigator.gpu) return 'no navigator.gpu';
    const a = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
    if (!a) return 'no adapter';
    const info = a.info ?? {};
    return { vendor: info.vendor, arch: info.architecture, desc: info.description, fallback: a.isFallbackAdapter, maxBuffer: a.limits.maxBufferSize, maxStorage: a.limits.maxStorageBufferBindingSize, features: [...a.features].filter(f => /timestamp|float32|shader-f16|bgra|subgroups/.test(f)) };
  });
  console.log(JSON.stringify(args), JSON.stringify(r));
  await b.close();
}
