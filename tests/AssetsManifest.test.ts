import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { IMAGE_ASSETS } from '../src/game/assets';

describe('HD Pixel-Art Asset Manifest', () => {
  it('has every declared image asset present and non-empty under public/', () => {
    const publicDir = path.resolve(process.cwd(), 'public');
    for (const entry of IMAGE_ASSETS) {
      const fullPath = path.join(publicDir, entry.path);
      expect(fs.existsSync(fullPath), `Missing asset: ${entry.path}`).toBe(true);
      const stat = fs.statSync(fullPath);
      expect(stat.size, `Empty asset: ${entry.path}`).toBeGreaterThan(100);
    }
  });
});
