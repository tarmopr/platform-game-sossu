import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import { PIXEL_FONT } from '../config';
import { getLevelByIndex } from '../levels';
import { getDifficultyProfile } from '../systems/DifficultyCurve';
import { touchControls } from '../ui/TouchControls';

export interface StoryCardInitData {
  levelIndex: number;
  carryScore?: number;
  carryBones?: number;
  bossRush?: boolean;
}

/**
 * Native 720p HD Comic Story Card transition screen styled after
 * docs/references/vignettes-story.jpg (adapts to ultrawide viewports).
 */
export class StoryCardScene extends Phaser.Scene {
  private initData!: StoryCardInitData;
  private proceeded = false;
  private rootContainer!: Phaser.GameObjects.Container;

  constructor() {
    super('StoryCardScene');
  }

  public init(data: StoryCardInitData): void {
    this.initData = data;
    this.proceeded = false;
  }

  public create(): void {
    if (this.scene.isActive('HudScene')) {
      this.scene.stop('HudScene');
    }
    touchControls.setGameplayActive(false);

    const level = getLevelByIndex(this.initData.levelIndex);
    const diff = getDifficultyProfile(level);
    this.cameras.main.setBackgroundColor('#192447');

    // Center all Story Card elements around x=0 in rootContainer, positioned at scale.width / 2
    const items: Phaser.GameObjects.GameObject[] = [];

    for (const hx of [-584, 584]) {
      items.push(this.add.image(hx, 52, 'ui-heart-full'));
    }
    for (const sx of [-516, 516]) {
      items.push(this.add.image(sx, 52, 'particle-sparkle').setScale(1.2));
    }
    for (const hy of [200, 324, 448]) {
      items.push(
        this.add.image(-516, hy, hy === 324 ? 'ui-heart-full' : 'particle-sparkle').setAlpha(0.85),
      );
      items.push(
        this.add.image(516, hy, hy === 324 ? 'ui-heart-full' : 'particle-sparkle').setAlpha(0.85),
      );
    }

    const stageBadge =
      level.chapter && level.stage
        ? `LEVEL ${level.chapter}-${level.stage} — ${level.title.toUpperCase()}`
        : `WORLD ${level.index} — ${level.title.toUpperCase()}`;

    items.push(
      this.add
        .text(0, 52, stageBadge, {
          fontFamily: PIXEL_FONT,
          fontSize: '20px',
          color: '#ffe869',
          stroke: '#0d1329',
          strokeThickness: 7,
          resolution: 2,
        })
        .setOrigin(0.5),
      this.add
        .text(0, 96, `DIFFICULTY: ${diff.starsText}  ${diff.label}`, {
          fontFamily: PIXEL_FONT,
          fontSize: '12px',
          color: diff.accentHex,
          stroke: '#0d1329',
          strokeThickness: 5,
          resolution: 2,
        })
        .setOrigin(0.5),
    );

    // Uniform crisp 16:9 widescreen framing across all 6 biomes + distinct stage accent tint!
    const panelW = 624;
    const panelH = 351;
    const stageFrameColors = [0xe8f0ff, 0xffe869, 0x68f4ff, 0xff85c0];
    const frameColor = stageFrameColors[((level.stage ?? 1) - 1) % stageFrameColors.length];

    items.push(
      this.add.rectangle(0, 320, panelW + 16, panelH + 16, 0x0d1329).setStrokeStyle(6, frameColor),
      this.add.image(0, 320, level.storyCardKey).setDisplaySize(panelW, panelH),
    );

    const TIPS = [
      'TIP: Press ↓ / S (or swipe ▾ / ▼) mid-air for a Fluffy Pounce that smashes crates!',
      'TIP: Bark at crows to make them drop shiny Blue Diamonds!',
      'TIP: Hold still near hidden gems for golden Sniff-Trail sparkles!',
      'TIP: Press ↓ / S (or swipe ▾ on D-Pad) on ledges to drop down!',
      'TIP: Greet checkpoint dogs for +1 HP & 8s rainbow Buddy Cheer!',
      'TIP: Unlock Cozy Wardrobe outfits in PLAY & STYLE with Blue Diamonds!',
      'TIP: Barking (BOOF!) gently herds nearby Golden Bones toward Sõssu!',
      'TIP: Use Zoomies dash to smash through wooden crates & Frost-Shrooms!',
      'TIP: Bark at Mega Robo-Vac first to stun it before stomping!',
      'TIP: Bark at King Frosty-Bump’s snowballs to shatter them into Candy Canes!',
      'TIP: Try Assist Mode in PLAY & STYLE for zero-HP pit rescues!',
      'TIP: Pause anytime & pick PHOTO MODE for clean postcard screenshots!',
      'TIP: Peppermint Candy Canes instantly refill your Zoomies bar to 100%!',
      'TIP: Jump onto the backs of cats after barking to chase them for speed!',
    ];
    const tipText = TIPS[(level.index - 1) % TIPS.length];

    items.push(
      this.add
        .text(0, 560, level.storyCaption, {
          fontFamily: PIXEL_FONT,
          fontSize: '13px',
          color: '#f2f7ff',
          align: 'center',
          wordWrap: { width: 1060 },
          lineSpacing: 11,
          resolution: 2,
        })
        .setOrigin(0.5),
      this.add
        .text(0, 622, tipText, {
          fontFamily: PIXEL_FONT,
          fontSize: '10px',
          color: '#ffe869',
          align: 'center',
          wordWrap: { width: 1040 },
          resolution: 2,
        })
        .setOrigin(0.5),
    );

    const prompt = this.add
      .text(0, 672, 'PRESS SPACE / TAP TO START →   (ESC BACK)', {
        fontFamily: PIXEL_FONT,
        fontSize: '15px',
        color: '#56f09f',
        resolution: 2,
      })
      .setOrigin(0.5);
    items.push(prompt);

    this.rootContainer = this.add.container(this.scale.width / 2, 0, items);

    const handleResize = (gameSize: Phaser.Structs.Size) => {
      this.rootContainer.setX(gameSize.width / 2);
      this.cameras.main?.setViewport(0, 0, gameSize.width, gameSize.height);
    };
    this.scale.on(Phaser.Scale.Events.RESIZE, handleResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, handleResize);
    });

    this.tweens.add({
      targets: prompt,
      alpha: 0.35,
      duration: 550,
      yoyo: true,
      repeat: -1,
    });

    const proceed = () => {
      if (this.proceeded) return;
      this.proceeded = true;
      soundEngine.unlock();
      soundEngine.playSheltieBoof();
      this.scene.start('PlayScene', {
        levelIndex: this.initData.levelIndex,
        carryScore: this.initData.carryScore ?? 0,
        carryBones: this.initData.carryBones ?? 0,
        bossRush: this.initData.bossRush,
      });
    };

    const goBack = () => {
      if (this.proceeded) return;
      this.proceeded = true;
      soundEngine.playMenuMove();
      this.scene.start('TitleScene');
    };

    this.input.once('pointerdown', proceed);
    this.input.keyboard?.once('keydown-SPACE', proceed);
    this.input.keyboard?.once('keydown-ENTER', proceed);
    this.input.keyboard?.once('keydown-ESC', goBack);
  }
}
