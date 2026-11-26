#!/usr/bin/env python3
"""
Visual & E2E Playwright audit for VaultVale Obsidian Plugin:
  - Renders narrow sidebar (360x800 Light & Dark) and wide desktop leaf (1280x800)
  - Exercises Free vs Pro unlocking, biome switching, click-to-open-note, Focus Timer & Postcard PNG export
  - Verifies zero console/page errors and zero horizontal overflow
"""
import functools
import http.server
import json
import socketserver
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SHOT_DIR = ROOT / "harness" / "screenshots"


def start_server():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    server = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    t = threading.Thread(target=server.serve_forever, daemon=True)
    t.start()
    return server, port


def audit_dom(page):
    return page.evaluate("""() => {
      const issues = [];
      const root = document.querySelector('.vv-root');
      if (!root) return ['Missing .vv-root'];
      if (root.scrollWidth > root.clientWidth + 2) {
        issues.push(`Horizontal overflow: scrollWidth=${root.scrollWidth} > clientWidth=${root.clientWidth}`);
      }
      const canvas = document.querySelector('.vv-canvas');
      if (!canvas || canvas.width < 160 || canvas.height < 160) {
        issues.push('Canvas missing or collapsed');
      }
      return issues;
    }""")


def main():
    SHOT_DIR.mkdir(parents=True, exist_ok=True)
    server, port = start_server()
    base_url = f"http://127.0.0.1:{port}"
    errors = []

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)

        # 1. Narrow Obsidian Sidebar (360x800, Light & Dark)
        sctx = browser.new_context(viewport={"width": 360, "height": 800})
        spage = sctx.new_page()
        spage.on("pageerror", lambda e: errors.append(f"sidebar pageerror: {e}"))
        spage.on("console", lambda m: errors.append(f"sidebar console.{m.type}: {m.text}") if m.type == "error" else None)
        spage.goto(f"{base_url}/harness/preview.html", wait_until="networkidle")
        spage.wait_for_selector(".vv-canvas")
        spage.wait_for_timeout(350)
        issues = audit_dom(spage)
        assert not issues, f"Sidebar Light issues: {issues}"
        spage.screenshot(path=str(SHOT_DIR / "sidebar-light.png"))

        spage.click("#ob-theme-toggle")
        spage.click('button.vv-chip:has-text("Night")')
        spage.wait_for_timeout(250)
        issues = audit_dom(spage)
        assert not issues, f"Sidebar Dark issues: {issues}"
        spage.screenshot(path=str(SHOT_DIR / "sidebar-dark.png"))
        sctx.close()

        # 2. Wide Desktop Leaf (1280x800) - Free + Pro Biomes + Interactions
        dctx = browser.new_context(viewport={"width": 1280, "height": 800}, accept_downloads=True)
        dctx.route(
            "https://api.gumroad.com/v2/licenses/verify",
            lambda route: route.fulfill(
                status=200,
                content_type="application/json",
                body=json.dumps({
                    "success": True,
                    "uses": 1,
                    "purchase": {"email": "cozy@vaultvale.test", "refunded": False, "chargebacked": False}
                })
            )
        )
        dpage = dctx.new_page()
        dpage.on("pageerror", lambda e: errors.append(f"desktop pageerror: {e}"))
        dpage.on("console", lambda m: errors.append(f"desktop console.{m.type}: {m.text}") if m.type == "error" else None)
        dpage.goto(f"{base_url}/harness/preview.html", wait_until="networkidle")
        dpage.wait_for_selector(".vv-canvas")
        dpage.wait_for_timeout(350)
        assert not audit_dom(dpage), "Desktop Free Light DOM failure"
        dpage.click('button.vv-chip:has-text("Day")')
        dpage.wait_for_timeout(200)
        dpage.screenshot(path=str(SHOT_DIR / "desktop-free-meadow.png"))

        # Test clicking a subterranean landmark opens an Obsidian note!
        click_ok = dpage.evaluate("""() => {
          const targets = window.__VV_VIEW__.renderer.getHitTargets();
          const lm = targets.find(t => t.notePath && !t.lockedPro);
          if (!lm) return false;
          const canvas = document.querySelector('.vv-canvas');
          const r = canvas.getBoundingClientRect();
          const dims = window.__VV_VIEW__.renderer.getDimensions();
          const cx = r.left + ((lm.x + lm.w / 2) / dims.logicalW) * r.width;
          const cy = r.top + ((lm.y + lm.h / 2) / dims.logicalH) * r.height;
          canvas.dispatchEvent(new MouseEvent('click', { clientX: cx, clientY: cy, bubbles: true }));
          return true;
        }""")
        assert click_ok, "Could not find clickable landmark target"
        dpage.wait_for_timeout(120)
        opened = dpage.evaluate("() => window.__VV_OPENED_NOTES__")
        assert len(opened) >= 1, f"Clicking landmark did not open note! opened={opened}"

        # Test Focus Timer toggle
        dpage.click(".vv-focus-pill button")
        dpage.wait_for_timeout(1200)
        assert "Pause" in dpage.inner_text(".vv-focus-pill button")

        # Open Settings and activate Pro with mocked Gumroad license
        dpage.click('button[aria-label="VaultVale Settings & License"]')
        dpage.wait_for_selector("#vv-settings-modal:not([hidden])")
        dpage.fill('#vv-settings-body input[type="text"]', "DEMO-PRO-KEY-999")
        dpage.click('#vv-settings-body button:has-text("Activate Pro")')
        dpage.wait_for_timeout(200)
        dpage.click("#vv-settings-close")
        assert dpage.inner_text(".vv-tier-pill") == "PRO"

        # Switch to Dark Mode + Mycelium Grotto (Dusk/Night) & capture
        dpage.click("#ob-theme-toggle")
        dpage.select_option(".vv-select", "mycelium")
        dpage.click('button.vv-chip:has-text("Night")')
        dpage.click('button.vv-chip:has-text("Wisp")')
        dpage.wait_for_timeout(300)
        dpage.screenshot(path=str(SHOT_DIR / "desktop-pro-mycelium.png"))

        # Switch to Winter Frost Hearth (Dawn) & capture
        dpage.select_option(".vv-select", "winter")
        dpage.click('button.vv-chip:has-text("Dawn")')
        dpage.click('button.vv-chip:has-text("Owl")')
        dpage.wait_for_timeout(300)
        dpage.screenshot(path=str(SHOT_DIR / "desktop-pro-winter.png"))

        # Verify Postcard PNG Download
        with dpage.expect_download() as dl_info:
            dpage.click('button[aria-label="Export Pixel Postcard PNG"]')
        dl = dl_info.value
        tmp_png = SHOT_DIR / "exported-postcard-sample.png"
        dl.save_as(str(tmp_png))
        assert tmp_png.stat().st_size > 4000, "Exported postcard PNG unexpectedly small"

        dctx.close()
        browser.close()

    server.shutdown()
    assert not errors, f"Console/page errors detected: {errors}"
    print("PLAYWRIGHT AUDIT PASSED: Sidebar Light/Dark, Desktop Free/Pro Biomes, Click-to-Note, Focus Timer, Postcard PNG Export.")


if __name__ == "__main__":
    main()
