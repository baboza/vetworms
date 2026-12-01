"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronUp,
  ChevronDown,
  Crosshair,
  Flame,
  Volume2,
  VolumeX,
  Wind,
  Backpack,
  LogOut,
  BookOpen,
  RefreshCw,
  ZoomOut,
  ZoomIn,
} from "lucide-react";
import { HudSnapshot } from "@/game/ViroWormsScene";
import { WEAPONS } from "@/data/weapons";

interface GameHUDProps {
  hud: HudSnapshot;
  muted: boolean;
  isOverviewZoom: boolean;
  onToggleMute: () => void;
  onToggleZoom: () => void;
  onSwitchUnit: () => void;
  onMoveLeft: (down: boolean) => void;
  onMoveRight: (down: boolean) => void;
  onJump: () => void;
  onAdjustAim: (dAngle: number, dPower: number) => void;
  onFire: () => void;
  onSelectWeapon: (id: string) => void;
  onOpenCodex: () => void;
  onExit: () => void;
}

export default function GameHUD({
  hud,
  muted,
  isOverviewZoom,
  onToggleMute,
  onToggleZoom,
  onSwitchUnit,
  onMoveLeft,
  onMoveRight,
  onJump,
  onAdjustAim,
  onFire,
  onSelectWeapon,
  onOpenCodex,
  onExit,
}: GameHUDProps) {
  const [weaponDrawerOpen, setWeaponDrawerOpen] = useState(false);
  const currentWeapon =
    WEAPONS.find((w) => w.id === hud.selectedWeaponId) || WEAPONS[0];

  const t0Pct =
    hud.team0MaxHp > 0 ? Math.round((hud.team0Hp / hud.team0MaxHp) * 100) : 0;
  const t1Pct =
    hud.team1MaxHp > 0 ? Math.round((hud.team1Hp / hud.team1MaxHp) * 100) : 0;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2 sm:p-3">
      {/* Top Bar: Teams HP (or Multi-Player 2-8 Strip) + Timer + Wind */}
      <div className="flex flex-col gap-1.5">
        {hud.playerScores.length > 2 && (
          <div className="pointer-events-auto mx-auto flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-xl border border-slate-700/70 bg-slate-950/85 px-2.5 py-1 backdrop-blur-md">
            {hud.playerScores.map((ps) => (
              <div
                key={ps.slot}
                className={`flex items-center gap-1.5 rounded-lg px-2 py-0.5 text-[10px] font-bold transition ${
                  hud.turnTeam === ps.slot
                    ? "bg-slate-800 ring-1 ring-cyan-400"
                    : "bg-slate-900/60"
                } ${!ps.alive ? "opacity-40 line-through" : ""}`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: ps.color }}
                />
                <span className="max-w-[65px] truncate text-white">
                  {ps.name}
                </span>
                <span className="text-emerald-300">{ps.hp}</span>
              </div>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-1.5 sm:flex-nowrap sm:items-start sm:gap-2">
          {/* Team 0 (shown in 2-player mode) */}
          {hud.playerScores.length <= 2 ? (
            <div className="pointer-events-auto order-1 flex min-w-0 flex-1 flex-col gap-1 rounded-xl border border-cyan-500/30 bg-slate-950/80 px-2.5 py-1.5 backdrop-blur-md sm:w-52 sm:flex-none">
              <div className="flex items-center justify-between text-[11px] font-bold text-cyan-300">
                <span>TEAM A {hud.turnTeam === 0 ? "●" : ""}</span>
                <span>{hud.team0Hp} HP</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all"
                  style={{ width: `${t0Pct}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="hidden sm:block" />
          )}

          {/* Center Status: Timer, Wind & Quick Actions */}
          <div className="pointer-events-auto order-3 flex w-full items-center justify-between gap-1.5 rounded-xl border border-slate-700/70 bg-slate-950/85 px-2.5 py-1 backdrop-blur-md sm:order-2 sm:w-auto sm:justify-center sm:gap-2 sm:px-3 sm:py-1.5">
            <div className="flex items-center gap-2">
              <div className="text-center">
                <div className="text-[9px] uppercase tracking-wider text-slate-400 sm:text-[10px]">
                  Turn {hud.turnNumber}
                </div>
                <div
                  className={`text-sm font-black leading-none sm:text-lg ${
                    hud.timeLeft <= 7 ? "animate-pulse text-rose-400" : "text-white"
                  }`}
                >
                  {hud.timeLeft}s
                </div>
              </div>
              <div className="h-5 w-px bg-slate-700 sm:h-6" />
              <div className="flex flex-col items-center text-[10px] sm:text-[11px]">
                <span className="flex items-center gap-1 text-slate-400">
                  <Wind
                    className={`h-3 w-3 text-cyan-400 ${
                      Math.abs(hud.wind) > 25 ? "animate-pulse" : ""
                    }`}
                  />{" "}
                  ลม
                </span>
                <div className="flex items-center gap-1 font-bold text-cyan-300">
                  {hud.wind > 3 ? (
                    <>
                      <span>{Math.abs(hud.wind)}</span>
                      <span className="animate-pulse text-emerald-300">
                        {Math.abs(hud.wind) > 60 ? "⋙" : "→"}
                      </span>
                    </>
                  ) : hud.wind < -3 ? (
                    <>
                      <span className="animate-pulse text-emerald-300">
                        {Math.abs(hud.wind) > 60 ? "⋘" : "←"}
                      </span>
                      <span>{Math.abs(hud.wind)}</span>
                    </>
                  ) : (
                    <span>0</span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 sm:gap-1.5">
              <div className="hidden h-6 w-px bg-slate-700 sm:block" />
              <button
                onClick={onToggleZoom}
                className={`rounded-lg p-1.5 active:scale-95 ${
                  isOverviewZoom
                    ? "bg-cyan-500 text-slate-950"
                    : "bg-slate-800 text-cyan-300"
                }`}
                title="ซูมดูทั้งแผนที่"
              >
                {isOverviewZoom ? (
                  <ZoomIn className="h-4 w-4" />
                ) : (
                  <ZoomOut className="h-4 w-4" />
                )}
              </button>
              <button
                onClick={onOpenCodex}
                className="rounded-lg bg-slate-800 p-1.5 text-amber-300 active:scale-95"
                title="คัมภีร์ไวรัส"
              >
                <BookOpen className="h-4 w-4" />
              </button>
              <button
                onClick={onToggleMute}
                className="rounded-lg bg-slate-800 p-1.5 text-slate-200 active:scale-95"
                title="เสียง"
              >
                {muted ? (
                  <VolumeX className="h-4 w-4 text-rose-400" />
                ) : (
                  <Volume2 className="h-4 w-4 text-emerald-400" />
                )}
              </button>
              <button
                onClick={onExit}
                className="rounded-lg bg-slate-800 p-1.5 text-slate-300 active:scale-95"
                title="ออก"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Team 1 (shown in 2-player mode) */}
          {hud.playerScores.length <= 2 ? (
            <div className="pointer-events-auto order-2 flex min-w-0 flex-1 flex-col gap-1 rounded-xl border border-rose-500/30 bg-slate-950/80 px-2.5 py-1.5 backdrop-blur-md sm:order-3 sm:w-52 sm:flex-none">
              <div className="flex items-center justify-between text-[11px] font-bold text-rose-300">
                <span>{hud.team1Hp} HP</span>
                <span>{hud.turnTeam === 1 ? "● " : ""}TEAM B</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-gradient-to-r from-rose-500 to-orange-400 transition-all"
                  style={{ width: `${t1Pct}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="hidden sm:block" />
          )}
        </div>
      </div>

      {/* Active Virus Info Pill & Event Banner */}
      <div className="flex flex-col items-center gap-1">
        {hud.activeEventBanner && (
          <div className="animate-pulse rounded-full border border-rose-400/50 bg-rose-950/85 px-3.5 py-1 text-xs font-black text-rose-200 shadow-lg backdrop-blur-sm">
            {hud.activeEventBanner}
          </div>
        )}
        {hud.activeUnitVirus && (
          <div className="mx-auto flex flex-wrap items-center justify-center gap-2 rounded-full border border-slate-700/80 bg-slate-950/75 px-3 py-1 text-[11px] backdrop-blur-sm">
            <span
              className={`font-bold ${
                hud.turnTeam === 0 ? "text-cyan-300" : "text-rose-300"
              }`}
            >
              {hud.isMyTurn ? "ตาคุณ:" : "ตาศัตรู:"} {hud.activeUnitVirus.shortName}
            </span>
            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-amber-300">
              {hud.activeUnitVirus.envelope === "enveloped"
                ? "Enveloped"
                : hud.activeUnitVirus.envelope === "naked"
                ? "Naked Capsid"
                : "Prion"}
            </span>
            {hud.activeUnitStatuses.map((st) => (
              <span
                key={st}
                className="rounded bg-rose-950/80 px-1.5 py-0.5 text-[10px] font-bold text-rose-200"
              >
                {st}
              </span>
            ))}
            {hud.ropeAttached && (
              <span className="rounded bg-sky-900/80 px-1.5 py-0.5 text-[10px] font-bold text-sky-200">
                🪝 กดกระโดดเพื่อปล่อยเชือก
              </span>
            )}
            {hud.parachuteActive && (
              <span className="rounded bg-emerald-900/80 px-1.5 py-0.5 text-[10px] font-bold text-emerald-200">
                🪂 ร่มชูชีพเปิดอยู่
              </span>
            )}
          </div>
        )}
      </div>

      {/* Weapon Selector Drawer */}
      {weaponDrawerOpen && (
        <div className="pointer-events-auto mx-auto mb-2 max-h-56 w-full max-w-2xl overflow-y-auto rounded-2xl border border-cyan-500/30 bg-slate-950/95 p-3 shadow-2xl backdrop-blur-lg">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-300">
              คลังอาวุธไวรัสวิทยา (เลือกแล้วแตะปิด)
            </span>
            <button
              onClick={() => setWeaponDrawerOpen(false)}
              className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-200"
            >
              ปิด
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {WEAPONS.map((w) => {
              const ammo = hud.ammoMap[w.id] ?? 0;
              const disabled = ammo === 0;
              const selected = hud.selectedWeaponId === w.id;
              return (
                <button
                  key={w.id}
                  disabled={disabled}
                  onClick={() => {
                    onSelectWeapon(w.id);
                    setWeaponDrawerOpen(false);
                  }}
                  className={`flex flex-col items-start rounded-xl border p-2 text-left transition active:scale-95 ${
                    selected
                      ? "border-cyan-400 bg-cyan-950/60"
                      : disabled
                      ? "border-slate-800 bg-slate-900/40 opacity-40"
                      : "border-slate-700/80 bg-slate-900/80 hover:border-slate-500"
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="text-base">{w.icon}</span>
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                      {ammo < 0
                        ? "∞"
                        : ammo === 0 && w.isSuper
                        ? "🔒 Quiz"
                        : `x${ammo}`}
                    </span>
                  </div>
                  <div className="mt-1 text-xs font-bold text-white">
                    {w.nameThai}
                  </div>
                  <div className="mt-0.5 line-clamp-2 text-[10px] leading-tight text-slate-400">
                    {w.descriptionThai}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Bottom Mobile Controls (2-row stack on Portrait, 1-row on Landscape/Desktop) */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        {/* Portrait Row 1: Weapon Pill + Fine Aim/Power (moves to Center/Right on sm+) */}
        <div className="flex items-center justify-between gap-2 sm:order-2 sm:flex-1 sm:justify-center">
          <button
            onClick={() => setWeaponDrawerOpen((v) => !v)}
            className={`pointer-events-auto flex flex-1 items-center gap-2 rounded-2xl border px-3 py-2 text-left shadow-lg backdrop-blur-md active:scale-95 sm:flex-none ${
              currentWeapon.isSuper
                ? "border-amber-400 bg-amber-950/80 ring-2 ring-amber-400/40"
                : "border-cyan-500/40 bg-slate-950/90"
            }`}
          >
            <span className="text-xl">{currentWeapon.icon}</span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[11px] font-bold text-white sm:text-xs">
                {currentWeapon.nameThai}
              </div>
              <div className="text-[10px] text-cyan-300">
                {currentWeapon.isSuper ? "⭐ กด ยิง! เพื่อใช้" : "แตะเปลี่ยนอาวุธ"}
              </div>
            </div>
            <Backpack className="h-4 w-4 shrink-0 text-cyan-400 sm:hidden" />
          </button>

          {/* Compact Angle/Power controls for Portrait */}
          <div className="pointer-events-auto flex items-center gap-1 sm:hidden">
            <button
              onClick={() => onAdjustAim(-6, 0)}
              disabled={!hud.isMyTurn}
              className="flex h-10 w-9 items-center justify-center rounded-xl border border-slate-600/80 bg-slate-900/85 text-slate-200 active:scale-90 disabled:opacity-35"
              title="มุมขึ้น"
            >
              <ChevronUp className="h-4 w-4" />
            </button>
            <button
              onClick={() => onAdjustAim(6, 0)}
              disabled={!hud.isMyTurn}
              className="flex h-10 w-9 items-center justify-center rounded-xl border border-slate-600/80 bg-slate-900/85 text-slate-200 active:scale-90 disabled:opacity-35"
              title="มุมลง"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
            <button
              onClick={() => onAdjustAim(0, 0.1)}
              disabled={!hud.isMyTurn}
              className="flex h-10 w-9 items-center justify-center rounded-xl border border-slate-600/80 bg-slate-900/85 text-[11px] font-bold text-amber-300 active:scale-90 disabled:opacity-35"
            >
              +แรง
            </button>
            <button
              onClick={() => onAdjustAim(0, -0.1)}
              disabled={!hud.isMyTurn}
              className="flex h-10 w-9 items-center justify-center rounded-xl border border-slate-600/80 bg-slate-900/85 text-[11px] font-bold text-sky-300 active:scale-90 disabled:opacity-35"
            >
              -แรง
            </button>
          </div>
        </div>

        {/* Portrait Row 2: D-Pad + Jump + Switch on Left, Fire on Right */}
        <div className="flex items-end justify-between gap-2 sm:contents">
          <div className="pointer-events-auto flex items-center gap-1.5 sm:order-1">
            <button
              onPointerDown={() => onMoveLeft(true)}
              onPointerUp={() => onMoveLeft(false)}
              onPointerLeave={() => onMoveLeft(false)}
              onPointerCancel={() => onMoveLeft(false)}
              disabled={!hud.isMyTurn}
              className="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-600/80 bg-slate-900/85 text-white shadow-lg active:scale-90 active:bg-cyan-700 disabled:opacity-35 sm:h-14 sm:w-14"
            >
              <ArrowLeft className="h-6 w-6" />
            </button>
            <button
              onPointerDown={() => onMoveRight(true)}
              onPointerUp={() => onMoveRight(false)}
              onPointerLeave={() => onMoveRight(false)}
              onPointerCancel={() => onMoveRight(false)}
              disabled={!hud.isMyTurn}
              className="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-600/80 bg-slate-900/85 text-white shadow-lg active:scale-90 active:bg-cyan-700 disabled:opacity-35 sm:h-14 sm:w-14"
            >
              <ArrowRight className="h-6 w-6" />
            </button>
            <button
              onClick={onJump}
              disabled={!hud.isMyTurn}
              className="flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-500/50 bg-emerald-950/80 text-emerald-300 shadow-lg active:scale-90 disabled:opacity-35 sm:h-14 sm:w-14"
              title="กระโดด"
            >
              <ArrowUp className="h-6 w-6" />
            </button>
            <button
              onClick={onSwitchUnit}
              disabled={!hud.isMyTurn}
              className="flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-500/50 bg-cyan-950/80 text-cyan-300 shadow-lg active:scale-90 disabled:opacity-35 sm:h-14 sm:w-14"
              title="สลับตัวละครในทีม"
            >
              <RefreshCw className="h-5 w-5" />
            </button>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5 sm:order-3">
            <div className="hidden flex-col gap-1 sm:flex">
              <button
                onClick={() => onAdjustAim(-6, 0)}
                disabled={!hud.isMyTurn}
                className="flex h-8 w-10 items-center justify-center rounded-xl border border-slate-600/80 bg-slate-900/85 text-slate-200 active:scale-90 disabled:opacity-35"
                title="ปรับมุมขึ้น"
              >
                <ChevronUp className="h-4 w-4" />
              </button>
              <button
                onClick={() => onAdjustAim(6, 0)}
                disabled={!hud.isMyTurn}
                className="flex h-8 w-10 items-center justify-center rounded-xl border border-slate-600/80 bg-slate-900/85 text-slate-200 active:scale-90 disabled:opacity-35"
                title="ปรับมุมลง"
              >
                <ChevronDown className="h-4 w-4" />
              </button>
            </div>

            <div className="hidden flex-col gap-1 sm:flex">
              <button
                onClick={() => onAdjustAim(0, 0.1)}
                disabled={!hud.isMyTurn}
                className="flex h-8 w-10 items-center justify-center rounded-xl border border-slate-600/80 bg-slate-900/85 text-xs font-bold text-amber-300 active:scale-90 disabled:opacity-35"
                title="เพิ่มแรง"
              >
                +แรง
              </button>
              <button
                onClick={() => onAdjustAim(0, -0.1)}
                disabled={!hud.isMyTurn}
                className="flex h-8 w-10 items-center justify-center rounded-xl border border-slate-600/80 bg-slate-900/85 text-xs font-bold text-sky-300 active:scale-90 disabled:opacity-35"
                title="ลดแรง"
              >
                -แรง
              </button>
            </div>

            <button
              onClick={onFire}
              disabled={!hud.isMyTurn}
              className="flex h-12 items-center gap-1.5 rounded-2xl bg-gradient-to-br from-rose-500 to-orange-500 px-5 font-black text-white shadow-lg shadow-rose-500/30 active:scale-90 disabled:opacity-35 sm:h-14 sm:px-6"
            >
              {currentWeapon.id === "phage_teleport" ? (
                <Crosshair className="h-5 w-5" />
              ) : (
                <Flame className="h-5 w-5" />
              )}
              <span>ยิง!</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
