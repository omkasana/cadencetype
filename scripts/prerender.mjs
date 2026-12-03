import fs from 'node:fs';
import path from 'node:path';

const distHtmlPath = path.resolve(process.cwd(), 'dist', 'index.html');
const html = fs.readFileSync(distHtmlPath, 'utf8');

const ssrShell = `<div id="root"><main style="min-height:100vh;display:flex;flex-direction:column;justify-content:space-between;background:#09050a;color:#f8fafc;font-family:'Plus Jakarta Sans',system-ui,sans-serif;padding:20px 24px">
  <header style="display:flex;align-items:center;justify-content:space-between;max-width:1280px;width:100%;margin:0 auto">
    <strong>CadenceType — Free Online Typing Speed Test</strong>
    <nav aria-label="Typing test modes" style="display:flex;gap:14px;font-size:13px">
      <a href="/?mode=time&amp;t=15" style="color:#e2e8f0">15s Speed Test</a>
      <a href="/?mode=time&amp;t=30" style="color:#e2e8f0">30s Typing Test</a>
      <a href="/?mode=time&amp;t=60" style="color:#e2e8f0">60s (1 Minute) WPM Test</a>
      <a href="/?mode=words&amp;t=30" style="color:#e2e8f0">Word Test</a>
      <a href="/?mode=quote" style="color:#e2e8f0">Quote Typing</a>
      <a href="/?mode=code" style="color:#e2e8f0">Code Typing Practice</a>
    </nav>
  </header>
  <section style="max-width:896px;width:100%;margin:0 auto;text-align:center">
    <h1 style="font-size:28px;font-weight:600;margin:0 0 12px">
      <span style="display:block;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#94a3b8;margin-bottom:6px">Free Online Typing Speed Test · WPM &amp; Code Practice</span>
      Type at the speed of <em style="color:#fb7185">pure cadence</em>
    </h1>
    <p style="color:#cbd5e1;font-size:15px;line-height:1.6;margin:0 0 18px">
      Measure your live Words Per Minute (WPM), raw speed, accuracy, consistency, and Tricky Keys in an ad-free studio featuring Cherry MX mechanical keyboard acoustics, TypeScript/Rust/Python code snippets, and interactive WebGL shader backgrounds.
    </p>
  </section>
  <footer style="text-align:center;font-size:12px;color:#94a3b8">
    Net WPM = (Correct Characters / 5) / Minutes Elapsed · Supports 15s, 30s, 60s timed tests, word challenges, quotes, and code syntax.
  </footer>
</main></div>`;

if (!html.includes('<div id="root"></div>')) {
  throw new Error('Expected empty <div id="root"></div> placeholder in dist/index.html');
}

const out = html.replace('<div id="root"></div>', ssrShell);
fs.writeFileSync(distHtmlPath, out, 'utf8');
console.log('✓ Pre-rendered static SEO shell into dist/index.html');
