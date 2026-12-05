import { handleRoomAction } from '../backend/rooms.js';

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed.' });
  const payload = req.method === 'GET' ? req.query : (req.body || {});
  const action = req.method === 'GET' ? 'room-state' : payload.action;
  try {
    const result = await handleRoomAction(action, payload);
    const { status = (result.ok ? 200 : 400), ...body } = result;
    return res.status(status).json(body);
  } catch (error) {
    console.error('Room API error:', error);
    const missingRedis = String(error?.message || '').includes('Connect Upstash Redis');
    return res.status(missingRedis ? 503 : 500).json({ ok: false, error: missingRedis ? error.message : 'The room service is temporarily unavailable.' });
  }
}
