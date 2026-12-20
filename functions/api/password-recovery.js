const SUPABASE_URL = "https://zdnlwgqodtiieewxzoda.supabase.co";

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store, max-age=0",
      "pragma": "no-cache"
    }
  });
}

export async function onRequestPost({ request, env }) {
  try {
    if (!env.SUPABASE_SERVICE_ROLE_KEY) {
      return json({ error: "Server configuration missing." }, 500);
    }

    const contentType = request.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      return json({ error: "Content-Type application/json required." }, 415);
    }

    const body = await request.json();
    const requestId = String(body?.request_id || "").trim();
    const code = String(body?.code || "").trim();
    const password = String(body?.password || "");

    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) {
      return json({ error: "Fangatahana tsy mety." }, 400);
    }
    if (!/^\d{8}$/.test(code)) {
      return json({ error: "OTP tsy mety." }, 400);
    }
    if (password.length < 8 || password.length > 72) {
      return json({ error: "Ny teny miafina dia tokony ho 8 ka hatramin'ny 72 caractères." }, 400);
    }

    const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
    const rpcResponse = await fetch(`${SUPABASE_URL}/rest/v1/rpc/consume_password_recovery_otp`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        apikey: serviceKey,
        authorization: `Bearer ${serviceKey}`
      },
      body: JSON.stringify({
        p_request_id: requestId,
        p_code: code
      })
    });

    const rpcText = await rpcResponse.text();
    let rpcData = null;
    try { rpcData = rpcText ? JSON.parse(rpcText) : null; } catch (_) {}

    if (!rpcResponse.ok) {
      return json({ error: "OTP tsy mety, lany daty, na efa nampiasaina." }, 400);
    }

    const authUserId = typeof rpcData === "string"
      ? rpcData
      : (Array.isArray(rpcData) ? rpcData[0]?.auth_user_id : rpcData?.auth_user_id);

    if (!authUserId) {
      return json({ error: "Tsy voamarina ny OTP." }, 400);
    }

    const updateResponse = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(authUserId)}`, {
      method: "PATCH",
      headers: {
        "content-type": "application/json",
        apikey: serviceKey,
        authorization: `Bearer ${serviceKey}`
      },
      body: JSON.stringify({ password })
    });

    if (!updateResponse.ok) {
      // The OTP has already been consumed to prevent concurrent replay.
      return json({ error: "Voamarina ny OTP fa tsy tafavoaka ny fanovana teny miafina. Mila mangataka OTP vaovao amin'ny Admin." }, 502);
    }

    return json({ success: true, message: "Voavao ny teny miafina. Afaka miditra ianao izao." });
  } catch (error) {
    return json({ error: "Nisy olana teo amin'ny fangatahana. Andramo indray." }, 500);
  }
}
