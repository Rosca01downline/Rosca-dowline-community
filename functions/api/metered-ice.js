export async function onRequestGet({ env }) {
  const apiKey = env.COMMUNITY_METERED_API_KEY;
  if (!apiKey) {
    return new Response(JSON.stringify({ error: "TURN API key is not configured." }), {
      status: 500,
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
    });
  }

  const upstream = await fetch(
    "https://rosca-community.metered.live/api/v1/turn/credentials?apiKey=" + encodeURIComponent(apiKey)
  );

  return new Response(await upstream.text(), {
    status: upstream.status,
    headers: {
      "content-type": upstream.headers.get("content-type") || "application/json; charset=utf-8",
      "cache-control": "no-store"
    }
  });
}
