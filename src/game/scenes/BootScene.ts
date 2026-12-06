import Phaser from 'phaser';

/**
 * BootScene initializes baseline pixel textures (expanded with generated HD pixel-art
 * sprite sheets & tilesets in PR #3) before launching the playable scene.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  public create(): void {
    this.createFallbackTextures();
    this.scene.start('SandboxScene');
  }

  private createFallbackTextures(): void {
    // Crisp placeholder Sheltie sprite (36x30) with tricolour coat until PR #3 HD sprites arrive
    const g = this.add.graphics();
    // Black coat body
    g.fillStyle(0x232635, 1);
    g.fillRoundedRect(4, 8, 26, 15, 5);
    // Fluffy white ruff
    g.fillStyle(0xf8f8fa, 1);
    g.fillCircle(24, 15, 6);
    // Tan cheeks & brows
    g.fillStyle(0xe59c4d, 1);
    g.fillCircle(27, 10, 4);
    g.fillRect(8, 21, 5, 6);
    g.fillRect(22, 21, 5, 6);
    // White paws & tail tip
    g.fillStyle(0xffffff, 1);
    g.fillRect(8, 25, 5, 3);
    g.fillRect(22, 25, 5, 3);
    g.fillCircle(3, 14, 3);
    // Tipped ears & dark eye/nose
    g.fillStyle(0x161823, 1);
    g.fillRect(22, 3, 4, 5);
    g.fillRect(27, 4, 4, 4);
    g.fillRect(28, 9, 2, 2);
    g.fillRect(31, 11, 2, 2);
    g.generateTexture('sossu-placeholder', 36, 30);
    g.clear();

    // Grass-dirt platform tile (32x32)
    g.fillStyle(0x7c4a26, 1);
    g.fillRect(0, 8, 32, 24);
    g.fillStyle(0x5b3419, 1);
    g.fillRect(2, 14, 10, 8);
    g.fillRect(16, 18, 12, 10);
    g.fillStyle(0x36b532, 1);
    g.fillRect(0, 0, 32, 10);
    g.fillStyle(0x63e348, 1);
    g.fillRect(0, 0, 32, 4);
    g.generateTexture('tile-grass', 32, 32);
    g.clear();

    // Grumpy mushroom dummy (28x28)
    g.fillStyle(0xd94326, 1);
    g.fillEllipse(14, 10, 26, 14);
    g.fillStyle(0xffd7b0, 1);
    g.fillRoundedRect(6, 14, 16, 13, 3);
    g.fillStyle(0x1c1926, 1);
    g.fillRect(9, 18, 3, 3);
    g.fillRect(16, 18, 3, 3);
    g.fillRect(10, 23, 8, 2);
    g.generateTexture('dummy-mushroom', 28, 28);
    g.clear();

    // Friendly Trail Dog NPC (34x28)
    g.fillStyle(0xd8a25e, 1);
    g.fillRoundedRect(4, 10, 24, 13, 5);
    g.fillCircle(24, 10, 6);
    g.fillStyle(0xfff1d6, 1);
    g.fillCircle(22, 15, 5);
    g.fillStyle(0x1b1d28, 1);
    g.fillRect(26, 9, 2, 2);
    g.fillRect(29, 11, 2, 2);
    g.generateTexture('friendly-dog', 34, 28);
    g.clear();

    // Dust & heart particles
    g.fillStyle(0xffffff, 1);
    g.fillCircle(4, 4, 4);
    g.generateTexture('particle-dust', 8, 8);
    g.clear();

    g.fillStyle(0xff4263, 1);
    g.fillCircle(4, 4, 3);
    g.fillCircle(8, 4, 3);
    g.fillTriangle(1, 5, 11, 5, 6, 11);
    g.generateTexture('particle-heart', 12, 12);
    g.clear();

    g.destroy();
  }
}
