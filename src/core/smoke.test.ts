import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const distDir = join(process.cwd(), 'dist');

function loadBuiltApp() {
  const html = readFileSync(join(distDir, 'index.html'), 'utf8');
  const assetMatch = html.match(/src="(\/assets\/[^"]+\.js)"/);
  expect(assetMatch, 'dist/index.html should reference a built JS asset').toBeTruthy();
  const assetPath = join(distDir, assetMatch![1].replace(/^\//, ''));
  expect(existsSync(assetPath), 'built asset should exist').toBe(true);
  const js = readFileSync(assetPath, 'utf8');
  return { html, js };
}

describe('built app smoke check', () => {
  let html: string;
  let js: string;

  beforeAll(() => {
    ({ html, js } = loadBuiltApp());
  });

  it('ships an index.html with the app mount point', () => {
    expect(html).toContain('<div id="app">');
    expect(html).toContain('<title>TestMaze</title>');
  });

  it('bundle contains the app markers', () => {
    expect(js).toContain('Run tests');
    expect(js).toContain('tm-canvas');
    expect(js).toContain('TestMaze');
  });

  it('bundle executes against a minimal DOM stub and mounts the app', () => {
    const elements = new Map<string, any>();
    const makeEl = (id: string) => {
      const el: any = {
        id,
        innerHTML: '',
        textContent: '',
        value: '',
        disabled: false,
        hidden: false,
        children: [],
        style: {},
        setAttribute: () => {},
        getAttribute: () => null,
        addEventListener: () => {},
        appendChild: (c: any) => { el.children.push(c); return c; },
        getContext: () => new Proxy({}, { get: () => () => {} }),
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }),
        width: 800,
        height: 600,
      };
      return el;
    };
    const getEl = (id: string) => {
      if (!elements.has(id)) elements.set(id, makeEl(id));
      return elements.get(id);
    };
    const app = getEl('app');
    const listeners: Record<string, Function[]> = {};
    const windowStub: any = {
      matchMedia: () => ({ matches: false }),
      addEventListener: (t: string, fn: Function) => { (listeners[t] ??= []).push(fn); },
      innerWidth: 1024,
      innerHeight: 768,
    };
    const documentStub: any = {
      getElementById: getEl,
      createElement: () => makeEl('created'),
      querySelectorAll: () => [],
      addEventListener: () => {},
    };
    const localStorageStub = {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {},
    };
    const performanceStub = { now: () => 0 };
    const raf = () => 0;

    const fn = new Function(
      'window', 'document', 'localStorage', 'performance', 'requestAnimationFrame',
      'setTimeout', 'clearTimeout', 'console', 'MutationObserver', 'localStorage',
      js
    );
    fn(windowStub, documentStub, localStorageStub, performanceStub, raf, setTimeout, clearTimeout, console, class { observe() {} disconnect() {} }, localStorageStub);

    // The app should have rendered the shell into #app and created the canvas.
    expect(app.innerHTML).toContain('tm-canvas');
    expect(app.innerHTML).toContain('tm-run');
    expect(getEl('tm-canvas')).toBeTruthy();
    expect(getEl('tm-run')).toBeTruthy();
  });
});
