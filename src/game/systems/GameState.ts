import { PHYSICS_CONFIG } from '../config';

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  bones: number;
  score: number;
  diamondsFound: number;
  diamondsTotal: number;
  levelIndex: number;
  levelTitle: string;
  zoomiesReadyRatio: number; // 0..1 (1 = ready)
  zoomiesJustReady?: boolean;
  hasHeartShield?: boolean;
  muted: boolean;
  musicMuted: boolean;
  sfxMuted: boolean;
  bossHp?: number;
  bossMaxHp?: number;
  bossName?: string;
  levelProgress?: number; // 0..1
  checkpointProgress?: number; // 0..1
}

/**
 * Pure, unit-testable run/level state tracking HP, Cozy Pink Heart Shield,
 * Golden Bones, Score, secret Blue Diamonds, and stomp/zoomies combos.
 */
export class GameState {
  public hp: number = PHYSICS_CONFIG.maxHp;
  public readonly maxHp: number = PHYSICS_CONFIG.maxHp;
  public hasHeartShield = false;
  public bones = 0;
  public score = 0;
  public stompCombo = 0;
  public tookDamageThisLevel = false;
  public readonly diamondsCollected = new Set<string>();
  public readonly diamondsTotal = 3;

  public resetForLevel(carryScore = 0, carryBones = 0): void {
    this.hp = this.maxHp;
    this.hasHeartShield = false;
    this.bones = carryBones;
    this.score = carryScore;
    this.stompCombo = 0;
    this.tookDamageThisLevel = false;
    this.diamondsCollected.clear();
  }

  public addBone(bonesPerHeal: number = PHYSICS_CONFIG.bonesPerHeal): { healed: boolean } {
    this.bones += 1;
    this.score += 100;
    let healed = false;
    if (this.bones % Math.max(1, bonesPerHeal) === 0 && this.hp < this.maxHp) {
      this.hp = Math.min(this.maxHp, this.hp + 1);
      healed = true;
    }
    return { healed };
  }

  public addDiamond(id: string): boolean {
    if (this.diamondsCollected.has(id)) return false;
    this.diamondsCollected.add(id);
    this.score += 500;
    return true;
  }

  public heal(amount = 1): boolean {
    if (this.hp >= this.maxHp) return false;
    this.hp = Math.min(this.maxHp, this.hp + amount);
    return true;
  }

  public addStompKill(): number {
    this.stompCombo += 1;
    const pts = 200 * this.stompCombo;
    this.score += pts;
    return pts;
  }

  public addBonusScore(points: number): void {
    this.score += Math.max(0, Math.round(points));
  }

  public resetCombo(): void {
    this.stompCombo = 0;
  }

  public grantHeartShield(): void {
    this.hasHeartShield = true;
    this.heal(2);
    this.score += 300;
  }

  public takeDamage(amount = 1): { isDead: boolean; shieldBroken: boolean } {
    if (this.hasHeartShield && amount > 0) {
      this.hasHeartShield = false;
      this.stompCombo = 0;
      return { isDead: false, shieldBroken: true };
    }
    this.hp = Math.max(0, this.hp - amount);
    if (amount > 0) {
      this.tookDamageThisLevel = true;
    }
    this.stompCombo = 0;
    return { isDead: this.hp <= 0, shieldBroken: false };
  }

  public computeClearBonus(elapsedMs: number, parSeconds = 90): number {
    const hpBonus = this.hp * 250;
    const elapsedSec = Math.floor(elapsedMs / 1000);
    const timeBonus = Math.max(0, (parSeconds - elapsedSec) * 15);
    return hpBonus + timeBonus;
  }
}

export function formatScore(score: number): string {
  return String(Math.max(0, Math.floor(score))).padStart(6, '0');
}
