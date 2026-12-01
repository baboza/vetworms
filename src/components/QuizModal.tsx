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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-md">
      <div className="w-full max-w-lg rounded-2xl border border-amber-400/40 bg-slate-900 p-4 shadow-2xl">
        <div className="mb-2 flex items-center justify-between">
          <span className="flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-300">
            <Sparkles className="h-3.5 w-3.5" /> กล่องเสบียง! ({question.chapter})
          </span>
          <span className="flex items-center gap-1 text-sm font-bold text-cyan-300">
            <Clock className="h-4 w-4" /> {timeLeft}s
          </span>
        </div>

        <h3 className="mb-3 text-sm font-bold leading-relaxed text-white sm:text-base">
          {question.question}
        </h3>

        <div className="space-y-2">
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
                className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition sm:text-sm ${cls}`}
              >
                <span>{opt}</span>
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
          <div className="mt-3 rounded-xl border border-slate-700 bg-slate-950/80 p-3">
            <div
              className={`text-sm font-bold ${
                isCorrect ? "text-emerald-400" : "text-rose-400"
              }`}
            >
              {isCorrect
                ? "ถูกต้อง! ปลดล็อกอาวุธใหม่ (Crate Super Weapon) พร้อมใช้งานทันที!"
                : selected === -1
                ? "หมดเวลา! พลาดโอกาสปลดล็อกอาวุธใหม่"
                : "ยังไม่ถูก! ลองจำเฉลยไว้ใช้รอบหน้า"}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              {question.explanation}
            </p>
            <button
              onClick={() => onComplete(isCorrect)}
              className="mt-3 w-full rounded-xl bg-cyan-500 py-2 text-sm font-black text-slate-950 active:scale-95"
            >
              กลับเข้าสู่สนามรบ
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
