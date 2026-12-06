import Phaser from 'phaser';
import './styles.css';
import { BootScene } from './game/scenes/BootScene';
import { HudScene } from './game/scenes/HudScene';
import { PlayScene } from './game/scenes/PlayScene';
import { StoryCardScene } from './game/scenes/StoryCardScene';
import { TitleScene } from './game/scenes/TitleScene';
import { VictoryScene } from './game/scenes/VictoryScene';
import { mobileViewport } from './game/ui/MobileViewport';
import { touchControls } from './game/ui/TouchControls';

mobileViewport.init();
mobileViewport.registerServiceWorker();
mobileViewport.onOverlayVisibilityChange((blocked) => {
  touchControls.setOverlayBlocked(blocked);
});

const initialSize = mobileViewport.getInitialGameSize();

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: initialSize.width,
  height: initialSize.height,
  backgroundColor: '#141b38',
  pixelArt: true,
  roundPixels: true,
  antialias: false,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
  scene: [BootScene, TitleScene, StoryCardScene, PlayScene, HudScene, VictoryScene],
};

const game = new Phaser.Game(config);
mobileViewport.attachGame(game);
