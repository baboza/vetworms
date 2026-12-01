import {
  ref,
  set,
  get,
  update,
  onValue,
  off,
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
  actorTeam: number; // slot index 0..7
  unitIndex: number;
  weaponId: string;
  angleDeg: number;
  power: number; // 0..1
  startX: number;
  startY: number;
  wind: number;
  skipped?: boolean;
  timestamp: number;
}

export interface LiveMoveState {
  turnNumber: number;
  actorTeam: number;
  unitIndex: number;
  x: number;
  y: number;
  facing: 1 | -1;
  aimAngleDeg: number;
  weaponId: string;
  timestamp: number;
}

export interface RoomPlayer {
  uid: string;
  name: string;
  slot: number;
  squadId: string;
  customIds?: string[];
  joinedAt: number;
}

export interface RoomData {
  code: string;
  hostId: string;
  maxPlayers: number;
  mapId: string;
  seed: number;
  status: "waiting" | "playing" | "finished";
  players: Record<string, RoomPlayer>;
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
  mapId: string,
  maxPlayers = 4,
  customIds?: string[]
): Promise<RoomData> {
  if (!rtdb || !isFirebaseConfigured) {
    throw new Error("ยังไม่ได้ตั้งค่า Firebase (.env.local)");
  }
  const uid = await ensureAnonAuth();
  const code = generateRoomCode();
  const hostPlayer: RoomPlayer = {
    uid,
    name: hostName || "Dr. Vet (Host)",
    slot: 0,
    squadId: hostSquadId,
    ...(customIds && customIds.length === 3 ? { customIds } : {}),
    joinedAt: Date.now(),
  };
  const room: RoomData = {
    code,
    hostId: uid,
    maxPlayers: Math.min(8, Math.max(2, maxPlayers)),
    mapId,
    seed: Math.floor(Math.random() * 100000),
    status: "waiting",
    players: { [uid]: hostPlayer },
    lastAction: null,
    createdAt: Date.now(),
  };
  await set(ref(rtdb, `rooms/${code}`), room);
  return room;
}

export async function joinOnlineRoom(
  code: string,
  guestName: string,
  guestSquadId: string,
  customIds?: string[]
): Promise<{ room: RoomData; mySlot: number }> {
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
  const players = room.players || {};

  // Re-join if already in room
  if (players[uid]) {
    return { room, mySlot: players[uid].slot };
  }

  if (room.status !== "waiting") {
    throw new Error("ห้องนี้เริ่มเกมไปแล้ว");
  }

  const count = Object.keys(players).length;
  if (count >= (room.maxPlayers || 8)) {
    throw new Error(`ห้องนี้เต็มแล้ว (${count}/${room.maxPlayers} คน)`);
  }

  const usedSlots = new Set(Object.values(players).map((p) => p.slot));
  let nextSlot = 0;
  while (usedSlots.has(nextSlot)) nextSlot++;

  const newPlayer: RoomPlayer = {
    uid,
    name: guestName || `Player ${nextSlot + 1}`,
    slot: nextSlot,
    squadId: guestSquadId,
    ...(customIds && customIds.length === 3 ? { customIds } : {}),
    joinedAt: Date.now(),
  };

  await set(ref(rtdb, `rooms/${cleanCode}/players/${uid}`), newPlayer);
  return {
    room: {
      ...room,
      players: { ...players, [uid]: newPlayer },
    },
    mySlot: nextSlot,
  };
}

export async function startOnlineRoom(code: string): Promise<void> {
  if (!rtdb) return;
  await update(ref(rtdb, `rooms/${code}`), { status: "playing" });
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

export async function pushLiveMove(
  code: string,
  move: LiveMoveState
): Promise<void> {
  if (!rtdb) return;
  await set(ref(rtdb, `rooms/${code}/liveMove`), move);
}

export function subscribeLiveMove(
  code: string,
  callback: (move: LiveMoveState | null) => void
): () => void {
  if (!rtdb) return () => {};
  const moveRef = ref(rtdb, `rooms/${code}/liveMove`);
  const handler = onValue(moveRef, (snap) => {
    callback(snap.exists() ? (snap.val() as LiveMoveState) : null);
  });
  return () => {
    off(moveRef, "value", handler);
  };
}

export async function submitLeaderboardScore(
  entry: Omit<LeaderboardEntry, "id">
): Promise<void> {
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

export async function fetchLeaderboard(maxRows = 50): Promise<LeaderboardEntry[]> {
  if (firestore && isFirebaseConfigured) {
    try {
      const q = query(
        collection(firestore, "leaderboard"),
        orderBy("score", "desc"),
        limit(maxRows)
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
    return (
      JSON.parse(
        localStorage.getItem("vetviro_leaderboard") || "[]"
      ) as LeaderboardEntry[]
    ).slice(0, maxRows);
  } catch {
    return [];
  }
}
