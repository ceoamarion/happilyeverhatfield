import {cors,preflight,allowedOrigin} from '../../../lib/pages-cors';
import { env } from "cloudflare:workers";
export const dynamic = "force-dynamic";
const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
async function digest(value: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join("");
}

async function unlock(request: Request, code: unknown) {
  if (!env.DOOR_CODE) return json({ error: "Door access is not configured." }, 503);
  const now = Date.now();
  const source = await digest(request.headers.get("cf-connecting-ip") || "shared");
  // Reserve each attempt atomically, including simultaneous guesses.
  const attempts = await env.DB.prepare(`
    INSERT INTO door_attempts (source, tries, until_ms) VALUES (?, 1, ?)
    ON CONFLICT(source) DO UPDATE SET
      tries = CASE WHEN until_ms <= ? THEN 1 ELSE tries + 1 END,
      until_ms = CASE WHEN until_ms <= ? THEN excluded.until_ms ELSE until_ms END
    RETURNING tries
  `).bind(source, now + 300000, now, now).first<{tries: number}>();
  if (!attempts || attempts.tries > 5)
    return json({ error: "Too many attempts. Please try again in five minutes." }, 429);
  if (typeof code !== "string" || code !== env.DOOR_CODE)
    return json({ error: "Incorrect code. Please try again." }, 401);
  const token = crypto.randomUUID();
  const expires = now + 4 * 3600000;
  await env.DB.batch([
    env.DB.prepare("DELETE FROM door_attempts WHERE source = ? OR until_ms <= ?").bind(source, now),
    env.DB.prepare("DELETE FROM door_sessions WHERE expires <= ?").bind(now),
    env.DB.prepare("INSERT INTO door_sessions (id, expires) VALUES (?, ?)").bind(await digest(token), expires),
  ]);
  return json({ token, expires });
}

async function session(request: Request) {
  const token = request.headers.get("X-Door-Session");
  if (!token || token.length !== 36) return null;
  return env.DB.prepare("SELECT id FROM door_sessions WHERE id = ? AND expires > ?")
    .bind(await digest(token), Date.now()).first<{id: string}>();
}

async function handleGET(request: Request) {
  try {
    if (!await session(request)) return json({ error: "Please enter the door code." }, 401);
    const guests = await env.DB.prepare("SELECT id, first_name, last_name, substr(phone, -4) AS phone_last4, checked_in_at, banned_at FROM guests ORDER BY last_name COLLATE NOCASE, first_name COLLATE NOCASE").all();
    return json({ guests: guests.results, refreshedAt: new Date().toISOString() });
  } catch { return json({ error: "The guest list is temporarily unavailable. Please try again." }, 503); }
}
async function handlePOST(request: Request) {
  if (!allowedOrigin(request)) return json({ error: "Please submit this form from the wedding website." }, 403);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return json({ error: "Invalid request." }, 415);
  try {
    const text = await request.text();
    if (text.length > 4096) return json({ error: "The form is too long." }, 413);
    let data; try { data = JSON.parse(text); } catch { return json({ error: "Invalid form data." }, 400); }
    if (!data || typeof data !== "object") return json({ error: "Invalid form data." }, 400);
    if (data.action === "rsvp") {
      if (data.website) return json({ error: "Unable to submit. Please try again." }, 400);
      const first = typeof data.firstName === "string" ? data.firstName.trim().replace(/\s+/g, " ") : "";
      const last = typeof data.lastName === "string" ? data.lastName.trim().replace(/\s+/g, " ") : "";
      const phoneRaw = typeof data.phone === "string" ? data.phone.trim() : "";
      const phone = phoneRaw.replace(/\D/g, "");
      if (!first || !last || first.length > 80 || last.length > 80 || /[\p{Cc}\p{Cf}]/u.test(first + last)) return json({ error: "Please enter your first and last name (up to 80 characters each)." }, 400);
      if (!/^[+\d\s().-]+$/.test(phoneRaw) || phone.length < 7 || phone.length > 15) return json({ error: "Please enter a valid phone number, including your country code." }, 400);
      const key = [first.toLocaleLowerCase(), last.toLocaleLowerCase(), phone].join("|");
      const alternatePhone = phone.length === 10 ? "1" + phone : /^1[0-9]{10}$/.test(phone) ? phone.slice(1) : phone;
      const alternateKey = [first.toLocaleLowerCase(), last.toLocaleLowerCase(), alternatePhone].join("|");
      await env.DB.prepare(`
        INSERT INTO guests (id, first_name, last_name, phone, dedupe_key, created_at)
        SELECT ?, ?, ?, ?, ?, ?
        WHERE NOT EXISTS (SELECT 1 FROM guests WHERE dedupe_key = ? AND banned_at IS NOT NULL)
        ON CONFLICT(dedupe_key) DO NOTHING
      `).bind(crypto.randomUUID(), first, last, phone, key, new Date().toISOString(), alternateKey).run();
      return json({ ok: true });
    }
    if (data.action === "unlock") return unlock(request, data.code);
    const current = await session(request);
    if (!current) return json({ error: "Please enter the door code." }, 401);
    if (data.action === "lock") {
      await env.DB.prepare("DELETE FROM door_sessions WHERE id = ?").bind(current.id).run();
      return json({ ok: true });
    }
    if (data.action === "ban" || data.action === "restore") {
      const banning = data.action === "ban";
      if (typeof data.id !== "string" || !data.id || data.id.length > 80 ||
          data.confirmation !== (banning ? "BAN" : "RESTORE") ||
          (typeof data.previous !== "string" && !(banning && data.previous === null))) {
        return json({ error: "Confirm the change for this guest." }, 400);
      }
      // Compare the exact arrival or ban shown in the confirmation dialog.
      const result = banning
        ? await env.DB.prepare(
            "UPDATE guests SET banned_at = ?, checked_in_at = NULL, checked_in_by = NULL WHERE id = ? AND banned_at IS NULL AND checked_in_at IS ? RETURNING id"
          ).bind(new Date().toISOString(), data.id, data.previous).first()
        : await env.DB.prepare(
            "UPDATE guests SET banned_at = NULL WHERE id = ? AND banned_at = ? RETURNING id"
          ).bind(data.id, data.previous).first();
      if (!result) return json({ error: "The guest list changed. Review the latest status before trying again." }, 409);
      return json({ ok: true });
    }
    if (data.action === "undoCheckin") {
      if (typeof data.id !== "string" || data.id.length > 80 || typeof data.checkedInAt !== "string")
        return json({ error: "Invalid guest or arrival time." }, 400);
      // A stale door list must never undo a later check-in.
      const result = await env.DB.prepare(
        "UPDATE guests SET checked_in_at = NULL, checked_in_by = NULL WHERE id = ? AND banned_at IS NULL AND checked_in_at = ? RETURNING id"
      ).bind(data.id, data.checkedInAt).first();
      if (!result) {
        const guest = await env.DB.prepare("SELECT checked_in_at, banned_at FROM guests WHERE id = ?").bind(data.id).first<{checked_in_at: string | null; banned_at: string | null}>();
        if (!guest) return json({ error: "Guest not found." }, 404);
        if (guest.banned_at) return json({ error: "Do not admit this guest. They are on the banned list." }, 403);
        if (guest.checked_in_at) return json({ error: "This guest has a newer check-in. Review the list and try again." }, 409);
      }
      return json({ ok: true });
    }
    if (data.action === "checkin") {
      if (typeof data.id !== "string" || data.id.length > 80) return json({ error: "Invalid guest." }, 400);
      const result = await env.DB.prepare("UPDATE guests SET checked_in_at = ?, checked_in_by = ? WHERE id = ? AND banned_at IS NULL AND checked_in_at IS NULL RETURNING id").bind(new Date().toISOString(), "door-" + current.id.slice(0, 12), data.id).first();
      if (!result) {
        const guest = await env.DB.prepare("SELECT banned_at FROM guests WHERE id = ?").bind(data.id).first<{banned_at: string | null}>();
        if (!guest) return json({ error: "Guest not found." }, 404);
        if (guest.banned_at) return json({ error: "Do not admit this guest. They are on the banned list." }, 403);
      }
      return json({ ok: true, alreadyCheckedIn: !result });
    }
    return json({ error: "This action is not allowed." }, 403);
  } catch { return json({ error: "We couldn’t save that. Please check your connection and try again." }, 503); }
}

export async function GET(request:Request){return cors(request,await handleGET(request))}

export async function POST(request:Request){return cors(request,await handlePOST(request))}
export const OPTIONS=preflight;
