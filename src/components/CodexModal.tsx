"use client";

import React, { useState } from "react";
import { VIRUSES } from "@/data/viruses";
import { WEAPONS } from "@/data/weapons";
import { X, ShieldAlert, Crosshair } from "lucide-react";

interface CodexModalProps {
  onClose: () => void;
}

export default function CodexModal({ onClose }: CodexModalProps) {
  const [tab, setTab] = useState<"viruses" | "weapons">("viruses");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3 backdrop-blur-md">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col rounded-2xl border border-cyan-500/30 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <div>
            <h2 className="text-base font-black text-white sm:text-lg">
              คัมภีร์ไวรัสทางสัตวแพทย์ (2201 321)
            </h2>
            <p className="text-xs text-slate-400">
              สรุปจุดอ่อน-จุดแข็งจากเอกสารประกอบการสอนทั้ง 15 บท
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl bg-slate-800 p-2 text-slate-300 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex gap-2 border-b border-slate-800 px-4 py-2">
          <button
            onClick={() => setTab("viruses")}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold ${
              tab === "viruses"
                ? "bg-cyan-500 text-slate-950"
                : "bg-slate-800 text-slate-300"
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5" /> ตัวละครไวรัส ({VIRUSES.length})
          </button>
          <button
            onClick={() => setTab("weapons")}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold ${
              tab === "weapons"
                ? "bg-amber-400 text-slate-950"
                : "bg-slate-800 text-slate-300"
            }`}
          >
            <Crosshair className="h-3.5 w-3.5" /> อาวุธและไอเทม ({WEAPONS.length})
          </button>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
          {tab === "viruses"
            ? VIRUSES.map((v) => (
                <div
                  key={v.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/60 p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-block h-3.5 w-3.5 rounded-full"
                        style={{ backgroundColor: v.color }}
                      />
                      <span className="text-sm font-bold text-white">
                        {v.name}
                      </span>
                    </div>
                    <div className="flex gap-1.5 text-[10px] font-bold">
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-cyan-300">
                        {v.chapter}
                      </span>
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-amber-300">
                        {v.envelope.toUpperCase()}
                      </span>
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-emerald-300">
                        {v.genome}
                      </span>
                    </div>
                  </div>
                  <div className="mt-1.5 text-xs text-slate-300">
                    <strong className="text-slate-200">โฮสต์ / โรค:</strong>{" "}
                    {v.host} — {v.disease}
                  </div>
                  <div className="mt-1 text-xs text-amber-200/90">
                    <strong>ความสามารถในเกม:</strong> {v.specialTrait}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">{v.loreThai}</p>
                </div>
              ))
            : WEAPONS.map((w) => (
                <div
                  key={w.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/60 p-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{w.icon}</span>
                      <span className="text-sm font-bold text-white">
                        {w.nameThai}
                      </span>
                    </div>
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-cyan-300">
                      {w.chapter}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-300">
                    {w.descriptionThai}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-2 text-[10px] font-bold">
                    <span className="rounded bg-emerald-950/80 px-2 py-0.5 text-emerald-300">
                      vs Enveloped: {w.multipliers.enveloped}x
                    </span>
                    <span className="rounded bg-amber-950/80 px-2 py-0.5 text-amber-300">
                      vs Naked: {w.multipliers.naked}x
                    </span>
                    <span className="rounded bg-purple-950/80 px-2 py-0.5 text-purple-300">
                      vs Prion: {w.multipliers.prion}x
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] text-cyan-200/80">
                    💡 {w.virologyFact}
                  </p>
                </div>
              ))}
        </div>
      </div>
    </div>
  );
}
