(function () {
  const now = Date.now();
  const day = 86400000;

  const SAMPLE_NOTES = [
    { path: 'Daily/2026-11-26.md', content: '# Daily Hearth Log\n\n- [x] Outline architecture\n- [x] Verify pixel proportions\n- [ ] Publish preview\n\n' + 'word '.repeat(260), mtime: now },
    { path: 'Daily/2026-11-25.md', content: '# Yesterday\n- [x] Draft palette tokens\n' + 'word '.repeat(210), mtime: now - day },
    { path: 'Daily/2026-11-24.md', content: '# Earlier\n- [x] Prototype canvas\n' + 'word '.repeat(190), mtime: now - 2 * day },
    { path: 'Daily/2026-11-23.md', content: '# Streak Day\n' + 'word '.repeat(180), mtime: now - 3 * day },
    { path: 'Daily/2026-11-22.md', content: '# Streak Start\n' + 'word '.repeat(160), mtime: now - 4 * day },
    { path: 'Architecture/Distributed Systems MOC.md', content: '# Systems Index\nCore principles for resilient storage and crisp abstractions.\n' + 'word '.repeat(420), mtime: now - 2 * day },
    { path: 'Architecture/Canvas Pixel Math.md', content: '# Integer Pixel Scaling\nOffscreen buffer blitting.\n' + 'word '.repeat(310), mtime: now - 3 * day },
    { path: 'Research/Design Craft Notes.md', content: '# Visual Craft\nHue-shifted shadows & spring curves.\n' + 'word '.repeat(350), mtime: now - day },
    { path: 'Research/Typography Rules.md', content: '# Type Hierarchy\nHumanist sans + tabular numerals.\n' + 'word '.repeat(220), mtime: now - 4 * day },
    { path: 'Projects/VaultVale Launch.md', content: '# Release Checklist\n- [x] Build TS\n- [x] Audit UI\n' + 'word '.repeat(290), mtime: now },
    { path: 'Projects/FilingCraft Notes.md', content: '# XBRL Normalizer\nSEC EDGAR deduplication.\n' + 'word '.repeat(240), mtime: now - 5 * day },
    { path: 'Archive/Reading Notes 2026.md', content: '# Book Highlights\nLong-term compound notes.\n' + 'word '.repeat(510), mtime: now - 7 * day },
    { path: 'Archive/Field Sketchbook.md', content: '# Field Observations\nBotanical and geological strata notes.\n' + 'word '.repeat(300), mtime: now - 9 * day }
  ];

  // Expand to 30 notes so Tier 2 Guild Study renders cleanly in default demo
  for (let i = 0; i < 17; i++) {
    SAMPLE_NOTES.push({
      path: `Research/Study-Note-${i + 1}.md`,
      content: `# Study Note ${i + 1}\n- [x] Reviewed\n` + 'note '.repeat(140),
      mtime: now - ((i % 6) + 1) * day
    });
  }

  const files = SAMPLE_NOTES.map((n) => {
    const parts = n.path.split('/');
    const fileName = parts[parts.length - 1];
    const basename = fileName.replace(/\.md$/, '');
    const folder = parts.slice(0, -1).join('/') || '/';
    return {
      path: n.path,
      name: fileName,
      basename,
      extension: 'md',
      parent: { path: folder },
      stat: { mtime: n.mtime, ctime: n.mtime, size: n.content.length },
      __content: n.content
    };
  });

  const resolvedLinks = {
    'Daily/2026-11-26.md': {
      'Architecture/Distributed Systems MOC.md': 2,
      'Projects/VaultVale Launch.md': 1
    },
    'Research/Design Craft Notes.md': {
      'Architecture/Distributed Systems MOC.md': 1,
      'Architecture/Canvas Pixel Math.md': 2,
      'Research/Typography Rules.md': 1
    },
    'Projects/VaultVale Launch.md': {
      'Architecture/Distributed Systems MOC.md': 2,
      'Research/Design Craft Notes.md': 2
    },
    'Archive/Reading Notes 2026.md': {
      'Architecture/Distributed Systems MOC.md': 1
    }
  };

  function enhanceEl(el) {
    if (!el || el.__vvEnhanced) return el;
    el.__vvEnhanced = true;
    el.empty = function () {
      while (this.firstChild) this.removeChild(this.firstChild);
    };
    el.addClass = function (c) {
      this.classList.add(c);
    };
    el.createDiv = function (opts) {
      return this.createEl('div', opts);
    };
    el.createSpan = function (opts) {
      return this.createEl('span', opts);
    };
    el.createEl = function (tag, opts) {
      const child = document.createElement(tag);
      if (typeof opts === 'string') {
        child.textContent = opts;
      } else if (opts) {
        if (opts.cls) {
          String(opts.cls).split(/\s+/).filter(Boolean).forEach((c) => child.classList.add(c));
        }
        if (opts.text !== undefined) child.textContent = String(opts.text);
        if (opts.value !== undefined) child.value = String(opts.value);
        if (opts.href !== undefined) child.href = String(opts.href);
        if (opts.attr) {
          Object.entries(opts.attr).forEach(([k, v]) => child.setAttribute(k, String(v)));
        }
      }
      enhanceEl(child);
      this.appendChild(child);
      return child;
    };
    return el;
  }

  window.createEl = function (tag, opts) {
    const el = document.createElement(tag);
    if (typeof opts === 'string') {
      el.textContent = opts;
    } else if (opts) {
      if (opts.cls) String(opts.cls).split(/\s+/).filter(Boolean).forEach((c) => el.classList.add(c));
      if (opts.text !== undefined) el.textContent = String(opts.text);
      if (opts.value !== undefined) el.value = String(opts.value);
      if (opts.href !== undefined) el.href = String(opts.href);
      if (opts.attr) Object.entries(opts.attr).forEach(([k, v]) => el.setAttribute(k, String(v)));
    }
    return enhanceEl(el);
  };

  class Notice {
    constructor(msg) {
      window.__VV_NOTICES__.push(String(msg));
      const box = document.getElementById('vv-notice-toast');
      if (box) {
        box.textContent = String(msg);
        box.hidden = false;
        clearTimeout(window.__VV_NOTICE_T__);
        window.__VV_NOTICE_T__ = setTimeout(() => { box.hidden = true; }, 2400);
      }
    }
  }

  class ItemView {
    constructor(leaf) {
      this.leaf = leaf;
      this.contentEl = enhanceEl(leaf.container);
    }
  }

  class PluginSettingTab {
    constructor(app, plugin) {
      this.app = app;
      this.plugin = plugin;
      this.containerEl = enhanceEl(document.createElement('div'));
    }
  }

  class Setting {
    constructor(containerEl) {
      this.row = enhanceEl(containerEl).createDiv({ cls: 'setting-item' });
      this.info = this.row.createDiv({ cls: 'setting-item-info' });
      this.control = this.row.createDiv({ cls: 'setting-item-control' });
    }
    setName(name) {
      this.info.createDiv({ cls: 'setting-item-name', text: name });
      return this;
    }
    setDesc(desc) {
      this.info.createDiv({ cls: 'setting-item-description', text: desc });
      return this;
    }
    setHeading() {
      this.row.classList.add('setting-item-heading');
      return this;
    }
    addText(cb) {
      const input = this.control.createEl('input');
      input.type = 'text';
      cb({
        setPlaceholder: (p) => { input.placeholder = p; },
        onChange: (fn) => input.addEventListener('input', () => fn(input.value))
      });
      return this;
    }
    addButton(cb) {
      const btn = this.control.createEl('button');
      btn.type = 'button';
      const api = {
        setButtonText: (t) => { btn.textContent = t; return api; },
        setCta: () => { btn.classList.add('mod-cta'); return api; },
        onClick: (fn) => { btn.addEventListener('click', fn); return api; }
      };
      cb(api);
      return this;
    }
    addDropdown(cb) {
      const sel = this.control.createEl('select');
      const api = {
        addOption: (v, label) => {
          const o = sel.createEl('option', { value: v, text: label });
          return api;
        },
        setValue: (v) => { sel.value = v; return api; },
        onChange: (fn) => { sel.addEventListener('change', () => fn(sel.value)); return api; }
      };
      cb(api);
      return this;
    }
    addSlider(cb) {
      const inp = this.control.createEl('input');
      inp.type = 'range';
      const api = {
        setLimits: (min, max, step) => { inp.min = min; inp.max = max; inp.step = step; return api; },
        setValue: (v) => { inp.value = String(v); return api; },
        setDynamicTooltip: () => api,
        onChange: (fn) => { inp.addEventListener('input', () => fn(Number(inp.value))); return api; }
      };
      cb(api);
      return this;
    }
    addToggle(cb) {
      const inp = this.control.createEl('input');
      inp.type = 'checkbox';
      const api = {
        setValue: (v) => { inp.checked = Boolean(v); return api; },
        onChange: (fn) => { inp.addEventListener('change', () => fn(inp.checked)); return api; }
      };
      cb(api);
      return this;
    }
  }

  class Plugin {
    constructor(app, manifest) {
      this.app = app;
      this.manifest = manifest;
    }
    async loadData() {
      const raw = localStorage.getItem('vaultvale_harness_data');
      return raw ? JSON.parse(raw) : null;
    }
    async saveData(d) {
      localStorage.setItem('vaultvale_harness_data', JSON.stringify(d));
    }
    registerView(type, factory) {
      window.__VV_VIEW_FACTORY__ = { type, factory };
    }
    addRibbonIcon() {}
    addCommand() {}
    addSettingTab(tab) {
      window.__VV_SETTING_TAB__ = tab;
    }
    registerEvent() {}
  }

  window.__VV_OPENED_NOTES__ = [];
  window.__VV_NOTICES__ = [];

  window.__MOCK_OBSIDIAN__ = {
    Notice,
    ItemView,
    PluginSettingTab,
    Setting,
    Plugin,
    addIcon() {},
    async requestUrl(req) {
      const res = await fetch(req.url, { method: req.method || 'GET', headers: req.headers, body: req.body });
      const text = await res.text();
      let json = null;
      try { json = JSON.parse(text); } catch {}
      return { status: res.status, text, json };
    }
  };

  window.__MOCK_APP__ = {
    vault: {
      getName: () => 'HearthStudy',
      getMarkdownFiles: () => files,
      cachedRead: async (f) => f.__content || '',
      on: () => ({})
    },
    metadataCache: { resolvedLinks },
    workspace: {
      onLayoutReady: (cb) => setTimeout(cb, 0),
      openLinkText: async (notePath) => {
        window.__VV_OPENED_NOTES__.push(notePath);
        const banner = document.getElementById('vv-opened-note-banner');
        if (banner) banner.textContent = `Opened Obsidian Note: ${notePath}`;
      },
      getLeavesOfType: () => [],
      getRightLeaf: () => null,
      getLeaf: () => null,
      revealLeaf: async () => {}
    },
    setting: {
      open: () => {
        const modal = document.getElementById('vv-settings-modal');
        const body = document.getElementById('vv-settings-body');
        if (modal && body && window.__VV_SETTING_TAB__) {
          window.__VV_SETTING_TAB__.containerEl = enhanceEl(body);
          window.__VV_SETTING_TAB__.display();
          modal.hidden = false;
        }
      },
      openTabById: () => {}
    }
  };
})();
