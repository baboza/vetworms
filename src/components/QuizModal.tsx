"use client";

import React, { useEffect, useState } from "react";
import { QuizQuestion } from "@/data/types";
import { Sparkles, CheckCircle2, XCircle, Clock } from "lucide-react";
import { sfx } from "@/game/sound";

interface QuizModalProps {
  question: QuizQuestion;
  onComplete: (correct: boolean) => void;
}

export default function QuizModal({ question, onComplete }: QuizModalProps) {
  const [timeLeft, setTimeLeft] = useState(12);
  const [selected, setSelected] = useState<number | null>(null);

  useEffect(() => {
    if (selected !== null) return;
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(t);
          setSelected(-1);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [selected]);

  const handleChoose = (idx: number) => {
    if (selected !== null) return;
    setSelected(idx);
    sfx.playQuizResult(idx === question.correctIndex);
  };

  const isCorrect = selected === question.correctIndex;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-2 backdrop-blur-md">
      <div className="flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-amber-400/40 bg-slate-900 shadow-2xl">
        {/* Sticky Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-800 px-3.5 py-2">
          <span className="flex items-center gap-1.5 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
            <Sparkles className="h-3.5 w-3.5" /> กล่องเสบียง! ({question.chapter})
          </span>
          <span className="flex items-center gap-1 text-sm font-bold text-cyan-300">
            <Clock className="h-4 w-4" /> {timeLeft}s
          </span>
        </div>

        {/* Scrollable Question & Options */}
        <div className="flex-1 space-y-2.5 overflow-y-auto p-3.5">
          <h3 className="text-xs font-bold leading-snug text-white sm:text-sm">
            {question.question}
          </h3>

          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {question.options.map((opt, idx) => {
              let cls =
                "border-slate-700 bg-slate-800/80 text-slate-200 hover:border-cyan-400";
              if (selected !== null) {
                if (idx === question.correctIndex) {
                  cls = "border-emerald-400 bg-emerald-950/70 text-emerald-200";
                } else if (idx === selected) {
                  cls = "border-rose-500 bg-rose-950/70 text-rose-200";
                } else {
                  cls = "border-slate-800 bg-slate-900/40 opacity-50";
                }
              }
              return (
                <button
                  key={idx}
                  disabled={selected !== null}
                  onClick={() => handleChoose(idx)}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-[11px] font-medium transition sm:text-xs ${cls}`}
                >
                  <span className="leading-snug">{opt}</span>
                  {selected !== null && idx === question.correctIndex && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  )}
                  {selected !== null &&
                    idx === selected &&
                    idx !== question.correctIndex && (
                      <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                    )}
                </button>
              );
            })}
          </div>

          {selected !== null && (
            <div className="rounded-xl border border-slate-700 bg-slate-950/80 p-2.5">
              <div
                className={`text-xs font-bold sm:text-sm ${
                  isCorrect ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                {isCorrect
                  ? "ถูกต้อง! ปลดล็อกอาวุธใหม่ (Crate Super Weapon) พร้อมใช้งานทันที!"
                  : selected === -1
                  ? "หมดเวลา! พลาดโอกาสปลดล็อกอาวุธใหม่"
                  : "ยังไม่ถูก! ลองจำเฉลยไว้ใช้รอบหน้า"}
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                {question.explanation}
              </p>
            </div>
          )}
        </div>

        {/* Sticky Bottom Action Button (always visible even on short landscape screens) */}
        {selected !== null && (
          <div className="shrink-0 border-t border-slate-800 bg-slate-900 p-2.5">
            <button
              onClick={() => onComplete(isCorrect)}
              className="w-full rounded-xl bg-cyan-500 py-2.5 text-sm font-black text-slate-950 active:scale-95"
            >
              กลับเข้าสู่สนามรบ
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
