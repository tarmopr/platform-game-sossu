export const GAME_WIDTH = 640;
export const GAME_HEIGHT = 360;
export const TILE_SIZE = 32;

export const PIXEL_FONT = '"Press Start 2P", "Silkscreen", monospace';

export const PHYSICS_CONFIG = {
  gravityY: 1120,
  maxFallSpeed: 540,
  runSpeed: 195,
  catChaseBonusSpeed: 245,
  groundAccel: 1450,
  groundDecel: 1650,
  turnaroundMultiplier: 1.55, // Agile Sheltie herding turnaround
  airAccel: 980,
  airDecel: 420,
  jumpVelocity: -415,
  jumpCutMultiplier: 0.48,
  stompBounceVelocity: -310,
  stompHighBounceVelocity: -425,
  coyoteTimeMs: 100,
  jumpBufferMs: 120,
  boofCooldownMs: 650,
  boofDurationMs: 220,
  zoomiesSpeed: 375,
  zoomiesDurationMs: 280,
  zoomiesCooldownMs: 1400,
  catChaseCooldownFactor: 0.65,
  curiosityDelayMs: 450,
  spinDurationMs: 420,
  invulnerableMs: 1200,
  maxHp: 8,
  bonesPerHeal: 25,
} as const;
