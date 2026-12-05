const PARTICIPANT_KEY = 'arc-participant-id';
let activeRoomId = null;

export function getClientId() {
  let id = sessionStorage.getItem(PARTICIPANT_KEY);
  if (!id) {
    id = globalThis.crypto?.randomUUID?.() || `p-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    sessionStorage.setItem(PARTICIPANT_KEY, id);
  }
  return id;
}

export function setActiveRoomId(id) { activeRoomId = id || null; }

export async function request(action, payload = {}) {
  try {
    const response = await fetch('/api/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, roomId: payload.roomId || activeRoomId, clientId: getClientId(), ...payload }),
    });
    const result = await response.json();
    return response.ok ? result : { ...result, ok: false, status: response.status };
  } catch {
    return { ok: false, error: 'Unable to reach the room service. Check your connection and try again.' };
  }
}

export async function getRoomState(roomId) {
  const query = new URLSearchParams({ roomId, clientId: getClientId() });
  try {
    const response = await fetch(`/api/rooms?${query}`);
    const result = await response.json();
    return response.ok ? result : { ...result, ok: false, status: response.status };
  } catch {
    return { ok: false, error: 'Unable to reach the room service. Check your connection and try again.' };
  }
}
