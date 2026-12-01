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
  subscribeRoom,
  fetchLeaderboard,
  LeaderboardEntry,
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
} from "lucide-react";

export default function HomePage() {
  const router = useRouter();
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [playerName, setPlayerName] = useState("VetStudent");
  const [mySquad, setMySquad] = useState(SQUAD_PRESETS[0].id);
  const [useCustomSquad, setUseCustomSquad] = useState(false);
  const [customIds, setCustomIds] = useState<string[]>(["cpv2", "rabies", "prion_bse"]);
  const [enemySquad, setEnemySquad] = useState(SQUAD_PRESETS[1].id);
  const [mapId, setMapId] = useState(MAP_THEMES[0].id);

  // Online modal / state
  const [roomInput, setRoomInput] = useState("");
  const [waitingRoomCode, setWaitingRoomCode] = useState<string | null>(null);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Modals
  const [codexOpen, setCodexOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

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
    if (!waitingRoomCode) return;
    const unsub = subscribeRoom(waitingRoomCode, (room) => {
      if (room && room.status === "playing" && room.guestId) {
        router.push(
          `/play?mode=online&team=0&room=${room.code}&s0=${room.hostSquadId}&s1=${room.guestSquadId}&map=${room.mapId}&seed=${room.seed}&name=${encodeURIComponent(
            playerName
          )}`
        );
      }
    });
    return () => unsub();
  }, [waitingRoomCode, router, playerName]);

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
      const room = await createOnlineRoom(playerName, mySquad, mapId);
      setWaitingRoomCode(room.code);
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
      const room = await joinOnlineRoom(roomInput, playerName, mySquad);
      router.push(
        `/play?mode=online&team=1&room=${room.code}&s0=${room.hostSquadId}&s1=${room.guestSquadId}&map=${room.mapId}&seed=${room.seed}&name=${encodeURIComponent(
          playerName
        )}`
      );
    } catch (err) {
      setOnlineError(
        err instanceof Error ? err.message : "ไม่สามารถเข้าห้องได้"
      );
    }
  };

  const openLeaderboard = async () => {
    setLeaderboardOpen(true);
    const rows = await fetchLeaderboard();
    setLeaderboard(rows);
  };

  return (
    <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-950/50 via-[#090d16] to-[#090d16] px-4 py-6">
      <div className="mx-auto max-w-4xl space-y-5">
        {/* Hero Header */}
        <header className="flex flex-col items-center justify-between gap-4 rounded-3xl border border-cyan-500/20 bg-slate-900/70 p-5 backdrop-blur-md sm:flex-row">
          <div className="flex items-center gap-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/25">
              <Biohazard className="h-8 w-8" />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
                VetViro <span className="text-cyan-400">Worms</span>
              </h1>
              <p className="text-xs text-slate-300 sm:text-sm">
                ศึกไวรัสทางสัตวแพทย์ (2201 321) • Mobile-First Artillery
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            {authUser && !authUser.isAnonymous ? (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/30 px-2.5 py-1.5">
                {authUser.photoURL && (
                  <img
                    src={authUser.photoURL}
                    alt="avatar"
                    className="h-6 w-6 rounded-full"
                  />
                )}
                <div className="text-left">
                  <div className="max-w-[110px] truncate text-[11px] font-bold text-white">
                    {authUser.displayName || "Gmail User"}
                  </div>
                  <div className="max-w-[110px] truncate text-[9px] text-emerald-300">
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
                className="flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-black text-slate-900 shadow active:scale-95"
              >
                <LogIn className="h-4 w-4 text-rose-500" /> Login ด้วย Gmail
              </button>
            )}
            <button
              onClick={() => setCodexOpen(true)}
              className="flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/10 px-3.5 py-2 text-xs font-bold text-amber-300 active:scale-95"
            >
              <BookOpen className="h-4 w-4" /> คัมภีร์ไวรัส 15 บท
            </button>
            <button
              onClick={openLeaderboard}
              className="flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/10 px-3.5 py-2 text-xs font-bold text-cyan-300 active:scale-95"
            >
              <Trophy className="h-4 w-4" /> อันดับ
            </button>
          </div>
        </header>
        {authError && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/60 px-4 py-2 text-xs font-semibold text-rose-200">
            ⚠️ {authError} (ตรวจสอบว่าเปิด Google Sign-In ใน Firebase Console แล้ว)
          </div>
        )}

        {/* Setup Grid */}
        <div className="grid gap-4 md:grid-cols-2">
          {/* Left: Player & Squad Selection */}
          <section className="space-y-4 rounded-3xl border border-slate-800 bg-slate-900/70 p-5">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
                ชื่อผู้เล่น (สำหรับบันทึกคะแนน)
              </label>
              <input
                type="text"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                maxLength={20}
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm font-semibold text-white outline-none focus:border-cyan-400"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                  เลือกทีมไวรัสของคุณ (Team A)
                </label>
                <button
                  onClick={() => setUseCustomSquad((v) => !v)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                    useCustomSquad
                      ? "bg-amber-400 text-slate-950"
                      : "bg-slate-800 text-cyan-300"
                  }`}
                >
                  {useCustomSquad ? "✓ จัดทีมเอง (3 ตัว)" : "🧬 จัดทีมเอง"}
                </button>
              </div>

              {useCustomSquad ? (
                <div className="mt-2 space-y-2">
                  <div className="text-[11px] text-amber-300">
                    เลือกไวรัส 3 ตัว ({customIds.length}/3):{" "}
                    {customIds
                      .map((id) => VIRUSES.find((v) => v.id === id)?.shortName)
                      .join(", ")}
                  </div>
                  <div className="grid max-h-48 grid-cols-2 gap-1.5 overflow-y-auto pr-1">
                    {VIRUSES.map((v) => {
                      const picked = customIds.includes(v.id);
                      return (
                        <button
                          key={v.id}
                          onClick={() => toggleCustomVirus(v.id)}
                          className={`flex items-center justify-between rounded-xl border px-2.5 py-2 text-left text-xs transition ${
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
                </div>
              ) : (
                <div className="mt-2 space-y-2">
                  {SQUAD_PRESETS.map((sq) => (
                    <button
                      key={sq.id}
                      onClick={() => setMySquad(sq.id)}
                      className={`w-full rounded-xl border p-3 text-left transition ${
                        mySquad === sq.id
                          ? "border-cyan-400 bg-cyan-950/50"
                          : "border-slate-800 bg-slate-950/60 hover:border-slate-700"
                      }`}
                    >
                      <div className="text-sm font-bold text-white">
                        {sq.nameThai}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-400">
                        {sq.description}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-rose-300">
                เลือกทีมคู่แข่ง (Team B - Solo/Hotseat)
              </label>
              <select
                value={enemySquad}
                onChange={(e) => setEnemySquad(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm font-semibold text-white outline-none"
              >
                {SQUAD_PRESETS.map((sq) => (
                  <option key={sq.id} value={sq.id}>
                    {sq.nameThai}
                  </option>
                ))}
              </select>
            </div>
          </section>

          {/* Right: Map & Game Modes */}
          <section className="flex flex-col justify-between space-y-4 rounded-3xl border border-slate-800 bg-slate-900/70 p-5">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                เลือกสนามรบ (Destructible Arena)
              </label>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {MAP_THEMES.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setMapId(m.id)}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      mapId === m.id
                        ? "border-emerald-400 bg-emerald-950/40"
                        : "border-slate-800 bg-slate-950/60 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: m.terrainTop }}
                      />
                      <span className="text-xs font-bold text-white">
                        {m.nameThai}
                      </span>
                    </div>
                    <div className="mt-1 text-[10px] text-slate-400">
                      {m.chapter} • บ่อ: {m.hazardName}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Play Buttons */}
            <div className="space-y-2.5">
              <button
                onClick={() => startLocalGame("solo")}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-500 to-emerald-500 py-3.5 text-base font-black text-slate-950 shadow-lg shadow-cyan-500/20 active:scale-95"
              >
                <Swords className="h-5 w-5" /> เล่นคนเดียว vs Bot AI
              </button>

              <button
                onClick={() => startLocalGame("hotseat")}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-800 py-3 text-sm font-bold text-white active:scale-95"
              >
                <Users className="h-4 w-4 text-amber-300" /> เล่น 2 คนเครื่องเดียวกัน (Hotseat)
              </button>

              {/* Online Firebase PvP */}
              <div className="rounded-2xl border border-indigo-500/30 bg-indigo-950/25 p-3.5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-indigo-300">
                    <Globe className="h-4 w-4" /> ออนไลน์กับเพื่อน (Firebase)
                  </span>
                  {!isFirebaseConfigured && (
                    <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                      ต้องใส่ .env Firebase
                    </span>
                  )}
                </div>

                {waitingRoomCode ? (
                  <div className="space-y-2 text-center">
                    <div className="text-xs text-slate-300">
                      ส่งรหัสห้องนี้ให้เพื่อนเข้าร่วม:
                    </div>
                    <div className="flex items-center justify-center gap-2">
                      <span className="rounded-xl bg-slate-950 px-4 py-2 text-2xl font-black tracking-widest text-cyan-400">
                        {waitingRoomCode}
                      </span>
                      <button
                        onClick={() => {
                          navigator.clipboard?.writeText(waitingRoomCode);
                          setCopied(true);
                          setTimeout(() => setCopied(false), 1500);
                        }}
                        className="rounded-xl bg-slate-800 p-2.5 text-slate-200"
                      >
                        {copied ? (
                          <Check className="h-5 w-5 text-emerald-400" />
                        ) : (
                          <Copy className="h-5 w-5" />
                        )}
                      </button>
                    </div>
                    <div className="animate-pulse text-xs text-indigo-300">
                      กำลังรอเพื่อนเข้าร่วมห้อง...
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <button
                      onClick={handleCreateRoom}
                      className="flex-1 rounded-xl bg-indigo-500 px-3 py-2 text-xs font-black text-white active:scale-95"
                    >
                      สร้างห้องใหม่
                    </button>
                    <div className="flex flex-1 gap-1.5">
                      <input
                        type="text"
                        placeholder="รหัส 4 ตัว"
                        value={roomInput}
                        onChange={(e) =>
                          setRoomInput(e.target.value.toUpperCase())
                        }
                        maxLength={4}
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-2 text-center text-xs font-bold uppercase tracking-widest text-white outline-none"
                      />
                      <button
                        onClick={handleJoinRoom}
                        className="shrink-0 rounded-xl bg-cyan-500 px-3 py-2 text-xs font-black text-slate-950 active:scale-95"
                      >
                        เข้าห้อง
                      </button>
                    </div>
                  </div>
                )}

                {onlineError && (
                  <p className="mt-2 text-xs font-semibold text-rose-400">
                    {onlineError}
                  </p>
                )}
              </div>
            </div>
          </section>
        </div>

        {/* Mobile Tip Footer */}
        <footer className="flex items-center justify-center gap-2 text-center text-xs text-slate-400">
          <Smartphone className="h-4 w-4 text-cyan-400" />
          <span>
            แนะนำให้หมุนจอมือถือเป็น<strong>แนวนอน (Landscape)</strong> และลากนิ้วจากตัวไวรัสเพื่อเล็งยิงได้เลย!
          </span>
        </footer>
      </div>

      {codexOpen && <CodexModal onClose={() => setCodexOpen(false)} />}

      {leaderboardOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
          <div className="w-full max-w-md rounded-2xl border border-cyan-500/30 bg-slate-900 p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-black text-white">
                <Trophy className="h-5 w-5 text-amber-400" /> ทำเนียบนักไวรัสวิทยา
              </h2>
              <button
                onClick={() => setLeaderboardOpen(false)}
                className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-bold text-slate-300"
              >
                ปิด
              </button>
            </div>
            <div className="max-h-72 space-y-2 overflow-y-auto">
              {leaderboard.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-400">
                  ยังไม่มีสถิติการเล่น ลองเล่นสัก 1 แมตช์เลย!
                </p>
              ) : (
                leaderboard.map((row, idx) => (
                  <div
                    key={row.id || idx}
                    className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-black text-amber-400">
                        #{idx + 1}
                      </span>
                      <span className="font-bold text-white">
                        {row.playerName}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-slate-300">
                      <span>Quiz: {row.quizCorrect}</span>
                      <span className="font-black text-cyan-400">
                        {row.score} pts
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
