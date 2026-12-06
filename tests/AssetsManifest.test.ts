import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { IMAGE_ASSETS, SPRITESHEET_ASSETS } from '../src/game/assets';

describe('HD Pixel-Art Asset Manifest', () => {
  it('has every declared spritesheet and image asset present and non-empty under public/', () => {
    const publicDir = path.resolve(process.cwd(), 'public');
    for (const entry of [...SPRITESHEET_ASSETS, ...IMAGE_ASSETS]) {
      const fullPath = path.join(publicDir, entry.path);
      expect(fs.existsSync(fullPath), `Missing asset: ${entry.path}`).toBe(true);
      const stat = fs.statSync(fullPath);
      expect(stat.size, `Empty asset: ${entry.path}`).toBeGreaterThan(100);
    }
  });

  it('includes a valid PWA web manifest, service worker, and all declared app icons under public/', () => {
    const publicDir = path.resolve(process.cwd(), 'public');
    const manifestPath = path.join(publicDir, 'manifest.webmanifest');
    const swPath = path.join(publicDir, 'sw.js');

    expect(fs.existsSync(manifestPath)).toBe(true);
    expect(fs.existsSync(swPath)).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
      name: string;
      display: string;
      orientation: string;
      icons: Array<{ src: string; sizes: string; purpose?: string }>;
    };

    expect(manifest.name).toContain('Sõssu');
    expect(manifest.display).toBe('fullscreen');
    expect(manifest.orientation).toBe('landscape');
    expect(manifest.icons.length).toBeGreaterThanOrEqual(3);

    for (const icon of manifest.icons) {
      const iconPath = path.join(publicDir, icon.src.replace(/^\.\//, ''));
      expect(fs.existsSync(iconPath), `Missing PWA icon: ${icon.src}`).toBe(true);
      expect(fs.statSync(iconPath).size).toBeGreaterThan(500);
    }
  });
});
