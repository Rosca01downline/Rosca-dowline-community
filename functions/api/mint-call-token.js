const SUPABASE_URL = "https://zdnlwgqodtiieewxzoda.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_KgimutZrYi9tI4ixcbaTvA_0KwxihZ7";

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store"
    }
  });
}

export async function onRequestPost({ request, env }) {
  try {
    const authorization = request.headers.get("Authorization") || "";
    const accessToken = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!accessToken) return json({ error: "Tsy tafiditra. Midira indray." }, 401);

    const keyId = env.COMMUNITY_METERED_SIGNALLING_KEY_ID;
    const keySecret = env.COMMUNITY_METERED_SIGNALLING_KEY_SECRET;
    if (!keyId || !keySecret) {
      return json({ error: "Tsy voa-configure ny Metered Realtime secret ao amin'ny Cloudflare." }, 500);
    }

    const authResponse = await fetch(SUPABASE_URL + "/auth/v1/user", {
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: "Bearer " + accessToken
      }
    });
    if (!authResponse.ok) return json({ error: "Session Supabase tsy manan-kery. Midira indray." }, 401);
    const user = await authResponse.json();
    if (!user?.id) return json({ error: "Tsy fantatra ny kaonty." }, 401);

    let body;
    try { body = await request.json(); } catch { return json({ error: "Request tsy mety." }, 400); }
    const callId = String(body?.callId || "");
    if (!/^[0-9a-f-]{36}$/i.test(callId)) return json({ error: "Call ID tsy mety." }, 400);

    const supabaseHeaders = {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: "Bearer " + accessToken
    };
    const [memberResponse, callResponse] = await Promise.all([
      fetch(SUPABASE_URL + "/rest/v1/members?auth_user_id=eq." + encodeURIComponent(user.id) + "&select=id,full_name,status&limit=1", { headers: supabaseHeaders }),
      fetch(SUPABASE_URL + "/rest/v1/community_chat_calls?id=eq." + encodeURIComponent(callId) + "&select=id,caller_user_id,callee_user_id,status&limit=1", { headers: supabaseHeaders })
    ]);
    if (!memberResponse.ok || !callResponse.ok) {
      return json({ error: "Tsy afaka manamarina ny mpikambana na ny antso ao Supabase." }, 403);
    }
    const members = await memberResponse.json();
    const calls = await callResponse.json();
    const member = members?.[0];
    const call = calls?.[0];
    if (!member || String(member.status).toLowerCase() !== "active") {
      return json({ error: "Mpikambana ACTIVE ihany no afaka miantso." }, 403);
    }
    if (!call || ![call.caller_user_id, call.callee_user_id].includes(user.id) ||
        !["ringing", "accepted"].includes(String(call.status).toLowerCase())) {
      return json({ error: "Tsy nahazo alalana hiditra amin'ity antso ity." }, 403);
    }

    const tokenResponse = await fetch("https://rms.metered.ca/v1/tokens", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + keyId + ":" + keySecret,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        peerId: user.id,
        channels: ["rosca-call-" + callId],
        permissions: ["publish", "subscribe", "presence", "send"],
        expiresInSec: 3600,
        peerMetadata: {
          userId: user.id,
          username: member.full_name || "Mpikambana"
        }
      })
    });
    const tokenData = await tokenResponse.json().catch(() => ({}));
    if (!tokenResponse.ok || !tokenData.token) {
      return json({
        error: tokenData.message || tokenData.error || "Tsy nahazo token avy amin'ny Metered.",
        providerStatus: tokenResponse.status
      }, 502);
    }
    return json({ token: tokenData.token, expiresAt: tokenData.expiresAt });
  } catch (error) {
    return json({ error: error?.message || "Erreur serveur rehefa namorona token." }, 500);
  }
}
