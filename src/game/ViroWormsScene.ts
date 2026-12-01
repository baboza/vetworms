import * as Phaser from "phaser";
import { VirusCharacter, WeaponDef, MapTheme } from "@/data/types";
import { VIRUSES, SQUAD_PRESETS } from "@/data/viruses";
import { WEAPONS } from "@/data/weapons";
import { MAP_THEMES } from "@/data/maps";
import { sfx } from "./sound";
import type { RoomAction, LiveMoveState } from "@/lib/multiplayer";

export const SLOT_COLORS = [
  "#38bdf8",
  "#fb7185",
  "#34d399",
  "#fbbf24",
  "#c084fc",
  "#f97316",
  "#2dd4bf",
  "#f472b6",
];

export interface PlayerSlotConfig {
  name: string;
  squadId: string;
  customIds?: string[];
}

export interface UnitState {
  id: string;
  team: number; // slot index 0..7
  index: number;
  virus: VirusCharacter;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  facing: 1 | -1;
  grounded: boolean;
  alive: boolean;
  statuses: {
    burn: number;
    paralysis: number;
    latency: number;
  };
  container: Phaser.GameObjects.Container;
  hpBar: Phaser.GameObjects.Graphics;
  bodyGfx: Phaser.GameObjects.Graphics;
  statusText: Phaser.GameObjects.Text;
  panicText: Phaser.GameObjects.Text;
  weaponHoldText: Phaser.GameObjects.Text;
}

interface ProjectileObj {
  x: number;
  y: number;
  vx: number;
  vy: number;
  weapon: WeaponDef;
  ownerTeam: number;
  isSubmunition?: boolean;
  splitDone?: boolean;
  age: number;
  gfx: Phaser.GameObjects.Arc;
}

interface CrateObj {
  x: number;
  y: number;
  vy: number;
  active: boolean;
  gfx: Phaser.GameObjects.Container;
}

export interface HudSnapshot {
  turnTeam: number;
  turnNumber: number;
  timeLeft: number;
  wind: number;
  activeUnitName: string;
  activeUnitVirus: VirusCharacter | null;
  selectedWeaponId: string;
  ammoMap: Record<string, number>;
  team0Hp: number;
  team0MaxHp: number;
  team1Hp: number;
  team1MaxHp: number;
  playerScores: {
    slot: number;
    name: string;
    hp: number;
    maxHp: number;
    color: string;
    alive: boolean;
  }[];
  phase: "aim" | "firing" | "settling" | "quiz" | "gameover";
  winner: number | null;
  isMyTurn: boolean;
  activeEventBanner: string | null;
  activeUnitStatuses: string[];
  ropeAttached: boolean;
  parachuteActive: boolean;
}

export interface GameConfigOptions {
  mode: "solo" | "hotseat" | "online";
  localTeam: number;
  team0SquadId: string;
  team1SquadId: string;
  customTeam0Ids?: string[];
  customTeam1Ids?: string[];
  playerConfigs?: PlayerSlotConfig[];
  mapId: string;
  seed: number;
  onHudUpdate: (hud: HudSnapshot) => void;
  onCrateQuiz: () => void;
  onWeaponUnlocked?: (weapon: WeaponDef) => void;
  onKillAnnouncement?: (label: string) => void;
  onLocalShot?: (action: RoomAction) => void;
  onLocalMove?: (move: LiveMoveState) => void;
  onGameOver?: (winner: number) => void;
}

const WORLD_H = 820;
const WATER_Y = 755;
const GRAVITY = 520;
const TURN_SECONDS = 30;

export class ViroWormsScene extends Phaser.Scene {
  private opts!: GameConfigOptions;
  private mapTheme!: MapTheme;

  // Destructible terrain
  private terrainTex!: Phaser.Textures.CanvasTexture;
  private terrainCtx!: CanvasRenderingContext2D;
  private terrainAlpha!: Uint8Array;
  private terrainImage!: Phaser.GameObjects.Image;

  // Entities
  private units: UnitState[] = [];
  private projectiles: ProjectileObj[] = [];
  private crates: CrateObj[] = [];
  private aimGfx!: Phaser.GameObjects.Graphics;
  private waterGfx!: Phaser.GameObjects.Graphics;
  private activeRingGfx!: Phaser.GameObjects.Graphics;
  private windParticles: { x: number; y: number; len: number; speedMul: number; alpha: number }[] = [];
  private windGfx!: Phaser.GameObjects.Graphics;
  private ropeGfx!: Phaser.GameObjects.Graphics;
  private parachuteGfx!: Phaser.GameObjects.Graphics;
  private waterY = WATER_Y;
  private activeEventBanner: string | null = null;
  private ropeAnchor: { x: number; y: number; length: number } | null = null;
  private parachuteActive = false;
  private isOverviewZoom = false;
  private bgDots: { dot: Phaser.GameObjects.Arc; vy: number; phase: number }[] = [];
  private hazardBubbles: { x: number; y: number; r: number; speed: number }[] = [];
  private lastTickSecond = -1;
  private lastEquipSpeechTime = 0;
  private firstBloodDone = false;
  private turnKills = 0;
  private lastMoveSentAt = 0;
  private lastSentSignature = "";
  private remoteWalkUntil = 0;

  // Turn & Input state
  private playerCount = 2;
  private worldW = 1600;
  private playerNames: string[] = ["TEAM A", "TEAM B"];
  private turnTeam = 0;
  private turnNumber = 1;
  private teamUnitCursor: number[] = [0, 0];
  private phase: "aim" | "firing" | "settling" | "quiz" | "gameover" = "aim";
  private winner: number | null = null;
  private turnTimer = TURN_SECONDS;
  private wind = 0; // -120..120
  private selectedWeaponId = "spike_missile";
  private ammoByTeam: Record<string, number>[] = [{}, {}];

  // Aiming
  private aimAngleDeg = -45; // -180..180
  private aimPower = 0.65; // 0.1..1.0
  private isDraggingAim = false;
  private dragStart = new Phaser.Math.Vector2();
  private isPanning = false;
  private panStart = new Phaser.Math.Vector2();
  private camFollowTarget: { x: number; y: number } | null = null;

  // Virtual mobile controls state
  public moveLeft = false;
  public moveRight = false;
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private keySpace?: Phaser.Input.Keyboard.Key;
  private settleClock = 0;
  private waterPhase = 0;
  private botTimeoutId: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    super("ViroWormsScene");
  }

  init(data: GameConfigOptions) {
    this.opts = data;
    this.mapTheme =
      MAP_THEMES.find((m) => m.id === data.mapId) || MAP_THEMES[0];
    this.units = [];
    this.projectiles = [];
    this.crates = [];
    this.playerCount =
      data.playerConfigs && data.playerConfigs.length >= 2
        ? Math.min(8, data.playerConfigs.length)
        : 2;
    this.worldW =
      this.playerCount <= 3 ? 1600 : this.playerCount <= 5 ? 2050 : 2550;
    this.playerNames =
      data.playerConfigs && data.playerConfigs.length >= 2
        ? data.playerConfigs.map((p) => p.name)
        : ["TEAM A", "TEAM B"];
    this.turnTeam = 0;
    this.turnNumber = 1;
    this.teamUnitCursor = new Array(this.playerCount).fill(0);
    this.phase = "aim";
    this.winner = null;
    this.turnTimer = TURN_SECONDS;
    this.wind = this.seededRandom(data.seed) * 160 - 80;
    this.selectedWeaponId = "spike_missile";

    const initAmmo: Record<string, number> = {};
    WEAPONS.forEach((w) => {
      initAmmo[w.id] = w.ammo;
    });
    this.ammoByTeam = Array.from({ length: this.playerCount }, () => ({
      ...initAmmo,
    }));
  }

  private seededRandom(seed: number): number {
    const x = Math.sin(seed + 1) * 10000;
    return x - Math.floor(x);
  }

  create() {
    this.cameras.main.setBounds(0, 0, this.worldW, WORLD_H);

    // 1. Background gradient
    const bg = this.add.graphics();
    const cTop = Phaser.Display.Color.HexStringToColor(this.mapTheme.skyTop).color;
    const cBot = Phaser.Display.Color.HexStringToColor(this.mapTheme.skyBottom).color;
    bg.fillGradientStyle(cTop, cTop, cBot, cBot, 1);
    bg.fillRect(0, 0, this.worldW, WORLD_H);

    // Subtle animated floating bio-particles in background
    this.bgDots = [];
    for (let i = 0; i < 36; i++) {
      const px = this.seededRandom(this.opts.seed + i * 7) * this.worldW;
      const py = this.seededRandom(this.opts.seed + i * 13) * (WATER_Y - 80);
      const r = 4 + this.seededRandom(this.opts.seed + i * 19) * 12;
      const dot = this.add.circle(px, py, r, 0xffffff, 0.06);
      dot.setDepth(0);
      this.bgDots.push({
        dot,
        vy: -8 - this.seededRandom(this.opts.seed + i * 29) * 12,
        phase: i * 0.7,
      });
    }

    this.hazardBubbles = Array.from({ length: 18 }, () => ({
      x: Math.random() * this.worldW,
      y: WATER_Y + Math.random() * 40,
      r: 2 + Math.random() * 4,
      speed: 22 + Math.random() * 35,
    }));

    // 2. Generate Destructible Terrain
    this.buildTerrain(this.opts.seed);

    // 3. Spawn Squads
    this.spawnTeams();

    // 4. Aiming graphics, active ring, wind particles & Hazard water
    this.windGfx = this.add.graphics().setDepth(3);
    this.windParticles = Array.from({ length: 28 }, () => ({
      x: Math.random() * this.worldW,
      y: 40 + Math.random() * (WATER_Y - 100),
      len: 18 + Math.random() * 28,
      speedMul: 0.7 + Math.random() * 0.8,
      alpha: 0.15 + Math.random() * 0.25,
    }));
    this.activeRingGfx = this.add.graphics().setDepth(14);
    this.ropeGfx = this.add.graphics().setDepth(19);
    this.parachuteGfx = this.add.graphics().setDepth(19);
    this.aimGfx = this.add.graphics().setDepth(20);
    this.waterGfx = this.add.graphics().setDepth(30);

    // 5. Input (Touch + Mouse + Keyboard)
    this.setupInputs();

    // 6. Focus camera on first active unit & drop initial supply crate
    this.spawnCrate();
    const active = this.getActiveUnit();
    if (active) {
      this.cameras.main.centerOn(active.x, active.y);
      this.aimAngleDeg = active.facing === 1 ? -40 : -140;
      this.sayLine(active, "turn");
    }

    this.emitHud();
  }

  private buildTerrain(seed: number) {
    if (this.textures.exists("terrainTex")) {
      this.textures.remove("terrainTex");
    }
    this.terrainTex = this.textures.createCanvas("terrainTex", this.worldW, WORLD_H)!;
    this.terrainCtx = this.terrainTex.getContext();
    const ctx = this.terrainCtx;

    // Heightmap generation using layered sine waves
    const p1 = this.seededRandom(seed + 11) * Math.PI * 2;
    const p2 = this.seededRandom(seed + 23) * Math.PI * 2;
    const p3 = this.seededRandom(seed + 37) * Math.PI * 2;

    const heights: number[] = new Array(this.worldW).fill(500);
    for (let x = 0; x < this.worldW; x++) {
      // Leave edges open to fall into hazard
      const edgeDrop =
        x < 90 ? (90 - x) * 3.5 : x > this.worldW - 90 ? (x - (this.worldW - 90)) * 3.5 : 0;
      const h =
        470 +
        Math.sin(x * 0.0045 + p1) * 110 +
        Math.sin(x * 0.012 + p2) * 55 +
        Math.cos(x * 0.025 + p3) * 24 +
        edgeDrop;
      heights[x] = Phaser.Math.Clamp(h, 230, WORLD_H + 40);
    }

    // Draw terrain body
    ctx.clearRect(0, 0, this.worldW, WORLD_H);
    ctx.beginPath();
    ctx.moveTo(0, WORLD_H);
    for (let x = 0; x < this.worldW; x++) {
      ctx.lineTo(x, heights[x]);
    }
    ctx.lineTo(this.worldW, WORLD_H);
    ctx.closePath();
    ctx.fillStyle = this.mapTheme.terrainBody;
    ctx.fill();

    // Draw top crust layer (14px thick)
    ctx.beginPath();
    for (let x = 0; x < this.worldW; x++) {
      if (x === 0) ctx.moveTo(x, heights[x]);
      else ctx.lineTo(x, heights[x]);
    }
    for (let x = this.worldW - 1; x >= 0; x--) {
      ctx.lineTo(x, heights[x] + 16);
    }
    ctx.closePath();
    ctx.fillStyle = this.mapTheme.terrainTop;
    ctx.fill();

    // Carve tactical caves/overhangs proportional to arena width
    ctx.globalCompositeOperation = "destination-out";
    const caveCount = Math.floor(this.worldW / 480);
    for (let i = 0; i < caveCount; i++) {
      const cx = 320 + i * 440 + this.seededRandom(seed + i * 5) * 120;
      const cy = heights[Math.min(this.worldW - 1, Math.floor(cx))] + 85;
      ctx.beginPath();
      ctx.arc(cx, cy, 42, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";

    // Sync alpha mask
    this.syncTerrainAlpha();
    this.terrainTex.refresh();

    this.terrainImage = this.add.image(0, 0, "terrainTex").setOrigin(0, 0).setDepth(5);
  }

  private syncTerrainAlpha() {
    const img = this.terrainCtx.getImageData(0, 0, this.worldW, WORLD_H).data;
    this.terrainAlpha = new Uint8Array(this.worldW * WORLD_H);
    for (let i = 0; i < this.terrainAlpha.length; i++) {
      this.terrainAlpha[i] = img[i * 4 + 3];
    }
  }

  private isSolid(x: number, y: number): boolean {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    if (ix < 0 || ix >= this.worldW || iy < 0 || iy >= WORLD_H) return false;
    return this.terrainAlpha[iy * this.worldW + ix] > 60;
  }

  private carveCrater(cx: number, cy: number, radius: number) {
    if (radius <= 0) return;
    const ctx = this.terrainCtx;
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Scorch rim
    ctx.save();
    ctx.globalCompositeOperation = "source-atop";
    ctx.strokeStyle = "rgba(0,0,0,0.45)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    this.terrainTex.refresh();

    // Fast local alpha update inside bounding box
    const x0 = Math.max(0, Math.floor(cx - radius - 2));
    const y0 = Math.max(0, Math.floor(cy - radius - 2));
    const x1 = Math.min(this.worldW - 1, Math.ceil(cx + radius + 2));
    const y1 = Math.min(WORLD_H - 1, Math.ceil(cy + radius + 2));
    const r2 = radius * radius;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const dy = y - cy;
        if (dx * dx + dy * dy <= r2) {
          this.terrainAlpha[y * this.worldW + x] = 0;
        }
      }
    }
  }

  private findSurfaceY(x: number): number {
    for (let y = 80; y < WATER_Y - 20; y++) {
      if (this.isSolid(x, y)) return y - 18;
    }
    return 300;
  }

  private spawnTeams() {
    const configs: PlayerSlotConfig[] =
      this.opts.playerConfigs && this.opts.playerConfigs.length >= 2
        ? this.opts.playerConfigs.slice(0, 8)
        : [
            {
              name: "TEAM A",
              squadId: this.opts.team0SquadId,
              customIds: this.opts.customTeam0Ids,
            },
            {
              name: "TEAM B",
              squadId: this.opts.team1SquadId,
              customIds: this.opts.customTeam1Ids,
            },
          ];

    const unitsPerPlayer =
      configs.length <= 3 ? 3 : configs.length === 4 ? 2 : 1;

    const toSpawn: { slot: number; idx: number; virus: VirusCharacter }[] = [];
    for (let uIdx = 0; uIdx < unitsPerPlayer; uIdx++) {
      configs.forEach((cfg, slot) => {
        const sq =
          SQUAD_PRESETS.find((s) => s.id === cfg.squadId) ||
          SQUAD_PRESETS[slot % SQUAD_PRESETS.length];
        const ids =
          cfg.customIds && cfg.customIds.length === 3
            ? cfg.customIds
            : sq.virusIds;
        const vid = ids[uIdx % ids.length];
        const virus = VIRUSES.find((v) => v.id === vid) || VIRUSES[0];
        toSpawn.push({ slot, idx: uIdx, virus });
      });
    }

    const total = toSpawn.length;
    const span = this.worldW - 320;
    toSpawn.forEach((entry, i) => {
      const jitter = (this.seededRandom(this.opts.seed + i * 31) - 0.5) * 45;
      const x = Phaser.Math.Clamp(
        160 + ((i + 0.5) / total) * span + jitter,
        120,
        this.worldW - 120
      );
      const y = this.findSurfaceY(x);
      const facing: 1 | -1 = x < this.worldW / 2 ? 1 : -1;
      this.createUnit(entry.slot, entry.idx, entry.virus, x, y, facing);
    });
  }

  private createUnit(
    team: number,
    index: number,
    virus: VirusCharacter,
    x: number,
    y: number,
    facing: 1 | -1
  ) {
    const container = this.add.container(x, y).setDepth(15);
    const bodyGfx = this.add.graphics();
    this.drawVirusSprite(bodyGfx, virus, team);

    const hpBar = this.add.graphics();
    const statusText = this.add
      .text(0, -47, "", {
        fontSize: "12px",
        fontFamily: "sans-serif",
      })
      .setOrigin(0.5);
    const panicText = this.add
      .text(14, -18, "", {
        fontSize: "14px",
        fontFamily: "sans-serif",
      })
      .setOrigin(0.5);
    const weaponHoldText = this.add
      .text(18, 2, "", {
        fontSize: "16px",
        fontFamily: "sans-serif",
      })
      .setOrigin(0.5);
    const slotHex = SLOT_COLORS[team % SLOT_COLORS.length];
    const label = this.add
      .text(0, -34, `${virus.shortName}`, {
        fontSize: "11px",
        fontFamily: "sans-serif",
        fontStyle: "bold",
        color: slotHex,
        stroke: "#090d16",
        strokeThickness: 3,
      })
      .setOrigin(0.5);

    container.add([bodyGfx, hpBar, label, statusText, panicText, weaponHoldText]);

    const unit: UnitState = {
      id: `t${team}_${index}`,
      team,
      index,
      virus,
      x,
      y,
      vx: 0,
      vy: 0,
      hp: virus.maxHp,
      facing,
      grounded: false,
      alive: true,
      statuses: { burn: 0, paralysis: 0, latency: 0 },
      container,
      hpBar,
      bodyGfx,
      statusText,
      panicText,
      weaponHoldText,
    };
    this.updateUnitHpBar(unit);
    this.units.push(unit);
  }

  private drawVirusSprite(
    gfx: Phaser.GameObjects.Graphics,
    virus: VirusCharacter,
    team: number
  ) {
    gfx.clear();
    const baseColor = Phaser.Display.Color.HexStringToColor(virus.color).color;
    const teamRing = Phaser.Display.Color.HexStringToColor(
      SLOT_COLORS[team % SLOT_COLORS.length]
    ).color;

    // Envelope outer lipid ring if enveloped
    if (virus.envelope === "enveloped") {
      gfx.lineStyle(3, teamRing, 0.85);
      gfx.strokeCircle(0, 0, 17);
      // Surface spikes
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        gfx.lineBetween(
          Math.cos(a) * 16,
          Math.sin(a) * 16,
          Math.cos(a) * 21,
          Math.sin(a) * 21
        );
        gfx.fillStyle(0xffffff, 0.9);
        gfx.fillCircle(Math.cos(a) * 21, Math.sin(a) * 21, 2);
      }
    } else if (virus.envelope === "naked") {
      // Hexagonal capsid border
      gfx.lineStyle(2.5, teamRing, 0.9);
      this.strokeHexagon(gfx, 0, 0, 16);
    } else {
      // Prion spiky beta-sheet aura
      gfx.lineStyle(2.5, 0xc084fc, 0.9);
      gfx.strokeRect(-14, -14, 28, 28);
    }

    // Core body
    gfx.fillStyle(baseColor, 1);
    if (virus.shape === "bullet") {
      gfx.fillRoundedRect(-12, -14, 24, 28, { tl: 12, tr: 12, bl: 4, br: 4 });
    } else if (virus.shape === "icosahedral") {
      this.fillHexagon(gfx, 0, 0, 14);
    } else {
      gfx.fillCircle(0, 0, 14);
    }

    // Cute Worms-style eyes
    gfx.fillStyle(0xffffff, 1);
    gfx.fillCircle(-4, -2, 3.5);
    gfx.fillCircle(4, -2, 3.5);
    gfx.fillStyle(0x090d16, 1);
    gfx.fillCircle(-3, -2, 1.8);
    gfx.fillCircle(5, -2, 1.8);
  }

  private fillHexagon(
    gfx: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    r: number
  ) {
    const pts: Phaser.Math.Vector2[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      pts.push(new Phaser.Math.Vector2(cx + r * Math.cos(a), cy + r * Math.sin(a)));
    }
    gfx.fillPoints(pts, true);
  }

  private strokeHexagon(
    gfx: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    r: number
  ) {
    const pts: Phaser.Math.Vector2[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      pts.push(new Phaser.Math.Vector2(cx + r * Math.cos(a), cy + r * Math.sin(a)));
    }
    gfx.strokePoints(pts, true);
  }

  private updateUnitHpBar(unit: UnitState) {
    const g = unit.hpBar;
    g.clear();
    const w = 34;
    const h = 5;
    const pct = Math.max(0, unit.hp / unit.virus.maxHp);
    g.fillStyle(0x090d16, 0.85);
    g.fillRect(-w / 2 - 1, -26, w + 2, h + 2);
    const barColor = pct > 0.5 ? 0x10b981 : pct > 0.25 ? 0xf59e0b : 0xf43f5e;
    g.fillStyle(barColor, 1);
    g.fillRect(-w / 2, -25, w * pct, h);
  }

  private setupInputs() {
    this.cursors = this.input.keyboard?.createCursorKeys();
    this.keySpace = this.input.keyboard?.addKey(
      Phaser.Input.Keyboard.KeyCodes.SPACE
    );

    this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);

      // Teleport weapon: tap anywhere on map
      if (
        this.phase === "aim" &&
        this.isLocalControlAllowed() &&
        this.selectedWeaponId === "phage_teleport"
      ) {
        this.executeTeleport(worldPt.x, worldPt.y);
        return;
      }

      // Budding Ninja Rope: tap upward to grapple terrain
      if (
        this.phase === "aim" &&
        this.isLocalControlAllowed() &&
        this.selectedWeaponId === "budding_rope"
      ) {
        this.shootBuddingRope(worldPt.x, worldPt.y);
        return;
      }

      // Tap mid-air during cluster projectile to split manually
      if (this.phase === "firing" && this.isLocalControlAllowed()) {
        for (const p of this.projectiles) {
          if (p.weapon.category === "cluster" && !p.splitDone) {
            this.splitClusterProjectile(p);
            return;
          }
        }
      }

      const active = this.getActiveUnit();
      if (
        this.phase === "aim" &&
        this.isLocalControlAllowed() &&
        active &&
        Phaser.Math.Distance.Between(worldPt.x, worldPt.y, active.x, active.y) <
          130
      ) {
        // Drag-to-aim (Angry Birds / Slingshot or direct aim)
        this.isDraggingAim = true;
        this.dragStart.set(worldPt.x, worldPt.y);
      } else {
        // Pan camera across battlefield
        this.isPanning = true;
        this.panStart.set(pointer.x, pointer.y);
        this.camFollowTarget = null;
      }
    });

    this.input.on("pointermove", (pointer: Phaser.Input.Pointer) => {
      if (!pointer.isDown) return;
      if (this.isDraggingAim) {
        const active = this.getActiveUnit();
        if (!active) return;
        const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
        const dx = active.x - worldPt.x;
        const dy = active.y - worldPt.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 12) {
          this.aimAngleDeg = Phaser.Math.RadToDeg(Math.atan2(dy, dx));
          this.aimPower = Phaser.Math.Clamp(dist / 130, 0.15, 1.0);
          active.facing = dx >= 0 ? 1 : -1;
          active.bodyGfx.scaleX = active.facing;
        }
      } else if (this.isPanning) {
        const dx = pointer.x - this.panStart.x;
        const dy = pointer.y - this.panStart.y;
        this.cameras.main.scrollX -= dx;
        this.cameras.main.scrollY -= dy;
        this.panStart.set(pointer.x, pointer.y);
      }
    });

    this.input.on("pointerup", () => {
      if (this.isDraggingAim && this.phase === "aim") {
        // Release to fire if pulled enough, or keep aiming if tiny tap
        this.isDraggingAim = false;
      }
      this.isPanning = false;
    });
  }

  public isLocalControlAllowed(): boolean {
    if (this.phase !== "aim") return false;
    if (this.opts.mode === "hotseat") return true;
    if (this.opts.mode === "solo") return this.turnTeam === 0;
    return this.turnTeam === this.opts.localTeam;
  }

  public getActiveUnit(): UnitState | null {
    const teamUnits = this.units.filter(
      (u) => u.team === this.turnTeam && u.alive
    );
    if (teamUnits.length === 0) return null;
    const idx = this.teamUnitCursor[this.turnTeam] % teamUnits.length;
    return teamUnits[idx];
  }

  public switchUnit() {
    if (!this.isLocalControlAllowed() || this.ropeAnchor) return;
    const teamUnits = this.units.filter(
      (u) => u.team === this.turnTeam && u.alive
    );
    if (teamUnits.length <= 1) return;
    this.teamUnitCursor[this.turnTeam] =
      (this.teamUnitCursor[this.turnTeam] + 1) % teamUnits.length;
    const next = this.getActiveUnit();
    if (next) {
      this.camFollowTarget = next;
      this.aimAngleDeg = next.facing === 1 ? -40 : -140;
      sfx.playVoiceChatter(1.1);
      this.spawnFloatingText(next.x, next.y - 42, `สลับเป็น ${next.virus.shortName}!`, "#22d3ee");
      this.emitHud();
    }
  }

  public toggleOverviewZoom(): boolean {
    this.isOverviewZoom = !this.isOverviewZoom;
    const cam = this.cameras.main;
    if (this.isOverviewZoom) {
      const fitZoom = Math.max(
        0.45,
        Math.min(cam.width / this.worldW, cam.height / WORLD_H) * 0.96
      );
      cam.zoomTo(fitZoom, 260);
      cam.pan(this.worldW / 2, WORLD_H / 2, 260);
      this.camFollowTarget = null;
    } else {
      cam.zoomTo(1, 260);
      const active = this.getActiveUnit();
      if (active) this.camFollowTarget = active;
    }
    return this.isOverviewZoom;
  }

  public selectWeapon(weaponId: string) {
    if (!this.isLocalControlAllowed()) return;
    const ammo = this.ammoByTeam[this.turnTeam][weaponId] ?? 0;
    if (ammo === 0) return;

    const active = this.getActiveUnit();
    // Instant-activate Parachute when selected!
    if (weaponId === "envelope_parachute" && active) {
      this.ammoByTeam[this.turnTeam][weaponId] = ammo - 1;
      this.parachuteActive = true;
      this.selectedWeaponId = "spike_missile";
      if (active.grounded) {
        active.vy = -240;
        active.grounded = false;
      }
      sfx.playHeal();
      this.spawnFloatingText(active.x, active.y - 44, "🪂 กางร่มชูชีพแล้ว! บังคับซ้าย/ขวาได้", "#34d399");
      this.emitHud();
      return;
    }

    this.selectedWeaponId = weaponId;
    sfx.playEquip();

    if (active) {
      // Weapon equip pop-in animation
      const wDef = WEAPONS.find((w) => w.id === weaponId);
      if (wDef) {
        active.weaponHoldText.setText(wDef.icon);
        active.weaponHoldText.setScale(1.8).setRotation(-0.45);
        this.tweens.add({
          targets: active.weaponHoldText,
          scale: 1,
          rotation: 0,
          duration: 240,
          ease: "Back.easeOut",
        });
      }

      if (weaponId === "phage_teleport") {
        this.spawnFloatingText(active.x, active.y - 44, "🧬 แตะจุดบนแผนที่ หรือกด ยิง! เพื่อวาร์ป", "#c084fc");
      } else if (weaponId === "budding_rope") {
        this.spawnFloatingText(active.x, active.y - 44, "🪝 แตะพื้นผิว หรือกด ยิง! เพื่อยิงเชือก", "#38bdf8");
      }

      // Paced equip speech (always on Super Weapon, or spaced >= 6s apart)
      const now = this.time.now;
      if (
        wDef?.isSuper ||
        (now - this.lastEquipSpeechTime > 6000 && Math.random() < 0.7)
      ) {
        this.lastEquipSpeechTime = now;
        this.sayLine(active, "equip", weaponId);
      }
    }
    this.emitHud();
  }

  public adjustAim(deltaAngle: number, deltaPower: number) {
    if (!this.isLocalControlAllowed()) return;
    this.aimAngleDeg = Phaser.Math.Wrap(this.aimAngleDeg + deltaAngle, -180, 180);
    this.aimPower = Phaser.Math.Clamp(this.aimPower + deltaPower, 0.15, 1.0);
    const active = this.getActiveUnit();
    if (active) {
      active.facing = Math.abs(this.aimAngleDeg) <= 90 ? 1 : -1;
      active.bodyGfx.scaleX = active.facing;
    }
  }

  public triggerJump() {
    if (!this.isLocalControlAllowed()) return;
    const active = this.getActiveUnit();
    if (!active) return;

    // Release budding rope if attached
    if (this.ropeAnchor) {
      this.ropeAnchor = null;
      this.ropeGfx.clear();
      active.vy = -260;
      active.vx += active.facing * 90;
      sfx.playJump();
      this.emitHud();
      return;
    }

    if (active.statuses.paralysis > 0) {
      this.spawnFloatingText(active.x, active.y - 42, "⚡ Paralysis! กระโดดไม่ได้", "#fbbf24");
      return;
    }

    if (!active.grounded) return;
    active.vy = -active.virus.jumpPower;
    active.vx = active.facing * 120;
    active.grounded = false;
    sfx.playJump();
  }

  private shootBuddingRope(targetX: number, targetY: number) {
    const active = this.getActiveUnit();
    if (!active) return;
    if (this.ropeAnchor) {
      this.ropeAnchor = null;
      this.ropeGfx.clear();
      this.emitHud();
      return;
    }
    const ammo = this.ammoByTeam[this.turnTeam]["budding_rope"] ?? 0;
    if (ammo <= 0) return;

    const angle = Math.atan2(targetY - active.y, targetX - active.x);
    const step = 8;
    for (let d = 20; d <= 680; d += step) {
      const rx = active.x + Math.cos(angle) * d;
      const ry = active.y + Math.sin(angle) * d;
      if (rx < 10 || rx >= this.worldW - 10 || ry < 10 || ry >= this.waterY) break;
      if (this.isSolid(rx, ry)) {
        this.ammoByTeam[this.turnTeam]["budding_rope"] = ammo - 1;
        this.ropeAnchor = { x: rx, y: ry, length: Math.max(48, d * 0.85) };
        active.grounded = false;
        active.vy = -140;
        sfx.playShoot();
        this.spawnFloatingText(active.x, active.y - 42, "🪝 เกาะแล้ว! ซ้าย/ขวาโหน • กระโดดเพื่อปล่อย", "#38bdf8");
        this.emitHud();
        return;
      }
    }
    this.spawnFloatingText(active.x, active.y - 42, "ยิงไม่ถึงพื้นผิว! เล็งไปที่ดิน/เพดาน", "#94a3b8");
  }

  public fireWeapon() {
    if (!this.isLocalControlAllowed()) return;
    const active = this.getActiveUnit();
    if (!active) return;

    const weapon = WEAPONS.find((w) => w.id === this.selectedWeaponId);
    if (!weapon) return;

    const ammo = this.ammoByTeam[this.turnTeam][weapon.id] ?? 0;
    if (ammo === 0) return;

    // Teleport via Fire button: warps along aim angle & power
    if (weapon.id === "phage_teleport") {
      const rad = Phaser.Math.DegToRad(this.aimAngleDeg);
      const dist = 140 + this.aimPower * 320;
      this.executeTeleport(
        active.x + Math.cos(rad) * dist,
        active.y + Math.sin(rad) * dist
      );
      return;
    }

    // Budding Rope via Fire button: shoots rope along aim angle
    if (weapon.id === "budding_rope") {
      const rad = Phaser.Math.DegToRad(this.aimAngleDeg);
      this.shootBuddingRope(
        active.x + Math.cos(rad) * 300,
        active.y + Math.sin(rad) * 300
      );
      return;
    }

    // Envelope Parachute: activates slow-fall glide without ending turn
    if (weapon.id === "envelope_parachute") {
      this.ammoByTeam[this.turnTeam][weapon.id] = ammo - 1;
      this.parachuteActive = true;
      this.selectedWeaponId = "spike_missile";
      if (active.grounded) {
        active.vy = -240;
        active.grounded = false;
      }
      sfx.playHeal();
      this.spawnFloatingText(active.x, active.y - 44, "🪂 กางร่มชูชีพแล้ว!", "#34d399");
      this.emitHud();
      return;
    }

    if (this.opts.mode === "online" && this.opts.onLocalShot) {
      this.opts.onLocalShot({
        turnNumber: this.turnNumber,
        actorTeam: this.turnTeam,
        unitIndex: active.index,
        weaponId: weapon.id,
        angleDeg: this.aimAngleDeg,
        power: this.aimPower,
        startX: active.x,
        startY: active.y,
        wind: this.wind,
        timestamp: Date.now(),
      });
    }

    this.executeWeaponShot(active, weapon, this.aimAngleDeg, this.aimPower);
  }

  public applyRemoteAction(action: RoomAction) {
    if (action.turnNumber !== this.turnNumber) return;
    if (action.skipped) {
      this.spawnFloatingText(this.worldW / 2, 160, "⏭️ หมดเวลา / ข้ามเทิร์น", "#fbbf24");
      this.advanceTurn();
      return;
    }
    const unit = this.units.find(
      (u) => u.team === action.actorTeam && u.index === action.unitIndex
    );
    const weapon = WEAPONS.find((w) => w.id === action.weaponId);
    if (!unit || !weapon) return;
    unit.x = action.startX;
    unit.y = action.startY;
    this.wind = action.wind;
    this.executeWeaponShot(unit, weapon, action.angleDeg, action.power);
  }

  public applyRemoteMove(move: LiveMoveState) {
    if (this.phase !== "aim") return;
    if (move.turnNumber !== this.turnNumber) return;
    if (move.actorTeam === this.opts.localTeam) return;

    const teamUnits = this.units.filter(
      (u) => u.team === move.actorTeam && u.alive
    );
    const unitIdxInAlive = teamUnits.findIndex(
      (u) => u.index === move.unitIndex
    );
    if (unitIdxInAlive !== -1) {
      this.teamUnitCursor[move.actorTeam] = unitIdxInAlive;
    }

    const unit = this.units.find(
      (u) => u.team === move.actorTeam && u.index === move.unitIndex && u.alive
    );
    if (!unit) return;

    const movedDist = Math.hypot(move.x - unit.x, move.y - unit.y);
    if (movedDist > 2) {
      this.remoteWalkUntil = this.time.now + 220;
    }
    this.tweens.add({
      targets: unit,
      x: move.x,
      y: move.y,
      duration: 110,
      ease: "Linear",
    });
    unit.facing = move.facing;
    unit.bodyGfx.scaleX = move.facing;
    this.aimAngleDeg = move.aimAngleDeg;
    this.selectedWeaponId = move.weaponId;
    this.camFollowTarget = unit;
  }

  private executeTeleport(tx: number, ty: number) {
    const active = this.getActiveUnit();
    if (!active) return;
    const ammo = this.ammoByTeam[this.turnTeam]["phage_teleport"] ?? 0;
    if (ammo <= 0) return;
    this.ammoByTeam[this.turnTeam]["phage_teleport"] = ammo - 1;

    const safeX = Phaser.Math.Clamp(tx, 30, this.worldW - 30);
    let safeY = Phaser.Math.Clamp(ty, 30, this.waterY - 26);
    while (this.isSolid(safeX, safeY) && safeY > 30) {
      safeY -= 4;
    }

    // Visual warp burst
    const burst = this.add.circle(active.x, active.y, 18, 0xc084fc, 0.8).setDepth(28);
    this.tweens.add({ targets: burst, scale: 2.2, alpha: 0, duration: 260, onComplete: () => burst.destroy() });

    active.x = safeX;
    active.y = safeY;
    active.vx = 0;
    active.vy = 0;
    active.grounded = false;
    this.camFollowTarget = active;
    sfx.playJump();
    this.spawnFloatingText(active.x, active.y - 40, "🧬 วาร์ปสำเร็จ!", "#c084fc");
    this.selectedWeaponId = "spike_missile";
    this.emitHud();
  }

  private executeWeaponShot(
    active: UnitState,
    weapon: WeaponDef,
    angleDeg: number,
    power: number
  ) {
    const curAmmo = this.ammoByTeam[this.turnTeam][weapon.id];
    if (curAmmo > 0) {
      this.ammoByTeam[this.turnTeam][weapon.id] = curAmmo - 1;
    }

    // Utility: Heal
    if (weapon.id === "antibody_heal") {
      active.hp = Math.min(active.virus.maxHp, active.hp + 35);
      this.updateUnitHpBar(active);
      this.spawnFloatingText(active.x, active.y - 36, "+35 HP IgG!", "#10b981");
      sfx.playHeal();
      this.selectedWeaponId = "spike_missile";
      this.phase = "settling";
      this.settleClock = 0.9;
      this.emitHud();
      return;
    }

    this.phase = "firing";
    this.aimGfx.clear();
    if (this.isOverviewZoom) {
      this.isOverviewZoom = false;
      this.cameras.main.zoomTo(1, 200);
    }
    sfx.playShoot();
    this.sayLine(active, "fire", weapon.id);

    // Recoil kick animation on firing
    this.tweens.add({
      targets: active.bodyGfx,
      x: -active.facing * 5,
      scaleX: active.facing * 0.85,
      duration: 90,
      yoyo: true,
    });

    const rad = Phaser.Math.DegToRad(angleDeg);
    const speed = 220 + power * 680;

    if (weapon.category === "airstrike") {
      const targetX = active.x + Math.cos(rad) * (160 + power * 420);
      for (let i = 0; i < weapon.projectiles; i++) {
        const dropX = Phaser.Math.Clamp(
          targetX + (i - 1.5) * 44,
          40,
          this.worldW - 40
        );
        const gfx = this.add
          .circle(dropX, 20 - i * 35, 7, Phaser.Display.Color.HexStringToColor(weapon.color).color)
          .setDepth(22);
        this.projectiles.push({
          x: dropX,
          y: 20 - i * 35,
          vx: this.wind * 0.2,
          vy: 140,
          weapon,
          ownerTeam: this.turnTeam,
          age: 0,
          gfx,
        });
      }
      this.camFollowTarget = this.projectiles[0];
    } else if (weapon.category === "beam") {
      this.fireLaserBeam(active, weapon, rad);
    } else {
      const sx = active.x + Math.cos(rad) * 22;
      const sy = active.y + Math.sin(rad) * 22;
      const gfx = this.add
        .circle(sx, sy, 7, Phaser.Display.Color.HexStringToColor(weapon.color).color)
        .setDepth(22);
      const proj: ProjectileObj = {
        x: sx,
        y: sy,
        vx: Math.cos(rad) * speed,
        vy: Math.sin(rad) * speed,
        weapon,
        ownerTeam: this.turnTeam,
        age: 0,
        gfx,
      };
      this.projectiles.push(proj);
      this.camFollowTarget = proj;
    }

    if (this.ammoByTeam[this.turnTeam][weapon.id] === 0) {
      this.selectedWeaponId = "spike_missile";
    }
    this.emitHud();
  }

  private fireLaserBeam(active: UnitState, weapon: WeaponDef, rad: number) {
    const beamGfx = this.add.graphics().setDepth(25);
    beamGfx.lineStyle(
      6,
      Phaser.Display.Color.HexStringToColor(weapon.color).color,
      0.95
    );
    let lx = active.x;
    let ly = active.y;
    const step = 10;
    const dx = Math.cos(rad) * step;
    const dy = Math.sin(rad) * step;

    beamGfx.beginPath();
    beamGfx.moveTo(lx, ly);
    let hitX = lx;
    let hitY = ly;

    for (let i = 0; i < 85; i++) {
      lx += dx;
      ly += dy;
      if (lx < 0 || lx >= this.worldW || ly < 0 || ly >= WATER_Y) break;
      hitX = lx;
      hitY = ly;
      // Check unit hit
      const hitUnit = this.units.find(
        (u) =>
          u.alive &&
          u !== active &&
          Phaser.Math.Distance.Between(u.x, u.y, lx, ly) < 20
      );
      if (hitUnit) break;
      if (this.isSolid(lx, ly) && i > 4) {
        this.carveCrater(lx, ly, 14);
        break;
      }
    }
    beamGfx.lineTo(hitX, hitY);
    beamGfx.strokePath();

    this.time.delayedCall(220, () => beamGfx.destroy());
    this.detonateAt(hitX, hitY, weapon, active.team);
    this.phase = "settling";
    this.settleClock = 1.0;
  }

  private splitClusterProjectile(p: ProjectileObj) {
    p.splitDone = true;
    p.gfx.destroy();
    const idx = this.projectiles.indexOf(p);
    if (idx !== -1) this.projectiles.splice(idx, 1);

    sfx.playShoot();
    for (let i = 0; i < p.weapon.projectiles; i++) {
      const spread = (i - 2) * 55;
      const gfx = this.add
        .circle(
          p.x,
          p.y,
          5,
          Phaser.Display.Color.HexStringToColor(p.weapon.color).color
        )
        .setDepth(22);
      this.projectiles.push({
        x: p.x,
        y: p.y,
        vx: p.vx * 0.75 + spread,
        vy: p.vy * 0.6 - 70,
        weapon: p.weapon,
        ownerTeam: p.ownerTeam,
        isSubmunition: true,
        splitDone: true,
        age: 0,
        gfx,
      });
    }
  }

  private detonateAt(
    cx: number,
    cy: number,
    weapon: WeaponDef,
    _ownerTeam: number
  ) {
    sfx.playExplosion(weapon.blastRadius >= 55);
    this.carveCrater(cx, cy, weapon.blastRadius);

    // Explosion flash core + shockwave ring + flying debris sparks
    const wColor = Phaser.Display.Color.HexStringToColor(weapon.color).color;
    const flash = this.add.circle(cx, cy, 12, 0xffffff, 0.95).setDepth(27);
    this.tweens.add({
      targets: flash,
      scale: weapon.blastRadius / 16,
      alpha: 0,
      duration: 180,
      onComplete: () => flash.destroy(),
    });

    const ring = this.add.circle(cx, cy, 10, wColor, 0.75).setDepth(26);
    this.tweens.add({
      targets: ring,
      scale: weapon.blastRadius / 9,
      alpha: 0,
      duration: 340,
      onComplete: () => ring.destroy(),
    });

    const sparkCount = weapon.blastRadius >= 55 ? 16 : 10;
    for (let i = 0; i < sparkCount; i++) {
      const a = (Math.PI * 2 * i) / sparkCount + (Math.random() - 0.5) * 0.4;
      const dist = weapon.blastRadius * (0.7 + Math.random() * 0.9);
      const sparkCol = i % 2 === 0 ? 0xfbbf24 : wColor;
      const spark = this.add.circle(cx, cy, 3 + Math.random() * 2.5, sparkCol, 0.95).setDepth(28);
      this.tweens.add({
        targets: spark,
        x: cx + Math.cos(a) * dist,
        y: cy + Math.sin(a) * dist + 18,
        scale: 0.2,
        alpha: 0,
        duration: 320 + Math.random() * 220,
        ease: "Cubic.easeOut",
        onComplete: () => spark.destroy(),
      });
    }
    this.cameras.main.shake(180, weapon.blastRadius >= 55 ? 0.014 : 0.009);

    // Damage & knockback units
    for (const u of this.units) {
      if (!u.alive) continue;
      const dist = Phaser.Math.Distance.Between(cx, cy, u.x, u.y);
      const maxR = weapon.blastRadius + 24;
      if (dist <= maxR) {
        const falloff = 1 - dist / maxR;
        const mult = weapon.multipliers[u.virus.envelope] ?? 1.0;
        const dmg = Math.round(weapon.baseDamage * Math.max(0.35, falloff) * mult);

        // Knockback
        const angle = Math.atan2(u.y - cy, u.x - cx);
        const kb = weapon.knockback * Math.max(0.4, falloff);
        u.vx += Math.cos(angle) * kb;
        u.vy += Math.sin(angle) * kb - 110;
        u.grounded = false;

        if (weapon.category === "dud") {
          this.spawnFloatingText(
            u.x,
            u.y - 38,
            "0 DMG (ยาปฏิชีวนะฆ่าไวรัสไม่ได้!)",
            "#94a3b8"
          );
          this.sayLine(u, "dud");
        } else if (dmg === 0) {
          this.spawnFloatingText(u.x, u.y - 38, "IMMUNE (0x)!", "#c084fc");
          this.sayLine(u, "resist");
        } else {
          u.hp = Math.max(0, u.hp - dmg);
          this.updateUnitHpBar(u);
          const tag =
            mult >= 1.7
              ? `-${dmg} (แพ้ทาง!)`
              : mult <= 0.3
              ? `-${dmg} (ทนทาน!)`
              : `-${dmg}`;
          const col = mult >= 1.7 ? "#fbbf24" : mult <= 0.3 ? "#94a3b8" : "#f43f5e";
          this.spawnFloatingText(u.x, u.y - 38, tag, col);
          if (u.hp <= 0) {
            this.sayLine(u, "death");
            this.killUnit(u, "LYSED!");
          } else {
            // Apply Virology Status Effects based on weapon
            if (
              weapon.id === "incinerator_super" ||
              weapon.id === "crispr_nuke" ||
              weapon.id === "cytokine_storm"
            ) {
              u.statuses.burn = 2;
              this.refreshStatusBadge(u);
              this.spawnFloatingText(u.x, u.y - 54, "🔥 ติดสถานะ High Fever!", "#fb923c");
            } else if (
              weapon.id === "interferon_pulse" ||
              weapon.id === "mad_itch_beam"
            ) {
              u.statuses.paralysis = 1;
              this.refreshStatusBadge(u);
              this.spawnFloatingText(u.x, u.y - 54, "⚡ ติดสถานะ Paralysis!", "#c084fc");
            }

            if (mult >= 1.7) {
              this.sayLine(u, "weak");
            } else if (mult <= 0.3) {
              this.sayLine(u, "resist");
            } else {
              this.sayLine(u, "hit");
            }
          }
        }
      }
    }
  }

  private killUnit(unit: UnitState, reason: string) {
    if (!unit.alive) return;
    unit.alive = false;
    unit.container.setVisible(false);
    this.spawnFloatingText(unit.x, unit.y - 20, `${unit.virus.shortName} ${reason}`, "#f43f5e");

    this.turnKills += 1;
    if (this.turnKills >= 3) {
      sfx.playKillStreak("triple_kill");
      this.opts.onKillAnnouncement?.("🔥 TRIPLE KILL!");
    } else if (this.turnKills === 2) {
      sfx.playKillStreak("double_kill");
      this.opts.onKillAnnouncement?.("💀 DOUBLE KILL!");
    } else if (!this.firstBloodDone) {
      this.firstBloodDone = true;
      sfx.playKillStreak("first_blood");
      this.opts.onKillAnnouncement?.("🩸 FIRST BLOOD!");
    }

    this.checkWinner();
  }

  private checkWinner() {
    const aliveSlots: number[] = [];
    for (let s = 0; s < this.playerCount; s++) {
      if (this.units.some((u) => u.team === s && u.alive)) {
        aliveSlots.push(s);
      }
    }
    if (aliveSlots.length <= 1) {
      this.winner = aliveSlots[0] ?? 0;
      this.phase = "gameover";
      this.emitHud();
      if (this.opts.onGameOver) this.opts.onGameOver(this.winner);
    }
  }

  private spawnFloatingText(x: number, y: number, msg: string, color: string) {
    const txt = this.add
      .text(x, y, msg, {
        fontSize: "13px",
        fontFamily: "sans-serif",
        fontStyle: "bold",
        color,
        stroke: "#090d16",
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(40);
    this.tweens.add({
      targets: txt,
      y: y - 42,
      alpha: 0,
      duration: 1350,
      onComplete: () => txt.destroy(),
    });
  }

  private sayLine(
    unit: UnitState,
    event: "turn" | "equip" | "fire" | "hit" | "weak" | "resist" | "dud" | "death",
    weaponId?: string
  ) {
    const lines: Record<string, string[]> = {
      turn: [
        `${unit.virus.shortName} พร้อมบุก!`,
        "เล็งให้แม่น!",
        "ถึงตาเราแพร่เชื้อแล้ว!",
      ],
      equip:
        weaponId === "lipid_solvent"
          ? ["เตรียมละลายเปลือกไขมัน!", "แอลกอฮอล์พร้อม!"]
          : weaponId === "hypochlorite_strike"
          ? ["ถึงเวลาคลอรีนลงทัณฑ์!", "ปูพรมฆ่าเชื้อ!"]
          : weaponId === "viral_grenade"
          ? ["ระเบิดเด้งพร้อม!", "กะจังหวะ 2.5 วิ!"]
          : weaponId === "antibiotic_dud"
          ? ["ยาปฏิชีวนะ... เอาไว้เขี่ยเล่น!"]
          : weaponId === "cytokine_storm" ||
            weaponId === "crispr_nuke" ||
            weaponId === "mad_itch_beam" ||
            weaponId === "incinerator_super"
          ? ["อาวุธลับพร้อมถล่ม!", "เจอของจริงแน่!"]
          : ["เปลี่ยนอาวุธ!", "ลองนี่หน่อยเป็นไง!"],
      fire:
        weaponId === "lipid_solvent"
          ? ["รับแอลกอฮอล์ไปซะ!", "ละลายเปลือกไขมัน!"]
          : weaponId === "antibiotic_dud"
          ? ["เอายาปฏิชีวนะไปกิน!", "ล้อเล่นน่า 0 DMG!"]
          : ["ยิงเลย!", "รับ Spike ไป!", "จัดเต็ม!"],
      hit: ["โอ๊ย!", "Capsid สะเทือน!", "แสบนะ!"],
      weak: ["อ๊าก! Envelope ละลาย!", "แพ้ทางเต็มๆ!"],
      resist: ["ฮ่าๆ แคปซิดทนทาน!", "แค่นี้ไม่ระคายผิว!"],
      dud: ["ยาปฏิชีวนะฆ่าไวรัสไม่ได้หรอก!", "0 ดาเมจจ้า!"],
      death: ["Lysis... ลาก่อน!", "หมดสภาพ..."],
    };
    const pool = lines[event] || lines.turn;
    const text = pool[Math.floor(Math.random() * pool.length)];

    const pitch =
      unit.virus.envelope === "prion"
        ? 0.72
        : unit.virus.envelope === "naked"
        ? 0.9
        : 1.15;
    sfx.playVoiceChatter(pitch);

    const bubble = this.add.container(unit.x, unit.y - 52).setDepth(45);
    const label = this.add
      .text(0, 0, text, {
        fontSize: "11px",
        fontFamily: "sans-serif",
        fontStyle: "bold",
        color: "#0f172a",
      })
      .setOrigin(0.5);

    const padX = 10;
    const padY = 6;
    const bw = label.width + padX * 2;
    const bh = label.height + padY * 2;
    const bg = this.add.graphics();
    bg.fillStyle(0xf8fafc, 0.96);
    bg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 8);
    bg.lineStyle(2, 0x22d3ee, 1);
    bg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 8);
    // Tail triangle
    bg.fillTriangle(-5, bh / 2 - 1, 5, bh / 2 - 1, 0, bh / 2 + 7);

    bubble.add([bg, label]);
    bubble.setScale(0.6);
    this.tweens.add({
      targets: bubble,
      scale: 1,
      duration: 140,
      ease: "Back.easeOut",
    });
    this.tweens.add({
      targets: bubble,
      y: unit.y - 68,
      alpha: 0,
      delay: 1400,
      duration: 400,
      onComplete: () => bubble.destroy(),
    });
  }

  private spawnCrate() {
    const x = 220 + Math.random() * (this.worldW - 440);
    const box = this.add.container(x, 24).setDepth(18);
    const g = this.add.graphics();
    g.fillStyle(0x10b981, 1);
    g.fillRoundedRect(-12, -12, 24, 24, 4);
    g.lineStyle(2, 0xfef08a, 1);
    g.strokeRoundedRect(-12, -12, 24, 24, 4);
    const t = this.add
      .text(0, 0, "?", { fontSize: "15px", fontStyle: "bold", color: "#fff" })
      .setOrigin(0.5);
    box.add([g, t]);
    this.crates.push({ x, y: 24, vy: 0, active: true, gfx: box });
  }

  public grantQuizReward(correct: boolean) {
    if (correct) {
      const crateWeapons = ["cytokine_storm", "crispr_nuke", "mad_itch_beam"];
      const pickedId =
        crateWeapons[Math.floor(Math.random() * crateWeapons.length)];
      this.ammoByTeam[this.turnTeam][pickedId] =
        (this.ammoByTeam[this.turnTeam][pickedId] ?? 0) + 1;
      // Auto-equip the newly unlocked weapon!
      this.selectedWeaponId = pickedId;
      const wDef = WEAPONS.find((w) => w.id === pickedId);
      const active = this.getActiveUnit();
      if (active && wDef) {
        this.spawnFloatingText(
          active.x,
          active.y - 46,
          `${wDef.icon} ได้รับ ${wDef.nameThai}!`,
          "#fbbf24"
        );
        this.sayLine(active, "turn");
      }
      if (wDef && this.opts.onWeaponUnlocked) {
        this.opts.onWeaponUnlocked(wDef);
      }
      sfx.playHeal();
    }
    this.phase = "aim";
    this.emitHud();
  }

  private refreshStatusBadge(u: UnitState) {
    const badges: string[] = [];
    if (u.statuses.burn > 0) badges.push("🔥");
    if (u.statuses.paralysis > 0) badges.push("⚡");
    if (u.statuses.latency > 0) badges.push("👻");
    u.statusText.setText(badges.join(" "));
    u.container.setAlpha(u.statuses.latency > 0 ? 0.32 : 1.0);
  }

  private triggerHostEvent() {
    this.activeEventBanner = null;

    // Sudden Death from turn 10+
    if (this.turnNumber >= 10) {
      this.waterY = Math.max(460, this.waterY - 22);
      this.activeEventBanner = `⚠️ SUDDEN DEATH! ระดับ ${this.mapTheme.hazardName} สูงขึ้น!`;
      for (const u of this.units) {
        if (u.alive && u.y >= this.waterY) {
          this.killUnit(u, "DISSOLVED!");
        }
      }
      return;
    }

    // Host Environment Events every 3 turns
    if (this.turnNumber % 3 === 0) {
      if (this.turnNumber % 6 === 3) {
        this.activeEventBanner = "🌡️ HOST FEVER 41°C! Enveloped Virus เสีย -8 HP";
        for (const u of this.units) {
          if (u.alive && u.virus.envelope === "enveloped") {
            u.hp = Math.max(0, u.hp - 8);
            this.updateUnitHpBar(u);
            this.spawnFloatingText(u.x, u.y - 36, "🌡️ Fever -8", "#fb7185");
            if (u.hp <= 0) this.killUnit(u, "INACTIVATED!");
          }
        }
      } else {
        this.activeEventBanner = "🦟 ฝูงริ้นน้ำเค็ม (Culicoides) บุก! ไวรัสถูกกัดติด Paralysis";
        const swarmY = 260 + Math.random() * 180;
        for (let i = 0; i < 6; i++) {
          const bug = this.add.circle(20 - i * 35, swarmY + (Math.random() - 0.5) * 50, 4, 0xfacc15, 0.9).setDepth(35);
          this.tweens.add({
            targets: bug,
            x: this.worldW + 40,
            duration: 2400,
            onComplete: () => bug.destroy(),
          });
        }
        const victim = this.units.find((u) => u.alive && Math.abs(u.y - swarmY) < 160);
        if (victim) {
          victim.statuses.paralysis = 1;
          this.refreshStatusBadge(victim);
          this.spawnFloatingText(victim.x, victim.y - 44, "🦟 โดนกัด! Paralysis", "#facc15");
        }
      }
    }
  }

  private advanceTurn() {
    if (this.phase === "gameover") return;

    // Previous Herpes unit gains Latency Stealth at end of its turn!
    const prevUnit = this.getActiveUnit();
    if (prevUnit && prevUnit.alive && prevUnit.virus.family === "Herpesviridae") {
      prevUnit.statuses.latency = 1;
      this.refreshStatusBadge(prevUnit);
      this.spawnFloatingText(prevUnit.x, prevUnit.y - 44, "👻 Latency พรางตัว!", "#a78bfa");
    }

    this.ropeAnchor = null;
    this.ropeGfx.clear();
    this.parachuteActive = false;
    this.parachuteGfx.clear();
    this.turnKills = 0;
    this.lastTickSecond = -1;

    this.turnTeam = (this.turnTeam + 1) % this.playerCount;
    for (let step = 0; step < this.playerCount; step++) {
      const candidate = (this.turnTeam + step) % this.playerCount;
      if (this.units.some((u) => u.team === candidate && u.alive)) {
        this.turnTeam = candidate;
        break;
      }
    }
    this.turnNumber += 1;
    this.teamUnitCursor[this.turnTeam] += 1;
    this.turnTimer = TURN_SECONDS;
    this.wind = Phaser.Math.Clamp(
      this.wind + (Math.random() * 80 - 40),
      -120,
      120
    );
    this.selectedWeaponId = "spike_missile";
    this.phase = "aim";

    this.triggerHostEvent();

    if (this.turnNumber % 2 === 1 && this.crates.filter((c) => c.active).length < 2) {
      this.spawnCrate();
    }

    const active = this.getActiveUnit();
    if (active) {
      // Clear latency when own turn starts; tick burn & paralysis
      if (active.statuses.latency > 0) {
        active.statuses.latency = 0;
      }
      if (active.statuses.burn > 0) {
        active.statuses.burn -= 1;
        active.hp = Math.max(0, active.hp - 8);
        this.updateUnitHpBar(active);
        this.spawnFloatingText(active.x, active.y - 40, "🔥 High Fever -8 HP", "#fb923c");
        if (active.hp <= 0) {
          this.killUnit(active, "BURNED!");
          this.advanceTurn();
          return;
        }
      }
      if (active.statuses.paralysis > 0) {
        active.statuses.paralysis -= 1;
      }
      this.refreshStatusBadge(active);

      this.camFollowTarget = active;
      this.aimAngleDeg = active.facing === 1 ? -40 : -140;
      this.sayLine(active, "turn");
    }

    this.emitHud();

    // Trigger Bot AI if Solo mode and Team 1's turn
    if (this.opts.mode === "solo" && this.turnTeam === 1) {
      this.scheduleBotTurn();
    }
  }

  private scheduleBotTurn() {
    if (this.botTimeoutId) clearTimeout(this.botTimeoutId);
    this.botTimeoutId = setTimeout(() => {
      if (this.phase !== "aim" || this.turnTeam !== 1) return;
      const bot = this.getActiveUnit();
      const allAlive = this.units.filter((u) => u.team === 0 && u.alive);
      if (!bot || allAlive.length === 0) return;

      // Respect Latency Stealth: prefer non-latent targets
      const visible = allAlive.filter((u) => u.statuses.latency === 0);
      const targets = visible.length > 0 ? visible : allAlive;

      // Pick nearest target
      targets.sort(
        (a, b) =>
          Phaser.Math.Distance.Between(bot.x, bot.y, a.x, a.y) -
          Phaser.Math.Distance.Between(bot.x, bot.y, b.x, b.y)
      );
      const target = targets[0];

      // Smart virology weapon selection
      let chosen = WEAPONS.find((w) => w.id === "spike_missile")!;
      if (
        target.virus.envelope === "enveloped" &&
        (this.ammoByTeam[1]["lipid_solvent"] ?? 0) > 0
      ) {
        chosen = WEAPONS.find((w) => w.id === "lipid_solvent")!;
      } else if (
        target.virus.envelope === "naked" &&
        (this.ammoByTeam[1]["hypochlorite_strike"] ?? 0) > 0 &&
        Math.abs(target.x - bot.x) >= 150
      ) {
        chosen = WEAPONS.find((w) => w.id === "hypochlorite_strike")!;
      }

      const dx = target.x - bot.x;
      const dy = target.y - bot.y;
      bot.facing = dx >= 0 ? 1 : -1;
      bot.bodyGfx.scaleX = bot.facing;

      const baseAngle = dx >= 0 ? -42 : -138;
      const dist = Math.hypot(dx, dy);
      const estPower =
        chosen.category === "airstrike"
          ? Phaser.Math.Clamp((Math.abs(dx) / Math.cos(Phaser.Math.DegToRad(42)) - 160) / 420, 0.15, 1.0)
          : Phaser.Math.Clamp(dist / 850 + (dy < -40 ? 0.12 : 0) - (this.wind * (dx >= 0 ? 1 : -1)) / 900, 0.25, 0.96);
      const jitter = (Math.random() - 0.5) * 8;

      this.executeWeaponShot(bot, chosen, baseAngle + jitter, estPower);
    }, 1100);
  }

  update(_time: number, delta: number) {
    const dt = Math.min(delta / 1000, 0.033);

    // 1. Animated background bio-particles, hazard water & wind streaks
    this.waterPhase += dt * 3;
    for (const bd of this.bgDots) {
      bd.dot.y += bd.vy * dt;
      bd.dot.x += Math.sin(this.waterPhase * 0.4 + bd.phase) * 8 * dt;
      if (bd.dot.y < -20) bd.dot.y = this.waterY;
    }
    this.drawWater(dt);
    this.drawWind(dt);

    // 2. Active unit movement (aim phase)
    const active = this.getActiveUnit();
    if (this.phase === "aim" && active && this.isLocalControlAllowed()) {
      let dir = 0;
      if (this.moveLeft || this.cursors?.left.isDown) dir = -1;
      else if (this.moveRight || this.cursors?.right.isDown) dir = 1;

      if (dir !== 0) {
        active.facing = dir as 1 | -1;
        active.bodyGfx.scaleX = active.facing;
        if (this.ropeAnchor) {
          // Swing force while on Budding Rope
          active.vx += dir * 320 * dt;
        } else {
          const speedMul = active.statuses.paralysis > 0 ? 0.45 : 1.0;
          const nx = active.x + dir * active.virus.speed * speedMul * dt;
          if (nx > 20 && nx < this.worldW - 20) {
            // Step up slope up to 10px
            let stepped = false;
            for (let stepY = 0; stepY <= 10; stepY++) {
              if (!this.isSolid(nx, active.y + 12 - stepY)) {
                active.x = nx;
                active.y = active.y + 12 - stepY - 12;
                stepped = true;
                break;
              }
            }
            if (!stepped && !active.grounded) {
              active.x = nx;
            }
          }
        }
      }

      if (this.cursors?.up.isDown) this.adjustAim(dir >= 0 ? -1.4 : 1.4, 0);
      if (this.cursors?.down.isDown) this.adjustAim(dir >= 0 ? 1.4 : -1.4, 0);
      if (Phaser.Input.Keyboard.JustDown(this.keySpace!)) {
        this.fireWeapon();
      }

      // Countdown turn timer + last 5s tick sound
      const prevSec = Math.ceil(this.turnTimer);
      this.turnTimer -= dt;
      const curSec = Math.ceil(this.turnTimer);
      if (curSec !== prevSec && curSec <= 5 && curSec >= 1 && curSec !== this.lastTickSecond) {
        this.lastTickSecond = curSec;
        sfx.playTick();
      }
      if (this.turnTimer <= 0) {
        this.turnTimer = 0;
        if (this.opts.mode === "online" && this.opts.onLocalShot) {
          this.opts.onLocalShot({
            turnNumber: this.turnNumber,
            actorTeam: this.turnTeam,
            unitIndex: active.index,
            weaponId: "spike_missile",
            angleDeg: 0,
            power: 0,
            startX: active.x,
            startY: active.y,
            wind: this.wind,
            skipped: true,
            timestamp: Date.now(),
          });
        }
        this.advanceTurn();
      }
      this.drawAimPreview(active);

      // Throttled Real-time Position & Aim Sync for Online Multiplayer (~120ms)
      if (
        this.opts.mode === "online" &&
        this.opts.onLocalMove &&
        this.time.now - this.lastMoveSentAt > 120
      ) {
        const sig = `${Math.round(active.x)}_${Math.round(active.y)}_${active.facing}_${Math.round(this.aimAngleDeg)}_${active.index}_${this.selectedWeaponId}`;
        if (sig !== this.lastSentSignature) {
          this.lastSentSignature = sig;
          this.lastMoveSentAt = this.time.now;
          this.opts.onLocalMove({
            turnNumber: this.turnNumber,
            actorTeam: this.turnTeam,
            unitIndex: active.index,
            x: Math.round(active.x),
            y: Math.round(active.y),
            facing: active.facing,
            aimAngleDeg: Math.round(this.aimAngleDeg),
            weaponId: this.selectedWeaponId,
            timestamp: Date.now(),
          });
        }
      }
    } else {
      this.aimGfx.clear();
      // Host auto-skip if a remote player disconnects / stalls > 5s past turnTimer
      if (
        this.phase === "aim" &&
        this.opts.mode === "online" &&
        this.opts.localTeam === 0
      ) {
        this.turnTimer -= dt;
        if (this.turnTimer <= -5) {
          this.turnTimer = 0;
          this.opts.onLocalShot?.({
            turnNumber: this.turnNumber,
            actorTeam: this.turnTeam,
            unitIndex: 0,
            weaponId: "spike_missile",
            angleDeg: 0,
            power: 0,
            startX: 0,
            startY: 0,
            wind: this.wind,
            skipped: true,
            timestamp: Date.now(),
          });
          this.advanceTurn();
        }
      }
    }

    // 3. Unit physics (gravity & terrain collision)
    let anyMoving = false;
    for (const u of this.units) {
      if (!u.alive) continue;
      if (!u.grounded || Math.abs(u.vx) > 4 || Math.abs(u.vy) > 4 || (u === active && this.ropeAnchor)) {
        u.vy += GRAVITY * dt;

        // Envelope Parachute glide
        if (u === active && this.parachuteActive && u.vy > 75) {
          u.vy = 75;
          u.vx += this.wind * 0.45 * dt;
        }

        // Budding Rope pendulum constraint
        if (u === active && this.ropeAnchor) {
          const dx = u.x - this.ropeAnchor.x;
          const dy = u.y - this.ropeAnchor.y;
          const dist = Math.hypot(dx, dy);
          if (dist > this.ropeAnchor.length && dist > 1) {
            const nx = dx / dist;
            const ny = dy / dist;
            u.x = this.ropeAnchor.x + nx * this.ropeAnchor.length;
            u.y = this.ropeAnchor.y + ny * this.ropeAnchor.length;
            const radialVel = u.vx * nx + u.vy * ny;
            if (radialVel > 0) {
              u.vx -= radialVel * nx;
              u.vy -= radialVel * ny;
            }
          }
        }

        const nx = u.x + u.vx * dt;
        const ny = u.y + u.vy * dt;

        // Horizontal bounds
        if (nx > 16 && nx < this.worldW - 16 && !this.isSolid(nx, u.y)) {
          u.x = nx;
        } else {
          u.vx *= -0.2;
        }

        // Ground check at feet (y + 14)
        if (u.vy >= 0 && this.isSolid(u.x, ny + 14)) {
          u.vy = 0;
          u.vx *= 0.6;
          u.grounded = true;
          while (this.isSolid(u.x, u.y + 13) && u.y > 20) {
            u.y -= 1;
          }
        } else if (u.vy < 0 && this.isSolid(u.x, ny - 14)) {
          u.vy = 0;
        } else {
          u.y = ny;
          u.grounded = false;
        }

        if (u.y >= this.waterY) {
          this.spawnWaterSplash(u.x, this.waterY);
          this.killUnit(u, "DISSOLVED!");
        }
        if (Math.abs(u.vx) > 8 || !u.grounded) anyMoving = true;
      } else {
        // Check if ground under unit was destroyed
        if (!this.isSolid(u.x, u.y + 16)) {
          u.grounded = false;
        }
      }
      u.container.setPosition(u.x, u.y);

      // Update held weapon icon visibility & position
      if (u === active && this.phase === "aim") {
        const wDef = WEAPONS.find((w) => w.id === this.selectedWeaponId);
        u.weaponHoldText.setText(wDef ? wDef.icon : "");
        u.weaponHoldText.x = u.facing * 18;
      } else {
        u.weaponHoldText.setText("");
      }

      // Lively idle, walking & panic animation when a projectile is nearby!
      const nearProj = this.projectiles.some(
        (pr) => Phaser.Math.Distance.Between(pr.x, pr.y, u.x, u.y) < 145
      );
      if (nearProj) {
        u.panicText.setText("😱");
        u.bodyGfx.x = (Math.random() - 0.5) * 3;
        u.bodyGfx.scaleY = 1.15;
        u.bodyGfx.rotation = (Math.random() - 0.5) * 0.25;
      } else {
        u.panicText.setText("");
        u.bodyGfx.x = 0;
        const t = this.time.now * 0.005 + u.index * 1.3 + u.team * 2.1;
        const isWalking =
          u === active &&
          this.phase === "aim" &&
          (this.moveLeft ||
            this.moveRight ||
            this.cursors?.left.isDown ||
            this.cursors?.right.isDown ||
            (!this.isLocalControlAllowed() && this.time.now < this.remoteWalkUntil));
        if (isWalking) {
          u.bodyGfx.scaleY = 1 + Math.sin(t * 3.2) * 0.1;
          u.bodyGfx.y = -Math.abs(Math.sin(t * 3.2)) * 4;
          u.bodyGfx.rotation = Math.sin(t * 3.2) * 0.12;
        } else {
          u.bodyGfx.scaleY = 1 + Math.sin(t) * 0.06;
          u.bodyGfx.y = Math.sin(t) * 1.5;
          u.bodyGfx.rotation = Math.sin(t * 0.5) * 0.04;
        }
      }
    }

    // Active unit pulsing turn indicator ring + Rope & Parachute visuals
    this.activeRingGfx.clear();
    this.ropeGfx.clear();
    this.parachuteGfx.clear();
    if (active && active.alive && this.phase === "aim") {
      const pulse = 22 + Math.sin(this.time.now * 0.008) * 3;
      this.activeRingGfx.lineStyle(2.5, 0x22d3ee, 0.85);
      this.activeRingGfx.strokeCircle(active.x, active.y, pulse);

      if (this.ropeAnchor) {
        this.ropeGfx.lineStyle(2.5, 0x38bdf8, 0.95);
        this.ropeGfx.lineBetween(active.x, active.y, this.ropeAnchor.x, this.ropeAnchor.y);
        this.ropeGfx.fillStyle(0xfbbf24, 1);
        this.ropeGfx.fillCircle(this.ropeAnchor.x, this.ropeAnchor.y, 4);
      }

      if (this.parachuteActive) {
        this.parachuteGfx.fillStyle(0x34d399, 0.85);
        this.parachuteGfx.fillCircle(active.x, active.y - 34, 18);
        this.parachuteGfx.lineStyle(1.5, 0xffffff, 0.8);
        this.parachuteGfx.lineBetween(active.x - 16, active.y - 30, active.x, active.y - 10);
        this.parachuteGfx.lineBetween(active.x + 16, active.y - 30, active.x, active.y - 10);
      }
    }

    // 4. Crates physics & pickup
    for (const c of this.crates) {
      if (!c.active) continue;
      if (!this.isSolid(c.x, c.y + 13)) {
        c.vy += GRAVITY * 0.4 * dt;
        c.y += c.vy * dt;
      } else {
        c.vy = 0;
      }
      c.gfx.setPosition(
        c.x,
        c.y + (c.vy === 0 ? Math.sin(this.time.now * 0.006 + c.x) * 3 : 0)
      );
      if (c.y >= this.waterY) {
        this.spawnWaterSplash(c.x, this.waterY);
        c.active = false;
        c.gfx.destroy();
        continue;
      }
      if (
        active &&
        Phaser.Math.Distance.Between(active.x, active.y, c.x, c.y) < 28
      ) {
        c.active = false;
        c.gfx.destroy();
        sfx.playCratePickup();
        if (this.opts.mode === "solo" && this.turnTeam === 1) {
          this.grantQuizReward(true);
        } else {
          this.phase = "quiz";
          this.emitHud();
          this.opts.onCrateQuiz();
        }
      }
    }

    // 5. Projectiles physics
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.age += dt;
      p.vx += this.wind * 0.8 * dt;
      p.vy += GRAVITY * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.gfx.setPosition(p.x, p.y);

      // Projectile smoke/energy trail
      if (Math.random() < 0.65) {
        const trailCol = Phaser.Display.Color.HexStringToColor(p.weapon.color).color;
        const trail = this.add.circle(p.x, p.y, 2.5, trailCol, 0.55).setDepth(21);
        this.tweens.add({
          targets: trail,
          alpha: 0,
          scale: 0.2,
          duration: 240,
          onComplete: () => trail.destroy(),
        });
      }

      // Auto-split cluster near apex/descent if player didn't tap
      if (p.weapon.category === "cluster" && !p.splitDone && p.vy > 40 && p.age > 0.35) {
        this.splitClusterProjectile(p);
        continue;
      }

      if (p.x < -50 || p.x > this.worldW + 50 || p.y >= this.waterY) {
        if (p.y >= this.waterY) this.spawnWaterSplash(p.x, this.waterY);
        p.gfx.destroy();
        this.projectiles.splice(i, 1);
        continue;
      }

      // Timed bouncing grenade (2.5s fuse)
      if (p.weapon.category === "grenade") {
        if (p.age >= 2.5) {
          this.detonateAt(p.x, p.y, p.weapon, p.ownerTeam);
          p.gfx.destroy();
          this.projectiles.splice(i, 1);
          continue;
        }
        if (this.isSolid(p.x, p.y)) {
          sfx.playBounce();
          // Bounce off terrain
          const prevX = p.x - p.vx * dt;
          const prevY = p.y - p.vy * dt;
          if (this.isSolid(prevX, p.y)) {
            p.vy = -p.vy * 0.55;
            p.vx *= 0.78;
          } else {
            p.vx = -p.vx * 0.65;
          }
          p.x = prevX;
          p.y = prevY;
        }
        continue;
      }

      const hitUnit = this.units.find(
        (u) =>
          u.alive &&
          (p.age > 0.16 || u.team !== p.ownerTeam) &&
          Phaser.Math.Distance.Between(u.x, u.y, p.x, p.y) < 18
      );
      if (hitUnit || this.isSolid(p.x, p.y)) {
        this.detonateAt(p.x, p.y, p.weapon, p.ownerTeam);
        p.gfx.destroy();
        this.projectiles.splice(i, 1);
      }
    }

    // 6. Phase transitions
    if (this.phase === "firing" && this.projectiles.length === 0) {
      this.phase = "settling";
      this.settleClock = 0.85;
    } else if (this.phase === "settling") {
      if (!anyMoving) this.settleClock -= dt;
      if (this.settleClock <= 0) {
        this.advanceTurn();
      }
    }

    // 7. Smooth Camera Follow
    if (this.camFollowTarget) {
      const cam = this.cameras.main;
      const targetX = this.camFollowTarget.x - cam.width / 2;
      const targetY = this.camFollowTarget.y - cam.height / 2;
      cam.scrollX = Phaser.Math.Linear(cam.scrollX, targetX, 0.08);
      cam.scrollY = Phaser.Math.Linear(cam.scrollY, targetY, 0.08);
    }

    // Throttled HUD sync (~10fps)
    if (Math.floor(this.time.now / 100) !== Math.floor((this.time.now - delta) / 100)) {
      this.emitHud();
    }
  }

  private drawAimPreview(active: UnitState) {
    this.aimGfx.clear();
    const rad = Phaser.Math.DegToRad(this.aimAngleDeg);
    const weapon = WEAPONS.find((w) => w.id === this.selectedWeaponId);

    // Crosshair
    const cx = active.x + Math.cos(rad) * 44;
    const cy = active.y + Math.sin(rad) * 44;
    this.aimGfx.lineStyle(2, 0x22d3ee, 0.9);
    this.aimGfx.strokeCircle(cx, cy, 8);

    // Dotted trajectory preview
    if (weapon && weapon.category !== "beam" && weapon.id !== "phage_teleport" && weapon.id !== "antibody_heal") {
      const speed = 220 + this.aimPower * 680;
      let px = active.x + Math.cos(rad) * 22;
      let py = active.y + Math.sin(rad) * 22;
      let vx = Math.cos(rad) * speed;
      let vy = Math.sin(rad) * speed;
      const stepDt = 0.045;
      for (let i = 0; i < 10; i++) {
        vx += this.wind * 0.8 * stepDt;
        vy += GRAVITY * stepDt;
        px += vx * stepDt;
        py += vy * stepDt;
        this.aimGfx.fillStyle(0xffffff, 0.7 - i * 0.06);
        this.aimGfx.fillCircle(px, py, 3.2 - i * 0.2);
      }
    }
  }

  private drawWind(dt: number) {
    this.windGfx.clear();
    if (Math.abs(this.wind) < 3) return;
    const speed = this.wind * 2.6;
    for (const wp of this.windParticles) {
      wp.x += speed * wp.speedMul * dt;
      if (wp.x > this.worldW + 40) wp.x = -40;
      else if (wp.x < -40) wp.x = this.worldW + 40;

      const streakLen = wp.len * Math.min(1.8, 0.5 + Math.abs(this.wind) / 70);
      const dir = this.wind >= 0 ? 1 : -1;
      this.windGfx.lineStyle(1.5, 0xa5f3fc, wp.alpha);
      this.windGfx.beginPath();
      this.windGfx.moveTo(wp.x, wp.y);
      this.windGfx.lineTo(wp.x + streakLen * dir, wp.y);
      this.windGfx.strokePath();
    }
  }

  private spawnWaterSplash(x: number, y: number) {
    sfx.playSplash();
    const col = Phaser.Display.Color.HexStringToColor(
      this.mapTheme.hazardColor
    ).color;
    for (let i = 0; i < 10; i++) {
      const drop = this.add.circle(x, y, 3 + Math.random() * 2.5, col, 0.9).setDepth(32);
      const vx = (Math.random() - 0.5) * 140;
      const vy = -60 - Math.random() * 110;
      this.tweens.add({
        targets: drop,
        x: x + vx * 0.45,
        y: y + vy * 0.45 + 35,
        alpha: 0,
        duration: 420,
        ease: "Quad.easeOut",
        onComplete: () => drop.destroy(),
      });
    }
  }

  private drawWater(dt = 0.016) {
    this.waterGfx.clear();
    const col = Phaser.Display.Color.HexStringToColor(
      this.mapTheme.hazardColor
    ).color;
    this.waterGfx.fillStyle(col, 0.55);
    this.waterGfx.beginPath();
    this.waterGfx.moveTo(0, WORLD_H);
    for (let x = 0; x <= this.worldW; x += 40) {
      const wy = this.waterY + Math.sin(x * 0.02 + this.waterPhase) * 6;
      this.waterGfx.lineTo(x, wy);
    }
    this.waterGfx.lineTo(this.worldW, WORLD_H);
    this.waterGfx.closePath();
    this.waterGfx.fillPath();

    // Animated rising hazard bubbles
    for (const b of this.hazardBubbles) {
      b.y -= b.speed * dt;
      if (b.y < this.waterY - 22) {
        b.y = WORLD_H - 10;
        b.x = Math.random() * this.worldW;
      }
      this.waterGfx.fillStyle(0xffffff, 0.35);
      this.waterGfx.fillCircle(b.x, b.y, b.r);
    }
  }

  private emitHud() {
    const active = this.getActiveUnit();
    const t0 = this.units.filter((u) => u.team === 0);
    const t1 = this.units.filter((u) => u.team === 1);
    const playerScores = Array.from({ length: this.playerCount }, (_, slot) => {
      const slotUnits = this.units.filter((u) => u.team === slot);
      return {
        slot,
        name: this.playerNames[slot] || `P${slot + 1}`,
        hp: slotUnits.reduce((s, u) => s + (u.alive ? u.hp : 0), 0),
        maxHp: slotUnits.reduce((s, u) => s + u.virus.maxHp, 0),
        color: SLOT_COLORS[slot % SLOT_COLORS.length],
        alive: slotUnits.some((u) => u.alive),
      };
    });
    const activeStatuses: string[] = [];
    if (active) {
      if (active.statuses.burn > 0) activeStatuses.push("🔥 High Fever");
      if (active.statuses.paralysis > 0) activeStatuses.push("⚡ Paralysis");
      if (active.statuses.latency > 0) activeStatuses.push("👻 Latency");
    }
    this.opts.onHudUpdate({
      turnTeam: this.turnTeam,
      turnNumber: this.turnNumber,
      timeLeft: Math.max(0, Math.ceil(this.turnTimer)),
      wind: Math.round(this.wind),
      activeUnitName: active ? active.virus.name : "-",
      activeUnitVirus: active ? active.virus : null,
      selectedWeaponId: this.selectedWeaponId,
      ammoMap: { ...this.ammoByTeam[this.turnTeam] },
      team0Hp: t0.reduce((s, u) => s + (u.alive ? u.hp : 0), 0),
      team0MaxHp: t0.reduce((s, u) => s + u.virus.maxHp, 0),
      team1Hp: t1.reduce((s, u) => s + (u.alive ? u.hp : 0), 0),
      team1MaxHp: t1.reduce((s, u) => s + u.virus.maxHp, 0),
      playerScores,
      phase: this.phase,
      winner: this.winner,
      isMyTurn: this.isLocalControlAllowed(),
      activeEventBanner: this.activeEventBanner,
      activeUnitStatuses: activeStatuses,
      ropeAttached: Boolean(this.ropeAnchor),
      parachuteActive: this.parachuteActive,
    });
  }

  shutdown() {
    if (this.botTimeoutId) clearTimeout(this.botTimeoutId);
  }
}
