import {
  ref,
  set,
  get,
  update,
  onValue,
  off,
  Unsubscribe,
} from "firebase/database";
import {
  collection,
  addDoc,
  query,
  orderBy,
  limit,
  getDocs,
  serverTimestamp,
} from "firebase/firestore";
import { rtdb, firestore, ensureAnonAuth, isFirebaseConfigured } from "./firebase";

export interface RoomAction {
  turnNumber: number;
  actorTeam: 0 | 1;
  unitIndex: number;
  weaponId: string;
  angleDeg: number;
  power: number; // 0..1
  startX: number;
  startY: number;
  wind: number;
  timestamp: number;
}

export interface RoomData {
  code: string;
  hostId: string;
  guestId: string | null;
  hostName: string;
  guestName: string | null;
  hostSquadId: string;
  guestSquadId: string;
  mapId: string;
  seed: number;
  status: "waiting" | "playing" | "finished";
  lastAction: RoomAction | null;
  createdAt: number;
}

export interface LeaderboardEntry {
  id?: string;
  uid?: string;
  playerName: string;
  photoURL?: string | null;
  score: number;
  quizCorrect: number;
  wins: number;
  mode: string;
}

function generateRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export async function createOnlineRoom(
  hostName: string,
  hostSquadId: string,
  mapId: string
): Promise<RoomData> {
  if (!rtdb || !isFirebaseConfigured) {
    throw new Error("ยังไม่ได้ตั้งค่า Firebase (.env.local)");
  }
  const uid = await ensureAnonAuth();
  const code = generateRoomCode();
  const room: RoomData = {
    code,
    hostId: uid,
    guestId: null,
    hostName: hostName || "Dr. Vet (Host)",
    guestName: null,
    hostSquadId,
    guestSquadId: "naked_tanks",
    mapId,
    seed: Math.floor(Math.random() * 100000),
    status: "waiting",
    lastAction: null,
    createdAt: Date.now(),
  };
  await set(ref(rtdb, `rooms/${code}`), room);
  return room;
}

export async function joinOnlineRoom(
  code: string,
  guestName: string,
  guestSquadId: string
): Promise<RoomData> {
  if (!rtdb || !isFirebaseConfigured) {
    throw new Error("ยังไม่ได้ตั้งค่า Firebase (.env.local)");
  }
  const cleanCode = code.trim().toUpperCase();
  const uid = await ensureAnonAuth();
  const roomRef = ref(rtdb, `rooms/${cleanCode}`);
  const snap = await get(roomRef);
  if (!snap.exists()) {
    throw new Error(`ไม่พบห้องรหัส ${cleanCode}`);
  }
  const room = snap.val() as RoomData;
  if (room.guestId && room.guestId !== uid) {
    throw new Error("ห้องนี้มีผู้เล่นครบ 2 คนแล้ว");
  }
  await update(roomRef, {
    guestId: uid,
    guestName: guestName || "Challenger",
    guestSquadId,
    status: "playing",
  });
  return {
    ...room,
    guestId: uid,
    guestName: guestName || "Challenger",
    guestSquadId,
    status: "playing",
  };
}

export function subscribeRoom(
  code: string,
  callback: (room: RoomData | null) => void
): () => void {
  if (!rtdb) return () => {};
  const roomRef = ref(rtdb, `rooms/${code}`);
  const handler = onValue(roomRef, (snap) => {
    callback(snap.exists() ? (snap.val() as RoomData) : null);
  });
  return () => {
    off(roomRef, "value", handler);
  };
}

export async function pushRoomAction(
  code: string,
  action: RoomAction
): Promise<void> {
  if (!rtdb) return;
  await update(ref(rtdb, `rooms/${code}`), {
    lastAction: action,
  });
}

export async function submitLeaderboardScore(
  entry: Omit<LeaderboardEntry, "id">
): Promise<void> {
  // Always save locally as well
  try {
    const existing = JSON.parse(
      localStorage.getItem("vetviro_leaderboard") || "[]"
    ) as LeaderboardEntry[];
    existing.push(entry);
    existing.sort((a, b) => b.score - a.score);
    localStorage.setItem(
      "vetviro_leaderboard",
      JSON.stringify(existing.slice(0, 20))
    );
  } catch {
    // ignore storage errors
  }

  if (!firestore || !isFirebaseConfigured) return;
  try {
    const uid = await ensureAnonAuth();
    await addDoc(collection(firestore, "leaderboard"), {
      ...entry,
      uid,
      createdAt: serverTimestamp(),
    });
  } catch {
    // ignore network errors silently
  }
}

export async function fetchLeaderboard(): Promise<LeaderboardEntry[]> {
  if (firestore && isFirebaseConfigured) {
    try {
      const q = query(
        collection(firestore, "leaderboard"),
        orderBy("score", "desc"),
        limit(15)
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<LeaderboardEntry, "id">),
      }));
    } catch {
      // fallback to local
    }
  }
  try {
    return JSON.parse(
      localStorage.getItem("vetviro_leaderboard") || "[]"
    ) as LeaderboardEntry[];
  } catch {
    return [];
  }
}
