// 토스페이먼츠 결제 승인 (Vercel 서버 함수)  POST /api/confirm  { paymentKey, orderId, amount }
// 필요한 Vercel 환경 변수: TOSS_SECRET_KEY, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// 금액은 DB에 저장된 주문 금액만 믿고, 승인된 뒤에만 요금제를 바꿉니다.

const TOSS_CONFIRM = 'https://api.tosspayments.com/v1/payments/confirm';

function dbHeaders(key) {
  const h = { apikey: key, 'Content-Type': 'application/json' };
  // 예전 형식(JWT) service_role 키는 Authorization 헤더도 함께 보냄. 새 형식(sb_secret_)은 apikey만.
  if (!key.startsWith('sb_secret_')) h.Authorization = `Bearer ${key}`;
  return h;
}

async function rpc(fn, args) {
  const url = `${process.env.SUPABASE_URL.replace(/\/$/, '')}/rest/v1/rpc/${fn}`;
  const r = await fetch(url, { method: 'POST', headers: dbHeaders(process.env.SUPABASE_SERVICE_ROLE_KEY), body: JSON.stringify(args) });
  const text = await r.text();
  const data = text ? JSON.parse(text) : null;
  if (!r.ok) throw new Error((data && data.message) || `DB 오류 (${r.status})`);
  return data;
}

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { ok: false, message: 'POST만 받아요' });
  const { TOSS_SECRET_KEY, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
  if (!TOSS_SECRET_KEY || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    return send(res, 500, { ok: false, message: '결제 서버 환경 변수가 설정되지 않았어요' });
  }

  let body;
  try { body = await readBody(req); } catch (e) { return send(res, 400, { ok: false, message: '요청 형식이 올바르지 않아요' }); }
  const paymentKey = String(body.paymentKey || '');
  const orderId = String(body.orderId || '');
  const amount = Number(body.amount);
  if (!paymentKey || paymentKey.length > 200 || !/^[A-Za-z0-9_=-]{6,64}$/.test(orderId) || !Number.isInteger(amount) || amount <= 0) {
    return send(res, 400, { ok: false, message: '결제 정보가 올바르지 않아요' });
  }

  try {
    const order = await rpc('get_order_for_confirm', { p_order_id: orderId });
    if (!order) return send(res, 404, { ok: false, message: '주문을 찾을 수 없어요' });
    if (order.status === 'paid') {
      const done = await rpc('mark_order_paid', { p_order_id: orderId, p_payment_key: paymentKey, p_amount: order.amount, p_raw: null });
      return send(res, 200, { ok: true, ...done });
    }
    if (order.status !== 'ready') return send(res, 409, { ok: false, message: '이미 실패 처리된 주문이에요. 다시 결제해 주세요' });
    if (order.amount !== amount) {
      await rpc('mark_order_failed', { p_order_id: orderId, p_raw: { reason: 'amount_mismatch', requested: amount } });
      return send(res, 400, { ok: false, message: '결제 금액이 주문 금액과 달라요' });
    }

    const auth = 'Basic ' + Buffer.from(TOSS_SECRET_KEY + ':').toString('base64');
    const tr = await fetch(TOSS_CONFIRM, {
      method: 'POST',
      headers: { Authorization: auth, 'Content-Type': 'application/json', 'Idempotency-Key': `confirm-${orderId}` },
      body: JSON.stringify({ paymentKey, orderId, amount: order.amount })
    });
    let pay = await tr.json().catch(() => ({}));
    if (!tr.ok && pay.code === 'ALREADY_PROCESSED_PAYMENT') {
      // 승인은 됐는데 앞선 요청이 DB 반영 전에 끊긴 경우: 결제를 조회해서 확인
      const gr = await fetch(`https://api.tosspayments.com/v1/payments/${encodeURIComponent(paymentKey)}`, { headers: { Authorization: auth } });
      const found = await gr.json().catch(() => ({}));
      if (gr.ok && found.status === 'DONE' && found.orderId === orderId && found.totalAmount === order.amount) pay = found;
    }
    if (pay.status !== 'DONE' || pay.orderId !== orderId) {
      await rpc('mark_order_failed', { p_order_id: orderId, p_raw: pay });
      return send(res, 400, { ok: false, code: pay.code, message: pay.message || '결제 승인에 실패했어요' });
    }

    const done = await rpc('mark_order_paid', { p_order_id: orderId, p_payment_key: paymentKey, p_amount: order.amount, p_raw: pay });
    return send(res, 200, { ok: true, ...done, method: pay.method, approvedAt: pay.approvedAt });
  } catch (e) {
    return send(res, 500, { ok: false, message: e.message || '결제 처리 중 오류가 났어요' });
  }
};
