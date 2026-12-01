"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { fetchLeaderboard, LeaderboardEntry } from "@/lib/multiplayer";
import { subscribeAuth } from "@/lib/firebase";
import type { User } from "firebase/auth";
import {
  ArrowLeft,
  Trophy,
  Medal,
  RefreshCw,
  Brain,
  Swords,
  Globe,
} from "lucide-react";

export default function RankingPage() {
  const router = useRouter();
  const [rows, setRows] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [modeFilter, setModeFilter] = useState<"all" | "online" | "solo">("all");
  const [sortBy, setSortBy] = useState<"score" | "quiz">("score");
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [savedName, setSavedName] = useState("");

  const loadData = async () => {
    setLoading(true);
    const data = await fetchLeaderboard(50);
    setRows(data);
    setLoading(false);
  };

  useEffect(() => {
    setSavedName(localStorage.getItem("vetviro_name") || "");
    const unsub = subscribeAuth((u) => setAuthUser(u));
    loadData();
    return () => unsub();
  }, []);

  const filtered = rows
    .filter((r) => (modeFilter === "all" ? true : r.mode === modeFilter))
    .sort((a, b) =>
      sortBy === "quiz"
        ? (b.quizCorrect || 0) - (a.quizCorrect || 0) || b.score - a.score
        : b.score - a.score
    );

  const top3 = filtered.slice(0, 3);

  const isMe = (row: LeaderboardEntry) =>
    (authUser && row.uid && row.uid === authUser.uid) ||
    (savedName && row.playerName === savedName);

  return (
    <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-950/30 via-[#090d16] to-[#090d16] px-4 py-5">
      <div className="mx-auto max-w-3xl space-y-4">
        {/* Header */}
        <header className="flex items-center justify-between rounded-2xl border border-amber-400/30 bg-slate-900/80 px-4 py-3 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push("/")}
              className="rounded-xl bg-slate-800 p-2 text-slate-200 active:scale-95"
              title="กลับหน้าหลัก"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <h1 className="flex items-center gap-2 text-lg font-black text-white sm:text-xl">
                <Trophy className="h-5 w-5 text-amber-400" /> ทำเนียบอันดับ (Ranking)
              </h1>
              <p className="text-[11px] text-slate-400">
                อันดับคะแนนและสถิติการตอบ Quiz วิชาไวรัสทางสัตวแพทย์
              </p>
            </div>
          </div>
          <button
            onClick={loadData}
            disabled={loading}
            className="flex items-center gap-1.5 rounded-xl bg-slate-800 px-3 py-2 text-xs font-bold text-cyan-300 active:scale-95 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">รีเฟรช</span>
          </button>
        </header>

        {/* Filters & Sort */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1.5">
            {(
              [
                { id: "all", label: "ทั้งหมด", icon: Trophy },
                { id: "online", label: "Online", icon: Globe },
                { id: "solo", label: "Solo Bot", icon: Swords },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setModeFilter(tab.id)}
                className={`flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  modeFilter === tab.id
                    ? "bg-amber-400 text-slate-950"
                    : "bg-slate-900 text-slate-300 border border-slate-800"
                }`}
              >
                <tab.icon className="h-3.5 w-3.5" /> {tab.label}
              </button>
            ))}
          </div>

          <div className="flex gap-1.5">
            <button
              onClick={() => setSortBy("score")}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                sortBy === "score"
                  ? "bg-cyan-500 text-slate-950"
                  : "border border-slate-800 bg-slate-900 text-slate-300"
              }`}
            >
              เรียงตาม Score
            </button>
            <button
              onClick={() => setSortBy("quiz")}
              className={`flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold ${
                sortBy === "quiz"
                  ? "bg-emerald-500 text-slate-950"
                  : "border border-slate-800 bg-slate-900 text-slate-300"
              }`}
            >
              <Brain className="h-3.5 w-3.5" /> เทพ Quiz
            </button>
          </div>
        </div>

        {/* Top 3 Podium */}
        {!loading && top3.length > 0 && (
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {top3.map((p, i) => {
              const medals = [
                {
                  border: "border-amber-400/70 bg-amber-950/30",
                  badge: "🥇 #1",
                  text: "text-amber-300",
                },
                {
                  border: "border-slate-400/50 bg-slate-900/80",
                  badge: "🥈 #2",
                  text: "text-slate-200",
                },
                {
                  border: "border-orange-500/50 bg-orange-950/20",
                  badge: "🥉 #3",
                  text: "text-orange-300",
                },
              ][i];
              return (
                <div
                  key={p.id || i}
                  className={`flex flex-col items-center rounded-2xl border p-3 text-center ${medals.border}`}
                >
                  <span className={`text-xs font-black ${medals.text}`}>
                    {medals.badge}
                  </span>
                  {p.photoURL ? (
                    <img
                      src={p.photoURL}
                      alt={p.playerName}
                      className="mt-2 h-11 w-11 rounded-full border-2 border-white/20 object-cover"
                    />
                  ) : (
                    <div className="mt-2 flex h-11 w-11 items-center justify-center rounded-full bg-slate-800 text-sm font-black text-cyan-300">
                      {p.playerName.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div className="mt-1.5 w-full truncate text-xs font-bold text-white">
                    {p.playerName}
                  </div>
                  <div className="text-sm font-black text-cyan-400">
                    {p.score} pts
                  </div>
                  <div className="text-[10px] text-emerald-300">
                    Quiz ถูก {p.quizCorrect || 0} ข้อ
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Full Ranking Table */}
        <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
          {loading ? (
            <div className="py-12 text-center text-xs text-slate-400">
              กำลังโหลดอันดับจาก Firebase...
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              ยังไม่มีข้อมูลอันดับในหมวดนี้ ลองเล่นสัก 1 แมตช์เลย!
            </div>
          ) : (
            <div className="divide-y divide-slate-800/80">
              {filtered.map((row, idx) => (
                <div
                  key={row.id || idx}
                  className={`flex items-center justify-between px-4 py-2.5 text-xs ${
                    isMe(row) ? "bg-cyan-950/35" : ""
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-7 text-center font-black text-amber-400">
                      {idx < 3 ? (
                        <Medal className="mx-auto h-4 w-4" />
                      ) : (
                        `#${idx + 1}`
                      )}
                    </span>
                    {row.photoURL ? (
                      <img
                        src={row.photoURL}
                        alt={row.playerName}
                        className="h-7 w-7 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-800 text-[11px] font-bold text-slate-300">
                        {row.playerName.slice(0, 1).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-1.5 font-bold text-white">
                        <span>{row.playerName}</span>
                        {isMe(row) && (
                          <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[9px] text-cyan-300">
                            คุณ
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] uppercase text-slate-400">
                        {row.mode} • ชนะ {row.wins || 0}
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="font-black text-cyan-400">
                      {row.score} pts
                    </div>
                    <div className="text-[10px] text-emerald-300">
                      Quiz: {row.quizCorrect || 0} ข้อ
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
