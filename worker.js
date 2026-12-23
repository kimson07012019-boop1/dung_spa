import { admin } from "./admin.js";
async function hash(key) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(key),
  );
  return Array.from(new Uint8Array(bytes), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
export default {
  async fetch(req, env) {
    try {
      if (new URL(req.url).pathname.startsWith("/api/admin/"))
        return await admin(req, env, hash);
      return new Response(null, { status: 410 });
    } catch {
      return Response.json(
        { error: "Không thể truy cập D1. Thử lại sau." },
        { status: 500 },
      );
    }
  },
};
