#!/usr/bin/env python3
"""
Renders high-craft store showcase screenshots for VaultVale README & Community Listing:
  1. docs/hero-obsidian-workspace.png (1280x720): Full Obsidian desktop workspace
     wearing VaultVale Hearthwood theme on the left + live VaultVale plugin on the right.
  2. docs/biomes-gallery.png (1280x760): All 6 biomes rendered live via WorldRenderer.
  3. docs/postcard-showcase.png: Real exported Hearthwood-framed Pixel Postcard PNG.
"""
import functools
import http.server
import json
import socketserver
import threading
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
THEME_CSS_PATH = ROOT.parent / "vaultvale-theme" / "theme.css"
DOCS_DIR = ROOT / "docs"


def start_server():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    server = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    t = threading.Thread(target=server.serve_forever, daemon=True)
    t.start()
    return server, port


def build_workspace_html(theme_css: str, plugin_css: str) -> str:
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <style>
    {theme_css}
    {plugin_css}
    * {{ box-sizing: border-box; margin: 0; padding: 0; }}
    html, body {{
      width: 1280px;
      height: 720px;
      overflow: hidden;
      background: var(--background-primary);
      color: var(--text-normal);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }}
    .ob-desktop {{
      display: grid;
      grid-template-columns: 184px 440px 1fr;
      grid-template-rows: 36px 1fr;
      width: 1280px;
      height: 720px;
    }}
    .ob-titlebar {{
      grid-column: 1 / -1;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 14px;
      background: var(--background-secondary-alt);
      border-bottom: 1px solid var(--background-modifier-border);
      font-size: 12.5px;
      color: var(--text-muted);
    }}
    .ob-tabs {{
      display: flex;
      gap: 6px;
      align-items: center;
    }}
    .workspace-tab-header {{
      padding: 5px 12px;
      background: var(--background-secondary);
      border: 1px solid var(--background-modifier-border);
      font-size: 12px;
      color: var(--text-muted);
    }}
    .workspace-tab-header.is-active {{
      background: var(--background-primary);
      color: var(--text-normal);
      font-weight: 700;
    }}
    .ob-explorer {{
      background: var(--background-secondary);
      border-right: 1px solid var(--background-modifier-border);
      padding: 12px 10px;
      font-size: 12.5px;
      color: var(--text-muted);
    }}
    .ob-vault-name {{
      font-weight: 800;
      font-size: 13px;
      color: var(--text-normal);
      padding-bottom: 8px;
      margin-bottom: 8px;
      border-bottom: 1px solid var(--background-modifier-border);
    }}
    .ob-folder {{
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--text-faint);
      margin: 10px 4px 4px;
      font-weight: 700;
    }}
    .nav-file-title {{
      padding: 5px 8px;
      margin-bottom: 2px;
      color: var(--text-muted);
    }}
    .nav-file-title.is-active {{
      background: var(--background-modifier-active-hover);
      color: var(--text-normal);
      font-weight: 700;
    }}
    .ob-note-pane {{
      background: var(--background-primary);
      border-right: 1px solid var(--background-modifier-border);
      padding: 20px 24px;
      overflow: hidden;
    }}
    .markdown-rendered h1 {{
      font-size: 22px;
      color: var(--h1-color);
      margin-bottom: 8px;
      font-weight: 800;
    }}
    .markdown-rendered h2 {{
      font-size: 16px;
      color: var(--h2-color);
      margin: 12px 0 6px;
      font-weight: 700;
    }}
    .tags {{
      display: flex;
      gap: 8px;
      margin-bottom: 10px;
    }}
    .tag {{
      font-size: 11.5px;
      padding: 2px 8px;
      color: var(--tag-color);
      background: var(--tag-background);
      border: 1px solid var(--tag-border-color);
    }}
    .internal-link {{
      color: var(--link-color);
      text-decoration: underline;
      font-weight: 600;
    }}
    .markdown-rendered blockquote {{
      margin: 10px 0;
      font-size: 13px;
    }}
    .task-list {{
      list-style: none;
      margin: 6px 0;
      font-size: 13px;
    }}
    .task-list li {{
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 6px;
    }}
    .markdown-rendered pre {{
      padding: 8px 11px;
      font-size: 12px;
      font-family: monospace;
      color: var(--code-normal);
      background: var(--code-background);
    }}
    .markdown-rendered table {{
      width: 100%;
      font-size: 12px;
      margin-top: 8px;
    }}
    .markdown-rendered th,
    .markdown-rendered td {{
      padding: 5px 8px;
      text-align: left;
      border-bottom: 1px solid var(--background-modifier-border);
    }}
    #vv-plugin-host {{
      min-width: 0;
      min-height: 0;
      overflow: hidden;
    }}
  </style>
</head>
<body class="theme-dark">
  <div class="ob-desktop">
    <header class="ob-titlebar">
      <div class="ob-tabs">
        <span class="workspace-tab-header is-active">Daily Hearth Log</span>
        <span class="workspace-tab-header">Distributed Systems MOC</span>
      </div>
      <div class="ob-tabs">
        <span class="workspace-tab-header is-active">VaultVale World</span>
      </div>
    </header>

    <aside class="ob-explorer">
      <div class="ob-vault-name">HearthStudy</div>
      <div class="ob-folder">Daily</div>
      <div class="nav-file-title is-active">2026-11-26.md</div>
      <div class="nav-file-title">2026-11-25.md</div>
      <div class="ob-folder">Architecture</div>
      <div class="nav-file-title">Distributed Systems MOC</div>
      <div class="nav-file-title">Canvas Pixel Math</div>
      <div class="ob-folder">Research</div>
      <div class="nav-file-title">Design Craft Notes</div>
      <div class="nav-file-title">Typography Rules</div>
      <div class="ob-folder">Archive</div>
      <div class="nav-file-title">Reading Notes 2026</div>
    </aside>

    <main class="ob-note-pane markdown-rendered">
      <h1>Daily Hearth Log</h1>
      <div class="tags">
        <span class="tag">#daily</span>
        <span class="tag">#homestead</span>
        <span class="tag">#systems</span>
      </div>
      <p>Linked hub: <span class="internal-link">[[Distributed Systems MOC]]</span> &amp; <span class="internal-link">[[VaultVale Launch]]</span>.</p>
      <blockquote>Every word written today grows crops outside the cabin; every folder &amp; backlink carves deeper subterranean shrines.</blockquote>
      <h2>Today&apos;s Quest Checklist</h2>
      <ul class="task-list">
        <li><input type="checkbox" class="task-list-item-checkbox" checked /><span>Outline replication log architecture</span></li>
        <li><input type="checkbox" class="task-list-item-checkbox" checked /><span>Verify integer pixel scaling math</span></li>
        <li><input type="checkbox" class="task-list-item-checkbox" /><span>Run 25m evening campfire focus</span></li>
      </ul>
      <hr />
      <h2>Vault Telemetry Snapshot</h2>
      <pre>streak: 5d · total_notes: 30 · focus_sparks: 50</pre>
      <table>
        <thead><tr><th>Folder Stratum</th><th>Landmark</th><th>Links</th></tr></thead>
        <tbody>
          <tr><td>Architecture</td><td>Ancient Tome</td><td>14</td></tr>
          <tr><td>Research</td><td>Crystal Shrine</td><td>9</td></tr>
          <tr><td>Archive</td><td>Relic Chest</td><td>5</td></tr>
        </tbody>
      </table>
    </main>

    <section id="vv-plugin-host"></section>
  </div>

  <script src="/harness/mock-obsidian.js"></script>
  <script>
    window.module = {{ exports: {{}} }};
    window.exports = window.module.exports;
    window.require = function (id) {{
      if (id === 'obsidian') return window.__MOCK_OBSIDIAN__;
      throw new Error('Unexpected require: ' + id);
    }};
  </script>
  <script src="/main.js"></script>
  <script>
    (async function boot() {{
      localStorage.setItem('vaultvale_harness_data', JSON.stringify({{
        biome: 'meadow',
        companion: 'fox',
        timeOfDay: 'dusk',
        dailyWordGoal: 400,
        focusCompletedSessions: 2,
        focusSparks: 50,
        placedDecor: [{{ id: 'd1', kind: 'lantern', xNorm: 0.14 }}, {{ id: 'd2', kind: 'planter', xNorm: 0.38 }}],
        license: {{
          active: true,
          tier: 'pro',
          planLabel: 'Studio Showcase',
          licenseKey: 'SHOWCASE',
          email: '',
          productId: 'showcase',
          verifiedAt: Date.now()
        }}
      }}));
      const PluginClass = window.module.exports.default || window.module.exports;
      const manifestResp = await fetch('/manifest.json');
      const manifest = await manifestResp.json();
      const plugin = new PluginClass(window.__MOCK_APP__, manifest);
      window.__VV_PLUGIN__ = plugin;
      await plugin.onload();
      const host = document.getElementById('vv-plugin-host');
      const view = window.__VV_VIEW_FACTORY__.factory({{ container: host }});
      window.__VV_VIEW__ = view;
      window.__MOCK_APP__.workspace.getLeavesOfType = (t) => (t === window.__VV_VIEW_FACTORY__.type ? [{{ view }}] : []);
      await view.onOpen();
    }})();
  </script>
</body>
</html>"""


def build_biomes_grid_html(cards_json: str) -> str:
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <style>
    * {{ box-sizing: border-box; margin: 0; padding: 0; }}
    html, body {{
      width: 1280px;
      height: 760px;
      overflow: hidden;
      background: #141c28;
      color: #f4ead6;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }}
    .wrap {{
      padding: 20px 24px;
      display: flex;
      flex-direction: column;
      gap: 14px;
      height: 100%;
    }}
    .header {{
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 2px solid #2e3b52;
      padding-bottom: 10px;
    }}
    .title {{
      font-size: 20px;
      font-weight: 800;
      letter-spacing: -0.01em;
    }}
    .sub {{
      font-size: 13px;
      color: #9eb0c7;
    }}
    .grid {{
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 14px;
      flex: 1 1 auto;
    }}
    .card {{
      display: flex;
      flex-direction: column;
      background: #1b2536;
      border: 2px solid #374966;
      box-shadow: 3px 3px 0 #0a0f18;
      overflow: hidden;
    }}
    .card-top {{
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 7px 10px;
      background: #161e2b;
      border-bottom: 1px solid #2e3b52;
      font-size: 13px;
      font-weight: 700;
    }}
    .badge {{
      font-size: 10.5px;
      font-weight: 800;
      padding: 2px 6px;
      letter-spacing: 0.04em;
    }}
    .badge.free {{ background: #3d6f36; color: #fbf6ec; }}
    .badge.pro {{ background: #f59e0b; color: #161006; }}
    .card img {{
      width: 100%;
      flex: 1 1 auto;
      object-fit: cover;
      image-rendering: pixelated;
      display: block;
    }}
    .card-sub {{
      padding: 5px 10px;
      font-size: 11.5px;
      color: #9eb0c7;
      background: #161e2b;
      border-top: 1px solid #2e3b52;
    }}
  </style>
</head>
<body>
  <div class="wrap">
    <div class="header">
      <div class="title">6 Handcrafted 16-Bit Homestead Biomes &amp; Subterranean Cavern Palettes</div>
      <div class="sub">100% Procedural Pixel Canvas · Dawn / Day / Dusk / Night Cycles</div>
    </div>
    <div class="grid" id="grid"></div>
  </div>
  <script>
    const cards = {cards_json};
    const grid = document.getElementById('grid');
    cards.forEach((c) => {{
      const el = document.createElement('div');
      el.className = 'card';
      el.innerHTML = `
        <div class="card-top">
          <span>${{c.title}}</span>
          <span class="badge ${{c.tier === 'FREE' ? 'free' : 'pro'}}">${{c.tier}}</span>
        </div>
        <img src="${{c.img}}" alt="${{c.title}}" />
        <div class="card-sub">${{c.desc}}</div>
      `;
      grid.appendChild(el);
    }});
  </script>
</body>
</html>"""


def main():
    DOCS_DIR.mkdir(parents=True, exist_ok=True)
    theme_css = THEME_CSS_PATH.read_text(encoding="utf-8")
    plugin_css = (ROOT / "styles.css").read_text(encoding="utf-8")

    server, port = start_server()
    base_url = f"http://127.0.0.1:{port}"

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)

        # 1. Obsidian Desktop Workspace Hero + Export Postcard
        ctx = browser.new_context(viewport={"width": 1280, "height": 720}, accept_downloads=True)
        page = ctx.new_page()
        page.route(f"{base_url}/showcase-workspace.html", lambda route: route.fulfill(
            status=200,
            content_type="text/html",
            body=build_workspace_html(theme_css, plugin_css)
        ))
        page.goto(f"{base_url}/showcase-workspace.html", wait_until="networkidle")
        page.wait_for_selector(".vv-canvas")
        page.wait_for_timeout(450)
        # Click a landmark so inspector shows rich live note metadata
        page.evaluate("""() => {
          const targets = window.__VV_VIEW__.renderer.getHitTargets();
          const lm = targets.find(t => t.notePath && t.notePath.includes('Systems MOC')) || targets.find(t => t.notePath);
          if (lm) {
            const canvas = document.querySelector('.vv-canvas');
            const r = canvas.getBoundingClientRect();
            const dims = window.__VV_VIEW__.renderer.getDimensions();
            const cx = r.left + ((lm.x + lm.w / 2) / dims.logicalW) * r.width;
            const cy = r.top + ((lm.y + lm.h / 2) / dims.logicalH) * r.height;
            canvas.dispatchEvent(new MouseEvent('pointermove', { clientX: cx, clientY: cy, bubbles: true }));
          }
        }""")
        page.wait_for_timeout(150)
        hero_path = DOCS_DIR / "hero-obsidian-workspace.png"
        page.screenshot(path=str(hero_path))

        # 2. Export real Postcard PNG from live plugin
        with page.expect_download() as dl_info:
            page.click('button[aria-label="Export Pixel Postcard PNG"]')
        postcard_path = DOCS_DIR / "postcard-showcase.png"
        dl_info.value.save_as(str(postcard_path))

        # 3. Capture all 6 live biomes rendered directly by WorldRenderer
        configs = [
            ("meadow", "day", "fox", "Sunlit Clover Meadow", "FREE", "Daylight · Cedar cottage & emerald clover"),
            ("autumn", "dusk", "cat", "Amber Harvest Orchard", "PRO", "Dusk · Burnt-orange maples & harvest beds"),
            ("blossom", "dawn", "fox", "Dawn Petal Terrace", "PRO", "Dawn · Soft rose-lavender blossom drift"),
            ("winter", "night", "owl", "Starlit Frost Hearth", "PRO", "Starlit Night · Frozen pines & crystal snow"),
            ("mycelium", "night", "wisp", "Luminous Spore Grotto", "PRO", "Deep Bioluminescent Night · Cyan cap glow"),
            ("ember", "dusk", "owl", "Basalt Ember Sanctum", "PRO", "Volcanic Dusk · Molten forge & obsidian slate"),
        ]
        cards = []
        for biome, sky, comp, title, tier, desc in configs:
            page.select_option(".vv-select", biome)
            page.evaluate(f"""async () => {{
              await window.__VV_PLUGIN__.saveSettings({{ biome: '{biome}', timeOfDay: '{sky}', companion: '{comp}' }});
              window.__VV_VIEW__.syncRenderer();
            }}""")
            page.wait_for_timeout(200)
            data_url = page.evaluate("""() => document.querySelector('.vv-canvas').toDataURL('image/png')""")
            cards.append({"title": title, "tier": tier, "desc": desc, "img": data_url})

        ctx.close()

        gpage = browser.new_page(viewport={"width": 1280, "height": 760}, device_scale_factor=1)
        gpage.set_content(build_biomes_grid_html(json.dumps(cards)), wait_until="load")
        biomes_path = DOCS_DIR / "biomes-gallery.png"
        gpage.screenshot(path=str(biomes_path))
        gpage.close()
        browser.close()

    server.shutdown()
    print("Generated:", hero_path, Image.open(hero_path).size)
    print("Generated:", biomes_path, Image.open(biomes_path).size)
    print("Generated:", postcard_path, Image.open(postcard_path).size)


if __name__ == "__main__":
    main()
