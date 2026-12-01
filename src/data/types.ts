export type EnvelopeType = "enveloped" | "naked" | "prion";

export type GenomeType =
  | "dsDNA"
  | "ssDNA"
  | "dsRNA"
  | "+ssRNA"
  | "-ssRNA"
  | "ssRNA-RT"
  | "dsDNA-RT"
  | "None (Protein)";

export type CapsidShape =
  | "icosahedral"
  | "helical"
  | "complex"
  | "bullet"
  | "pleomorphic"
  | "prion";

export interface VirusCharacter {
  id: string;
  name: string;
  shortName: string;
  family: string;
  chapter: string;
  envelope: EnvelopeType;
  genome: GenomeType;
  shape: CapsidShape;
  host: string;
  disease: string;
  maxHp: number;
  speed: number;
  jumpPower: number;
  color: string;
  accentColor: string;
  specialTrait: string;
  loreThai: string;
}

export type WeaponCategory = "projectile" | "grenade" | "cluster" | "airstrike" | "beam" | "utility" | "dud";

export type DamageTag =
  | "standard"
  | "lipid_solvent"
  | "oxidizer"
  | "thermal_uv"
  | "interferon"
  | "antibiotic"
  | "incinerator";

export interface WeaponDef {
  id: string;
  name: string;
  nameThai: string;
  chapter: string;
  category: WeaponCategory;
  damageTag: DamageTag;
  baseDamage: number;
  blastRadius: number;
  knockback: number;
  projectiles: number;
  ammo: number; // -1 = unlimited
  isSuper?: boolean;
  /** Multiplier applied based on target's envelope type */
  multipliers: {
    enveloped: number;
    naked: number;
    prion: number;
  };
  icon: string;
  color: string;
  descriptionThai: string;
  virologyFact: string;
}

export interface QuizQuestion {
  id: string;
  chapter: string;
  topic: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface MapTheme {
  id: string;
  name: string;
  nameThai: string;
  chapter: string;
  skyTop: string;
  skyBottom: string;
  terrainTop: string;
  terrainBody: string;
  hazardName: string;
  hazardColor: string;
  description: string;
}

export interface SquadPreset {
  id: string;
  name: string;
  nameThai: string;
  description: string;
  virusIds: [string, string, string];
}
