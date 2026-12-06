export const GAME_WIDTH = 1280;
export const MAX_GAME_WIDTH = 1920; // Adaptive ultrawide mobile support (up to ~24:9) at native 720p height
export const GAME_HEIGHT = 720;
export const WORLD_SCALE = 2; // Logical level coordinates (640x360) map 2x to native 1280x720 HD
export const TILE_SIZE = 32 * WORLD_SCALE; // 64px native crisp HD tiles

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
  zoomiesCooldownMs: 1350,
  catChaseCooldownFactor: 0.65,
  curiosityDelayMs: 450,
  spinDurationMs: 420,
  invulnerableMs: 1200,
  maxHp: 8,
  bonesPerHeal: 25,
} as const;
