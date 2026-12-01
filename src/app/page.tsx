"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SQUAD_PRESETS, VIRUSES } from "@/data/viruses";
import { MAP_THEMES } from "@/data/maps";
import {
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
  Copy,
  Check,
  LogIn,
  LogOut,
  Play,
} from "lucide-react";

type PlayTab = "solo" | "hotseat" | "online";

export default function HomePage() {
  const router = useRouter();
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [playerName, setPlayerName] = useState("VetStudent");

  const [mySquad, setMySquad] = useState(SQUAD_PRESETS[0].id);
  const [useCustomSquad, setUseCustomSquad] = useState(false);
  const [customIds, setCustomIds] = useState<string[]>([
    "cpv2",
    "rabies",
    "prion_bse",
  ]);
  const [enemySquad, setEnemySquad] = useState(SQUAD_PRESETS[1].id);
  const [mapId, setMapId] = useState(MAP_THEMES[0].id);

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

  return (
    <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-950/50 via-[#090d16] to-[#090d16] px-3 py-4 sm:px-6 sm:py-6">
      <div className="mx-auto max-w-4xl space-y-4">
        {/* Top Bar (Colorful & Essential Only) */}
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-500/25 bg-slate-900/80 px-4 py-3 shadow-lg backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950 shadow-md shadow-cyan-500/25">
              <Biohazard className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight text-white">
                VetViro <span className="text-cyan-400">Worms</span>
              </h1>
              <p className="text-[11px] text-slate-400">
                วิชาไวรัสทางสัตวแพทย์ (2201 321)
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
                    className="h-5 w-5 rounded-full"
                  />
                )}
                <span className="max-w-[90px] truncate text-xs font-bold text-white">
                  {authUser.displayName || "Gmail"}
                </span>
                <button
                  onClick={() => signOutUser()}
                  className="text-slate-300 hover:text-rose-400"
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
                className="flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-black text-slate-900 shadow active:scale-95"
              >
                <LogIn className="h-3.5 w-3.5 text-rose-500" /> Login Gmail
              </button>
            )}

            <button
              onClick={() => setCodexOpen(true)}
              className="flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-xs font-bold text-amber-300 active:scale-95"
            >
              <BookOpen className="h-3.5 w-3.5" /> คัมภีร์
            </button>

            <button
              onClick={() => router.push("/ranking")}
              className="flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-3 py-2 text-xs font-bold text-cyan-300 active:scale-95"
            >
              <Trophy className="h-3.5 w-3.5" /> อันดับ
            </button>
          </div>
        </header>

        {authError && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/60 px-4 py-2 text-xs text-rose-200">
            {authError}
          </div>
        )}

        {/* Main 2-Column Essential Setup */}
        <div className="grid gap-4 md:grid-cols-2">
          {/* Left: Squad & Arena */}
          <section className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold text-cyan-300">
                  1. เลือกทีมไวรัสของคุณ
                </span>
                <button
                  onClick={() => setUseCustomSquad((v) => !v)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                    useCustomSquad
                      ? "bg-amber-400 text-slate-950"
                      : "bg-slate-800 text-cyan-300"
                  }`}
                >
                  {useCustomSquad ? "✓ จัดทีมเอง" : "🧬 จัดทีมเอง"}
                </button>
              </div>

              {useCustomSquad ? (
                <div className="grid max-h-44 grid-cols-2 gap-1.5 overflow-y-auto pr-1">
                  {VIRUSES.map((v) => {
                    const picked = customIds.includes(v.id);
                    return (
                      <button
                        key={v.id}
                        onClick={() => toggleCustomVirus(v.id)}
                        className={`flex items-center justify-between rounded-xl border px-2.5 py-2 text-left text-xs ${
                          picked
                            ? "border-amber-400 bg-amber-950/50 text-white"
                            : "border-slate-800 bg-slate-950/60 text-slate-300"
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
                        <span className="text-[9px] text-cyan-300">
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
                <div className="space-y-1.5">
                  {SQUAD_PRESETS.map((sq) => (
                    <button
                      key={sq.id}
                      onClick={() => setMySquad(sq.id)}
                      className={`w-full rounded-xl border px-3 py-2.5 text-left transition ${
                        mySquad === sq.id
                          ? "border-cyan-400 bg-cyan-950/50 text-white"
                          : "border-slate-800 bg-slate-950/60 text-slate-300"
                      }`}
                    >
                      <div className="text-xs font-bold">{sq.nameThai}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <span className="text-xs font-bold text-emerald-300">
                2. เลือกสนามรบ
              </span>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {MAP_THEMES.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setMapId(m.id)}
                    className={`overflow-hidden rounded-xl border text-left transition ${
                      mapId === m.id
                        ? "border-emerald-400 ring-1 ring-emerald-400/50"
                        : "border-slate-800"
                    }`}
                  >
                    <div
                      className="relative h-7 w-full"
                      style={{
                        background: `linear-gradient(to bottom, ${m.skyTop}, ${m.skyBottom})`,
                      }}
                    >
                      <div
                        className="absolute bottom-1.5 left-0 right-0 h-2 rounded-t-full opacity-90"
                        style={{ backgroundColor: m.terrainTop }}
                      />
                      <div
                        className="absolute bottom-0 left-0 right-0 h-1.5 opacity-85"
                        style={{ backgroundColor: m.hazardColor }}
                      />
                    </div>
                    <div className="bg-slate-950/85 px-2.5 py-2 text-xs font-bold text-white">
                      {m.nameThai}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Right: Name, Mode & Start */}
          <section className="flex flex-col justify-between space-y-4 rounded-2xl border border-cyan-500/20 bg-slate-900/80 p-4">
            <div className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-slate-300">
                  ชื่อผู้เล่น
                </label>
                <input
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  maxLength={20}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm font-bold text-white outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-cyan-300">
                  3. โหมดการเล่น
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

              {playTab !== "online" ? (
                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-bold text-rose-300">
                      ทีมคู่แข่ง
                    </label>
                    <select
                      value={enemySquad}
                      onChange={(e) => setEnemySquad(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs font-semibold text-white outline-none"
                    >
                      {SQUAD_PRESETS.map((sq) => (
                        <option key={sq.id} value={sq.id}>
                          {sq.nameThai}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    onClick={() =>
                      startLocalGame(playTab === "solo" ? "solo" : "hotseat")
                    }
                    className={`flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-base font-black text-slate-950 shadow-lg active:scale-95 ${
                      playTab === "solo"
                        ? "bg-gradient-to-r from-cyan-500 to-emerald-500 shadow-cyan-500/20"
                        : "bg-gradient-to-r from-amber-400 to-orange-500 shadow-amber-500/20"
                    }`}
                  >
                    <Play className="h-5 w-5 fill-current" />
                    {playTab === "solo" ? "เริ่มสู้ Bot AI!" : "เริ่มเล่น 2 คน!"}
                  </button>
                </div>
              ) : waitingRoom ? (
                <div className="space-y-2.5 rounded-xl border border-indigo-500/30 bg-indigo-950/25 p-3 text-center">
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
                            <span className="text-[9px] text-amber-300">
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
                      className="w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-black text-slate-950 disabled:opacity-40"
                    >
                      เริ่มเกม! ({Object.keys(waitingRoom.players || {}).length}
                      /{waitingRoom.maxPlayers})
                    </button>
                  ) : (
                    <div className="animate-pulse text-xs text-indigo-300">
                      รอ Host กดเริ่มเกม...
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-2.5 rounded-xl border border-indigo-500/30 bg-indigo-950/25 p-3">
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span>จำนวนคน:</span>
                    <div className="flex gap-1">
                      {[2, 4, 6, 8].map((n) => (
                        <button
                          key={n}
                          onClick={() => setMaxPlayers(n)}
                          className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                            maxPlayers === n
                              ? "bg-indigo-500 text-white"
                              : "bg-slate-800 text-slate-300"
                          }`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button
                    onClick={handleCreateRoom}
                    className="w-full rounded-xl bg-indigo-500 py-2.5 text-sm font-black text-white active:scale-95"
                  >
                    สร้างห้องใหม่ ({maxPlayers} คน)
                  </button>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="รหัส 4 ตัว"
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
                  {onlineError && (
                    <p className="text-xs text-rose-400">{onlineError}</p>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>

      {codexOpen && <CodexModal onClose={() => setCodexOpen(false)} />}
    </main>
  );
}
