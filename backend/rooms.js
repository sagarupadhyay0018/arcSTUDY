import { randomUUID } from 'node:crypto';
import { Redis } from '@upstash/redis';

const FOCUS_SECONDS = 60 * 60;
const BREAK_SECONDS = 5 * 60;
const ROOM_TTL = 24 * 60 * 60;
const PRESENCE_TTL_MS = 30_000;
const memoryRooms = new Map();
const memoryParticipants = new Map();
let redisClient;

function getRedis() {
  if (redisClient) return redisClient;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) { redisClient = new Redis({ url, token }); return redisClient; }
  if (process.env.VERCEL) throw new Error('Connect Upstash Redis to this Vercel project before using rooms.');
  return null;
}

const roomKey = (id) => `arc:room:${id}`;
const participantsKey = (id) => `arc:room:${id}:participants`;
const newTimer = () => ({ phase: 'focus', status: 'idle', session: 1, remaining: FOCUS_SECONDS, endsAt: null });
const makeId = () => randomUUID().replaceAll('-', '').slice(0, 6).toUpperCase();

async function getRoom(id) {
  const redis = getRedis();
  if (!redis) return memoryRooms.get(id) || null;
  const value = await redis.get(roomKey(id));
  if (!value) return null;
  return typeof value === 'string' ? JSON.parse(value) : value;
}

async function saveRoom(room) {
  const redis = getRedis();
  if (!redis) { memoryRooms.set(room.id, room); return; }
  await redis.set(roomKey(room.id), JSON.stringify(room), { ex: ROOM_TTL });
}

async function deleteRoom(id) {
  const redis = getRedis();
  if (!redis) { memoryRooms.delete(id); memoryParticipants.delete(id); return; }
  await redis.del(roomKey(id), participantsKey(id));
}

async function listParticipants(id) {
  const redis = getRedis();
  if (!redis) return [...(memoryParticipants.get(id)?.values() || [])];
  const values = await redis.hgetall(participantsKey(id));
  return Object.values(values || {}).map((value) => typeof value === 'string' ? JSON.parse(value) : value);
}

async function saveParticipant(roomId, participant) {
  const redis = getRedis();
  if (!redis) {
    if (!memoryParticipants.has(roomId)) memoryParticipants.set(roomId, new Map());
    memoryParticipants.get(roomId).set(participant.id, participant);
    return;
  }
  await redis.hset(participantsKey(roomId), { [participant.id]: JSON.stringify(participant) });
  await redis.expire(participantsKey(roomId), ROOM_TTL);
}

async function removeParticipant(roomId, participantId) {
  const redis = getRedis();
  if (!redis) { memoryParticipants.get(roomId)?.delete(participantId); return; }
  await redis.hdel(participantsKey(roomId), participantId);
}

function advanceTimer(timer, now = Date.now()) {
  const startingPhase = timer.phase;
  while (timer.status === 'running' && timer.endsAt && timer.endsAt <= now) {
    timer.phase = timer.phase === 'focus' ? 'break' : 'focus';
    if (timer.phase === 'focus') timer.session += 1;
    timer.remaining = timer.phase === 'focus' ? FOCUS_SECONDS : BREAK_SECONDS;
    timer.endsAt += timer.remaining * 1000;
  }
  return startingPhase !== timer.phase;
}

async function expireStaleParticipants(room, participants, now = Date.now()) {
  let changed = false;
  for (const participant of participants) {
    if (now - participant.lastSeen > PRESENCE_TTL_MS) {
      await removeParticipant(room.id, participant.id); changed = true;
    }
  }
  const fresh = changed ? await listParticipants(room.id) : participants;
  if (!fresh.length) { await deleteRoom(room.id); return null; }
  if (!fresh.some((participant) => participant.id === room.hostId)) {
    room.hostId = fresh[0].id; changed = true;
  }
  if (changed) await saveRoom(room);
  return fresh;
}

async function snapshot(room, participants) {
  return {
    id: room.id,
    name: room.name,
    videoId: room.videoId,
    hostId: room.hostId,
    participants: participants.map((participant) => ({ ...participant, host: participant.id === room.hostId })),
    timer: { ...room.timer },
  };
}

export async function handleRoomAction(action, payload = {}) {
  const clientId = String(payload.clientId || '').slice(0, 64);
  if (action !== 'create-room' && !clientId) return { ok: false, error: 'This browser session is missing its participant ID.' };

  if (action === 'create-room') {
    if (!clientId) return { ok: false, error: 'This browser session is missing its participant ID.' };
    let id = makeId();
    while (await getRoom(id)) id = makeId();
    const room = {
      id,
      name: String(payload.name || 'Quiet Study').trim().slice(0, 48) || 'Quiet Study',
      videoId: /^[\w-]{11}$/.test(payload.videoId || '') ? payload.videoId : null,
      hostId: clientId,
      timer: newTimer(),
    };
    const participant = { id: clientId, name: String(payload.displayName || 'STUDENT').trim().slice(0, 20), lastSeen: Date.now() };
    await saveRoom(room); await saveParticipant(id, participant);
    return { ok: true, room: await snapshot(room, [participant]), participant: { ...participant, host: true } };
  }

  const id = String(payload.roomId || '').trim().toUpperCase();
  const room = await getRoom(id);
  if (!room) return { ok: false, error: 'That room could not be found. Check the link or room code.', status: 404 };
  let participants = await listParticipants(id);

  if (action === 'join-room') {
    const existing = participants.find((participant) => participant.id === clientId);
    const participant = { id: clientId, name: String(payload.displayName || existing?.name || 'STUDENT').trim().slice(0, 20), lastSeen: Date.now() };
    for (const stale of participants.filter((item) => item.id !== clientId && Date.now() - item.lastSeen > PRESENCE_TTL_MS)) await removeParticipant(id, stale.id);
    participants = participants.filter((item) => item.id === clientId || Date.now() - item.lastSeen <= PRESENCE_TTL_MS);
    if (!participants.some((item) => item.id === room.hostId)) room.hostId = clientId;
    await saveParticipant(id, participant);
    participants = [...participants.filter((item) => item.id !== clientId), participant];
    await saveRoom(room);
    return { ok: true, room: await snapshot(room, participants), participant: { ...participant, host: participant.id === room.hostId } };
  }

  participants = await expireStaleParticipants(room, participants);
  if (!participants) return { ok: false, error: 'That room has expired because everyone left.', status: 404 };

  if (action === 'room-state') {
    const participant = participants.find((item) => item.id === clientId);
    if (!participant) return { ok: false, error: 'Your room presence expired. Join the room again.', status: 401 };
    participant.lastSeen = Date.now(); await saveParticipant(id, participant);
    if (advanceTimer(room.timer)) await saveRoom(room);
    return { ok: true, room: await snapshot(room, participants) };
  }

  if (action === 'leave-room') {
    await removeParticipant(id, clientId);
    participants = participants.filter((participant) => participant.id !== clientId);
    if (!participants.length) { await deleteRoom(id); return { ok: true }; }
    if (room.hostId === clientId) { room.hostId = participants[0].id; await saveRoom(room); }
    return { ok: true, room: await snapshot(room, participants) };
  }

  if (!participants.some((participant) => participant.id === clientId)) return { ok: false, error: 'Your room presence expired. Join the room again.', status: 401 };
  if (room.hostId !== clientId) return { ok: false, error: 'Only the host can control this session.', status: 403 };

  if (action.startsWith('timer-')) {
    advanceTimer(room.timer);
    if (action === 'timer-start' || action === 'timer-resume') {
      room.timer.status = 'running'; room.timer.endsAt = Date.now() + room.timer.remaining * 1000;
    } else if (action === 'timer-pause') {
      room.timer.remaining = Math.max(0, Math.ceil((room.timer.endsAt - Date.now()) / 1000));
      room.timer.endsAt = null; room.timer.status = 'paused';
    } else if (action === 'timer-reset') Object.assign(room.timer, { phase: 'focus', status: 'idle', session: 1, remaining: FOCUS_SECONDS, endsAt: null });
    else return { ok: false, error: 'Unknown timer action.' };
    await saveRoom(room);
    return { ok: true, room: await snapshot(room, participants) };
  }

  if (action === 'video-updated') {
    if (payload.videoId && !/^[\w-]{11}$/.test(payload.videoId)) return { ok: false, error: 'Enter a valid YouTube video ID.' };
    room.videoId = payload.videoId || null; await saveRoom(room);
    return { ok: true, room: await snapshot(room, participants) };
  }

  return { ok: false, error: 'Unknown room action.' };
}
