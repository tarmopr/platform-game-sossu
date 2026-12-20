export const GAME_WIDTH = 1280;
export const MAX_GAME_WIDTH = 1920; // Adaptive ultrawide mobile support (up to ~24:9) at native 720p height
export const GAME_HEIGHT = 720;
export const WORLD_SCALE = 2; // Logical level coordinates (640x360) map 2x to native 1280x720 HD
export const TILE_SIZE = 32 * WORLD_SCALE; // 64px native crisp HD tiles

declare const __APP_VERSION__: string | undefined;
export const GAME_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '3.4.2';

export const PIXEL_FONT = '"Press Start 2P", "Silkscreen", monospace';

export const PHYSICS_CONFIG = {
  gravityY: 2150,
  maxFallSpeed: 1080,
  runSpeed: 410,
  catChaseBonusSpeed: 510,
  groundAccel: 3000,
  groundDecel: 3400,
  turnaroundMultiplier: 1.6, // Agile Sheltie herding turnaround
  airAccel: 2100,
  airDecel: 860,
  jumpVelocity: -940, // ~205px native height (>3.2 tiles) on a single jump
  doubleJumpVelocity: -800, // Playful Sheltie mid-air double jump (~149px extra!)
  jumpCutMultiplier: 0.48,
  stompBounceVelocity: -680,
  stompHighBounceVelocity: -940,
  springBounceVelocity: -1080, // Sofa cushion / springy leaf pile launch through one-way platforms
  coyoteTimeMs: 115,
  jumpBufferMs: 130,
  boofCooldownMs: 620,
  boofDurationMs: 240,
  zoomiesSpeed: 760,
  zoomiesDurationMs: 280,
  zoomiesCooldownMs: 6000, // Tactical 6.0s recharge (+ bone/stomp/smash bonuses & 100% Candy Cane!)
  zoomiesBoneRefundMs: 400, // Collecting a Golden Bone shaves 0.4s off Zoomies cooldown
  zoomiesStompRefundMs: 1000, // Stomping an enemy shaves 1.0s off Zoomies cooldown
  zoomiesSmashRefundFraction: 0.2, // Capped once per dash (1.2s)
  catChaseCooldownFactor: 0.8,
  curiosityDelayMs: 450,
  spinDurationMs: 420,
  invulnerableMs: 1200,
  respawnInvulnerableMs: 1500,
  maxHp: 8,
  bonesPerHeal: 25,
} as const;
