"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SQUAD_PRESETS, VIRUSES } from "@/data/viruses";
import { MAP_THEMES } from "@/data/maps";
import {
  isFirebaseConfigured,
  signInWithGoogle,
  signOutUser,
  subscribeAuth,
} from "@/lib/firebase";
import type { User } from "firebase/auth";
import {
  createOnlineRoom,
  joinOnlineRoom,
  startOnlineRoom,
  subscribeRoom,
  RoomData,
} from "@/lib/multiplayer";
import CodexModal from "@/components/CodexModal";
import {
  Swords,
  Users,
  Globe,
  BookOpen,
  Trophy,
  Biohazard,
  Smartphone,
  Copy,
  Check,
  LogIn,
  LogOut,
  Sparkles,
  Play,
  MapPin,
  Shield,
} from "lucide-react";

type PlayTab = "solo" | "hotseat" | "online";

export default function HomePage() {
  const router = useRouter();
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [playerName, setPlayerName] = useState("VetStudent");

  // Squad & Map
  const [mySquad, setMySquad] = useState(SQUAD_PRESETS[0].id);
  const [useCustomSquad, setUseCustomSquad] = useState(false);
  const [customIds, setCustomIds] = useState<string[]>([
    "cpv2",
    "rabies",
    "prion_bse",
  ]);
  const [enemySquad, setEnemySquad] = useState(SQUAD_PRESETS[1].id);
  const [mapId, setMapId] = useState(MAP_THEMES[0].id);

  // Mode Tab & Online state
  const [playTab, setPlayTab] = useState<PlayTab>("solo");
  const [roomInput, setRoomInput] = useState("");
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [waitingRoom, setWaitingRoom] = useState<RoomData | null>(null);
  const [myOnlineSlot, setMyOnlineSlot] = useState(0);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [codexOpen, setCodexOpen] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("vetviro_name");
    if (saved) setPlayerName(saved);

    const unsub = subscribeAuth((user) => {
      setAuthUser(user);
      if (user && !user.isAnonymous && user.displayName) {
        setPlayerName(user.displayName);
        localStorage.setItem("vetviro_name", user.displayName);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!waitingRoom?.code) return;
    const unsub = subscribeRoom(waitingRoom.code, (room) => {
      if (!room) return;
      setWaitingRoom(room);
      if (room.status === "playing") {
        router.push(
          `/play?mode=online&team=${myOnlineSlot}&room=${room.code}&map=${room.mapId}&seed=${room.seed}&name=${encodeURIComponent(
            playerName
          )}`
        );
      }
    });
    return () => unsub();
  }, [waitingRoom?.code, myOnlineSlot, router, playerName]);

  const startLocalGame = (mode: "solo" | "hotseat") => {
    localStorage.setItem("vetviro_name", playerName);
    const seed = Math.floor(Math.random() * 100000);
    const customQuery =
      useCustomSquad && customIds.length === 3
        ? `&c0=${customIds.join(",")}`
        : "";
    router.push(
      `/play?mode=${mode}&team=0&s0=${mySquad}&s1=${enemySquad}${customQuery}&map=${mapId}&seed=${seed}&name=${encodeURIComponent(
        playerName
      )}`
    );
  };

  const toggleCustomVirus = (id: string) => {
    setCustomIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((v) => v !== id) : prev;
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const handleCreateRoom = async () => {
    setOnlineError(null);
    try {
      const room = await createOnlineRoom(
        playerName,
        mySquad,
        mapId,
        maxPlayers,
        useCustomSquad ? customIds : undefined
      );
      setMyOnlineSlot(0);
      setWaitingRoom(room);
    } catch (err) {
      setOnlineError(
        err instanceof Error ? err.message : "ไม่สามารถสร้างห้องได้"
      );
    }
  };

  const handleJoinRoom = async () => {
    setOnlineError(null);
    if (!roomInput.trim()) {
      setOnlineError("กรุณากรอกรหัสห้อง 4 ตัวอักษร");
      return;
    }
    try {
      const { room, mySlot } = await joinOnlineRoom(
        roomInput,
        playerName,
        mySquad,
        useCustomSquad ? customIds : undefined
      );
      setMyOnlineSlot(mySlot);
      setWaitingRoom(room);
    } catch (err) {
      setOnlineError(
        err instanceof Error ? err.message : "ไม่สามารถเข้าห้องได้"
      );
    }
  };

  const selectedPreset =
    SQUAD_PRESETS.find((s) => s.id === mySquad) || SQUAD_PRESETS[0];
  const activeVirusIds = useCustomSquad ? customIds : selectedPreset.virusIds;

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#060a13] px-3 py-4 sm:px-6 sm:py-6">
      {/* Ambient Biolab Glow */}
      <div className="pointer-events-none absolute -top-24 left-1/2 h-80 w-[44rem] -translate-x-1/2 rounded-full bg-cyan-500/15 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />

      <div className="relative mx-auto max-w-5xl space-y-4">
        {/* Top Game Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-500/20 bg-slate-900/75 px-4 py-3 shadow-xl backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 via-cyan-400 to-sky-500 text-slate-950 shadow-lg shadow-cyan-500/30">
              <Biohazard className="h-7 w-7" />
              <span className="absolute -bottom-1 -right-1 rounded-full bg-slate-950 px-1.5 py-0.5 text-[9px] font-black text-emerald-400 ring-1 ring-emerald-400/50">
                2201
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black tracking-tight text-white sm:text-2xl">
                  VetViro <span className="text-cyan-400">Worms</span>
                </h1>
                <span className="hidden rounded-full bg-cyan-500/15 px-2 py-0.5 text-[10px] font-bold text-cyan-300 ring-1 ring-cyan-500/30 sm:inline">
                  Veterinary Virology
                </span>
              </div>
              <p className="text-[11px] text-slate-400 sm:text-xs">
                ศึกไวรัสทางสัตวแพทย์ • Destructible Artillery & Quiz Battle
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {authUser && !authUser.isAnonymous ? (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/30 px-2.5 py-1.5">
                {authUser.photoURL && (
                  <img
                    src={authUser.photoURL}
                    alt="avatar"
                    className="h-6 w-6 rounded-full ring-1 ring-emerald-400/60"
                  />
                )}
                <div className="text-left">
                  <div className="max-w-[100px] truncate text-[11px] font-bold text-white">
                    {authUser.displayName || "Gmail"}
                  </div>
                  <div className="max-w-[100px] truncate text-[9px] text-emerald-300">
                    {authUser.email}
                  </div>
                </div>
                <button
                  onClick={() => signOutUser()}
                  className="rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:text-rose-400"
                  title="ออกจากระบบ"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={async () => {
                  setAuthError(null);
                  try {
                    await signInWithGoogle();
                  } catch (e) {
                    setAuthError(
                      e instanceof Error ? e.message : "Login ไม่สำเร็จ"
                    );
                  }
                }}
                className="flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-black text-slate-900 shadow-md transition active:scale-95"
              >
                <LogIn className="h-3.5 w-3.5 text-rose-500" /> Login Gmail
              </button>
            )}

            <button
              onClick={() => setCodexOpen(true)}
              className="flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-300 transition active:scale-95"
            >
              <BookOpen className="h-3.5 w-3.5" /> คัมภีร์
            </button>

            <button
              onClick={() => router.push("/ranking")}
              className="flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/10 px-3 py-2 text-xs font-bold text-cyan-300 transition active:scale-95"
            >
              <Trophy className="h-3.5 w-3.5" /> Ranking
            </button>
          </div>
        </header>

        {authError && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/60 px-4 py-2 text-xs font-semibold text-rose-200">
            ⚠️ {authError}
          </div>
        )}

        {/* Main 2-Column Game Setup */}
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Left Column (7 cols): Squad & Arena Picker */}
          <div className="space-y-4 lg:col-span-7">
            {/* Squad Card */}
            <section className="rounded-2xl border border-slate-800/90 bg-slate-900/75 p-4 backdrop-blur-md">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-cyan-400" />
                  <h2 className="text-sm font-black uppercase tracking-wider text-white">
                    จัดทีมไวรัสของคุณ
                  </h2>
                </div>
                <button
                  onClick={() => setUseCustomSquad((v) => !v)}
                  className={`rounded-xl px-3 py-1 text-xs font-bold transition ${
                    useCustomSquad
                      ? "bg-amber-400 text-slate-950"
                      : "border border-slate-700 bg-slate-800 text-cyan-300"
                  }`}
                >
                  {useCustomSquad ? "✓ โหมดจัดทีมเอง" : "🧬 จัดทีมเอง (12 ตัว)"}
                </button>
              </div>

              {/* Active 3-Virus Lineup Preview */}
              <div className="mb-3 grid grid-cols-3 gap-2">
                {activeVirusIds.map((vid, idx) => {
                  const v = VIRUSES.find((x) => x.id === vid) || VIRUSES[0];
                  return (
                    <div
                      key={`${vid}_${idx}`}
                      className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/80 p-2"
                    >
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-black text-slate-950 shadow-inner"
                        style={{ backgroundColor: v.color }}
                      >
                        {v.shortName.slice(0, 2).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-white">
                          {v.shortName}
                        </div>
                        <div className="text-[10px] text-amber-300">
                          {v.envelope === "enveloped"
                            ? "Enveloped"
                            : v.envelope === "naked"
                            ? "Naked"
                            : "Prion"}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {useCustomSquad ? (
                <div className="grid max-h-44 grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3">
                  {VIRUSES.map((v) => {
                    const picked = customIds.includes(v.id);
                    return (
                      <button
                        key={v.id}
                        onClick={() => toggleCustomVirus(v.id)}
                        className={`flex items-center justify-between rounded-xl border px-2.5 py-2 text-left text-xs transition ${
                          picked
                            ? "border-amber-400 bg-amber-950/45 text-white"
                            : "border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700"
                        }`}
                      >
                        <div className="flex items-center gap-1.5 truncate">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: v.color }}
                          />
                          <span className="truncate font-bold">
                            {v.shortName}
                          </span>
                        </div>
                        <span className="ml-1 shrink-0 rounded bg-slate-800 px-1 py-0.5 text-[9px] text-cyan-300">
                          {v.envelope === "enveloped"
                            ? "Env"
                            : v.envelope === "naked"
                            ? "Naked"
                            : "Prion"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="grid gap-2 sm:grid-cols-3">
                  {SQUAD_PRESETS.map((sq) => (
                    <button
                      key={sq.id}
                      onClick={() => setMySquad(sq.id)}
                      className={`rounded-xl border p-2.5 text-left transition ${
                        mySquad === sq.id
                          ? "border-cyan-400 bg-cyan-950/45 shadow-md shadow-cyan-500/10"
                          : "border-slate-800 bg-slate-950/60 hover:border-slate-700"
                      }`}
                    >
                      <div className="text-xs font-bold text-white">
                        {sq.nameThai}
                      </div>
                      <div className="mt-1 line-clamp-2 text-[10px] text-slate-400">
                        {sq.description}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* Visual Arena Picker */}
            <section className="rounded-2xl border border-slate-800/90 bg-slate-900/75 p-4 backdrop-blur-md">
              <div className="mb-2.5 flex items-center gap-2">
                <MapPin className="h-4 w-4 text-emerald-400" />
                <h2 className="text-sm font-black uppercase tracking-wider text-white">
                  เลือกสนามรบ (Destructible Map)
                </h2>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {MAP_THEMES.map((m) => {
                  const active = mapId === m.id;
                  return (
                    <button
                      key={m.id}
                      onClick={() => setMapId(m.id)}
                      className={`overflow-hidden rounded-xl border text-left transition ${
                        active
                          ? "border-emerald-400 ring-1 ring-emerald-400/50"
                          : "border-slate-800 hover:border-slate-700"
                      }`}
                    >
                      {/* Mini Visual Map Strip */}
                      <div
                        className="relative h-9 w-full"
                        style={{
                          background: `linear-gradient(to bottom, ${m.skyTop}, ${m.skyBottom})`,
                        }}
                      >
                        <div
                          className="absolute bottom-2 left-0 right-0 h-2.5 rounded-t-full opacity-90"
                          style={{ backgroundColor: m.terrainTop }}
                        />
                        <div
                          className="absolute bottom-0 left-0 right-0 h-2 opacity-80"
                          style={{ backgroundColor: m.hazardColor }}
                        />
                      </div>
                      <div className="bg-slate-950/85 p-2.5">
                        <div className="text-xs font-bold text-white">
                          {m.nameThai}
                        </div>
                        <div className="mt-0.5 text-[10px] text-slate-400">
                          {m.chapter} • บ่อ: {m.hazardName}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right Column (5 cols): Player Name & Battle Mode Launcher */}
          <div className="flex flex-col justify-between space-y-4 rounded-2xl border border-cyan-500/25 bg-slate-900/80 p-4 shadow-2xl backdrop-blur-md lg:col-span-5">
            <div className="space-y-4">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  ชื่อนักไวรัสวิทยา (Display Name)
                </label>
                <input
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  maxLength={20}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm font-bold text-white outline-none focus:border-cyan-400"
                />
              </div>

              {/* 3-Tab Mode Switcher */}
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                  เลือกโหมดการเล่น
                </label>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5 rounded-xl bg-slate-950 p-1">
                  {(
                    [
                      { id: "solo", label: "Solo Bot", icon: Swords },
                      { id: "hotseat", label: "2P จอเดียว", icon: Users },
                      { id: "online", label: "Online 2-8", icon: Globe },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setPlayTab(t.id)}
                      className={`flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-bold transition ${
                        playTab === t.id
                          ? "bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 shadow"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      <t.icon className="h-3.5 w-3.5" /> {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Mode Details */}
              {playTab === "solo" && (
                <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                    <Sparkles className="h-4 w-4" /> ฝึกซ้อมสู้กับ Bot AI อัจฉริยะ
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Bot จะเลือกใช้อาวุธตามชนิด Enveloped / Naked ของทีมคุณ และหลบเลี่ยงสถานะ Latency
                  </p>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-rose-300">
                      ทีมคู่แข่ง (Bot AI)
                    </label>
                    <select
                      value={enemySquad}
                      onChange={(e) => setEnemySquad(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-white outline-none"
                    >
                      {SQUAD_PRESETS.map((sq) => (
                        <option key={sq.id} value={sq.id}>
                          {sq.nameThai}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    onClick={() => startLocalGame("solo")}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 py-3.5 text-base font-black text-slate-950 shadow-lg shadow-cyan-500/25 transition active:scale-95"
                  >
                    <Play className="h-5 w-5 fill-current" /> เริ่มสู้ Bot AI!
                  </button>
                </div>
              )}

              {playTab === "hotseat" && (
                <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                    <Users className="h-4 w-4" /> เล่น 2 คนผลัดกันยิงบนเครื่องเดียว
                  </div>
                  <p className="text-[11px] text-slate-400">
                    เหมาะสำหรับนั่งเล่นข้างกันกับเพื่อน หรือเปิดแข่งกันหน้าชั้นเรียนโดยไม่ต้องใช้อินเทอร์เน็ต
                  </p>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-rose-300">
                      ทีมผู้เล่นที่ 2 (Team B)
                    </label>
                    <select
                      value={enemySquad}
                      onChange={(e) => setEnemySquad(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-white outline-none"
                    >
                      {SQUAD_PRESETS.map((sq) => (
                        <option key={sq.id} value={sq.id}>
                          {sq.nameThai}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    onClick={() => startLocalGame("hotseat")}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-3.5 text-base font-black text-slate-950 shadow-lg shadow-amber-500/20 transition active:scale-95"
                  >
                    <Play className="h-5 w-5 fill-current" /> เริ่มโหมด 2 คน!
                  </button>
                </div>
              )}

              {playTab === "online" && (
                <div className="space-y-3 rounded-xl border border-indigo-500/30 bg-indigo-950/25 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-indigo-300">
                      <Globe className="h-4 w-4" /> ห้องออนไลน์ (2–8 คน)
                    </span>
                    {isFirebaseConfigured && (
                      <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[9px] font-bold text-emerald-300">
                        ● Online Ready
                      </span>
                    )}
                  </div>

                  {waitingRoom ? (
                    <div className="space-y-2.5 text-center">
                      <div className="text-xs text-slate-300">
                        รหัสห้อง (สูงสุด {waitingRoom.maxPlayers} คน):
                      </div>
                      <div className="flex items-center justify-center gap-2">
                        <span className="rounded-xl bg-slate-950 px-4 py-1.5 text-2xl font-black tracking-widest text-cyan-400">
                          {waitingRoom.code}
                        </span>
                        <button
                          onClick={() => {
                            navigator.clipboard?.writeText(waitingRoom.code);
                            setCopied(true);
                            setTimeout(() => setCopied(false), 1500);
                          }}
                          className="rounded-xl bg-slate-800 p-2 text-slate-200"
                        >
                          {copied ? (
                            <Check className="h-4 w-4 text-emerald-400" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 text-left">
                        {Object.values(waitingRoom.players || {})
                          .sort((a, b) => a.slot - b.slot)
                          .map((p) => (
                            <div
                              key={p.uid}
                              className="flex items-center justify-between rounded-lg bg-slate-950/80 px-2.5 py-1.5 text-[11px]"
                            >
                              <span className="truncate font-bold text-white">
                                #{p.slot + 1} {p.name}
                              </span>
                              {p.slot === 0 && (
                                <span className="rounded bg-amber-500/20 px-1 text-[9px] text-amber-300">
                                  Host
                                </span>
                              )}
                            </div>
                          ))}
                      </div>

                      {myOnlineSlot === 0 ? (
                        <button
                          disabled={
                            Object.keys(waitingRoom.players || {}).length < 2
                          }
                          onClick={() => startOnlineRoom(waitingRoom.code)}
                          className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-black text-slate-950 active:scale-95 disabled:opacity-40"
                        >
                          เริ่มเกมเลย! (
                          {Object.keys(waitingRoom.players || {}).length}/
                          {waitingRoom.maxPlayers} คน)
                        </button>
                      ) : (
                        <div className="animate-pulse text-xs text-indigo-300">
                          รอ Host กดเริ่มเกม... (
                          {Object.keys(waitingRoom.players || {}).length}/
                          {waitingRoom.maxPlayers} คน)
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-[11px] text-slate-300">
                        <span>จำนวนผู้เล่นสูงสุด:</span>
                        <div className="flex gap-1">
                          {[2, 4, 6, 8].map((n) => (
                            <button
                              key={n}
                              onClick={() => setMaxPlayers(n)}
                              className={`rounded-lg px-2 py-0.5 font-bold ${
                                maxPlayers === n
                                  ? "bg-indigo-500 text-white"
                                  : "bg-slate-800 text-slate-300"
                              }`}
                            >
                              {n} คน
                            </button>
                          ))}
                        </div>
                      </div>
                      <button
                        onClick={handleCreateRoom}
                        className="w-full rounded-xl bg-indigo-500 py-2.5 text-xs font-black text-white shadow active:scale-95"
                      >
                        สร้างห้องใหม่ ({maxPlayers} คน)
                      </button>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          placeholder="กรอกรหัส 4 ตัว"
                          value={roomInput}
                          onChange={(e) =>
                            setRoomInput(e.target.value.toUpperCase())
                          }
                          maxLength={4}
                          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-center text-xs font-bold uppercase tracking-widest text-white outline-none"
                        />
                        <button
                          onClick={handleJoinRoom}
                          className="shrink-0 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-black text-slate-950 active:scale-95"
                        >
                          เข้าห้อง
                        </button>
                      </div>
                    </div>
                  )}

                  {onlineError && (
                    <p className="text-xs font-semibold text-rose-400">
                      {onlineError}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Mobile Tip */}
            <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 text-[11px] text-slate-400">
              <Smartphone className="h-4 w-4 shrink-0 text-cyan-400" />
              <span>
                รองรับมือถือทั้ง<strong>แนวตั้ง (Portrait)</strong> และ<strong>แนวนอน (Landscape)</strong> — เก็บกล่อง{" "}
                <strong className="text-emerald-400">[?]</strong> เพื่อปลดล็อกอาวุธลับ!
              </span>
            </div>
          </div>
        </div>
      </div>

      {codexOpen && <CodexModal onClose={() => setCodexOpen(false)} />}
    </main>
  );
}
