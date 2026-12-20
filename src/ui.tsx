"use client";
import { useEffect, useState, useCallback, useRef } from "react";
import WeddingHero from './WeddingHero';
import { MotionToggle } from './SiteEffects';
import PhotoGallery from './PhotoGallery';
import CodedSignature from './CodedSignature';
import { wedding } from "./wedding";

function Flower({ className = "" }: { className?: string }) { return <svg className={className} viewBox="0 0 160 230" fill="none" aria-hidden="true"><path d="M80 220C74 166 115 119 92 56M84 180C50 169 29 136 25 114M85 149C118 146 142 115 143 91" stroke="currentColor" strokeWidth="1.2"/><path d="M65 164C26 171 18 146 25 114C50 124 65 139 65 164ZM96 141C99 110 120 92 143 91C142 119 124 139 96 141ZM92 64C66 79 47 54 58 36C29 28 46 2 66 17C76-8 103 1 101 24C127 13 142 43 116 53C126 75 102 88 92 64Z" stroke="currentColor" strokeWidth="1.2"/><circle cx="88" cy="42" r="10" stroke="currentColor"/></svg>; }
function Header({ active = "home" }: { active?: string }) { return <><a className="skip" href={location.pathname + location.search + "#main"}>Skip to content</a><header><a className="wordmark" href="./">C<span> & </span>J</a><nav aria-label="Main navigation"><a aria-current={active === "home" ? "page" : undefined} href="./">Our wedding</a><a href="#photos">Our photos</a><a aria-current={active === "rsvp" ? "page" : undefined} href="rsvp/">RSVP</a></nav></header></>; }
function Footer() { return <><footer><span>With love, Christian & {wedding.partner}</span><div className="footer-controls"><MotionToggle /><a href="check-in/">Door team</a></div></footer><CodedSignature /></>; }
function RsvpDeadline() {
  return <strong className="rsvp-deadline">Please RSVP by <time dateTime="2027-01-12">January 12, 2027</time>.</strong>;
}

export function Home() { return <><Header /><main id="main"><WeddingHero /><section className="invitation"><p className="eyebrow">A day to remember. Our people to share it with.</p><h2>It wouldn’t be the same<br /><em>without you.</em></h2><p>We’re starting our next chapter, and we’d love for you to be part of it. Come celebrate a day full of love, laughter, and a little dancing.</p><RsvpDeadline /><a className="button" href="rsvp/">Celebrate with us · RSVP</a><p className="small">One RSVP per guest, please.</p></section><PhotoGallery /><section id="details" className="details"><div><p className="eyebrow">The celebration</p><h2>All the lovely details</h2></div><div><span className="detail-label">When</span><p>{wedding.dateLabel}</p></div><div><span className="detail-label">Where</span><p>{wedding.venue}</p><a className="map-link" href="https://www.google.com/maps/search/?api=1&query=4648%20Kingstree%20Hwy%2C%20Manning%2C%20SC%2029102" target="_blank" rel="noopener noreferrer">View directions</a></div></section><div className="closing"><Flower /><p>The best is yet to come.</p></div></main><Footer /></>; }
async function post(data: unknown, token?: string) { const response = await fetch("https://christian-wedding-celebration.kingmarion1234.chatgpt.site/api/wedding", { method: "POST", headers: { "Content-Type": "application/json", ...(token ? {"X-Door-Session": token} : {}) }, body: JSON.stringify(data) }); const result = await response.json() as { error?: string; token?: string; expires?: number; alreadyCheckedIn?: boolean }; if (!response.ok) throw new Error(result.error || "Something went wrong. Please try again."); return result; }
export function RSVP() {
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [name, setName] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); if (busy) return; const data = new FormData(event.currentTarget); setBusy(true); setError(""); try { await post({ action: "rsvp", firstName: data.get("firstName"), lastName: data.get("lastName"), phone: data.get("phone"), website: data.get("website") }); setName(String(data.get("firstName")).trim()); } catch (e) { setError(e instanceof Error ? e.message : "Please try again."); } finally { setBusy(false); } }
  return <><Header active="rsvp" /><main id="main" className="form-layout"><aside className="form-aside"><Flower /><p className="eyebrow">Christian & {wedding.partner}</p><h1>A seat saved.<br /><em>A memory waiting.</em></h1><p>We can’t wait to celebrate with you.</p><div className="aside-date">{wedding.dateLabel}</div></aside><section className="form-panel">{name ? <div role="status" className="success"><span className="success-icon">✓</span><p className="eyebrow">You’re on the list</p><h2>See you there,<br /><em>{name}.</em></h2><p>Your RSVP has been saved. Give the door team your name when you arrive.</p><button className="button" onClick={() => setName("")}>RSVP for another guest</button><a className="text-link" href="./">Back to our wedding</a></div> : <><p className="eyebrow">Join the celebration</p><h2>Kindly <em>RSVP.</em></h2><RsvpDeadline /><p className="form-intro">Please enter the name you’ll give at the door.</p><form onSubmit={submit}><div className="field-row"><label>First name<input name="firstName" autoComplete="given-name" maxLength={80} required /></label><label>Last name<input name="lastName" autoComplete="family-name" maxLength={80} required /></label></div><label>Phone number<input type="tel" name="phone" autoComplete="tel" inputMode="tel" placeholder="+1 (555) 123-4567" maxLength={30} required aria-describedby="phone-note" /></label><p id="phone-note" className="field-note">Include your country code. Your number is shared only with the organizers for wedding coordination.</p><div className="honeypot" aria-hidden="true"><label>Leave blank<input name="website" tabIndex={-1} autoComplete="off" /></label></div>{error && <p role="alert" className="error">{error}</p>}<button className="button full" disabled={busy}>{busy ? "Saving your RSVP…" : "Yes, I’ll be there"}</button><p className="small">Register each guest separately.</p></form></>}</section></main><Footer /></>;
}
type Guest = { id: string; first_name: string; last_name: string; phone_last4: string; checked_in_at: string | null; banned_at: string | null };
export function CheckIn() {
  const [session, setSession] = useState<{token: string; expires: number} | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useCallback(() => {
    setSession(null);
    if (session) void post({action: "lock"}, session.token).catch(() => {});
  }, [session]);
  useEffect(() => {
    if (!session) return;
    const timer = setTimeout(lock, Math.max(0, session.expires - Date.now()));
    window.addEventListener("pagehide", lock);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pagehide", lock);
    };
  }, [session, lock]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const code = new FormData(form).get("code");
    form.reset();
    setBusy(true);
    setError("");
    try {
      const {token, expires} = await post({action: "unlock", code});
      if (!token || !expires) throw new Error("Please try again.");
      setSession({token, expires});
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to open the list. Please try again.");
      form.querySelector("input")?.focus();
    } finally { setBusy(false); }
  }

  if (session) return <GuestList token={session.token} lock={lock} />;
  return <><Header active="door" /><main id="main" className="door">
    <section className="access-panel">
      <Flower /><p className="eyebrow">Door team</p>
      <h1>Guest check-in</h1>
      <form onSubmit={submit} className="door-code">
        <label htmlFor="code">Enter your four-digit code</label>
        <input id="code" name="code" type="password" inputMode="numeric" pattern="[0-9]{4}"
          maxLength={4} required autoComplete="off" aria-describedby="code-error" />
        <div id="code-error" role="alert">{error}</div>
        <button className="button" disabled={busy}>{busy ? "Opening…" : "Open guest list"}</button>
      </form>
    </section>
  </main><Footer /></>;
}

function AccessDialog({ guest, disabled, cancel, confirm }: {
  guest: Guest; disabled: boolean; cancel: () => void; confirm: (word: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [value, setValue] = useState("");
  const restoring = !!guest.banned_at;
  const word = restoring ? "RESTORE" : "BAN";
  const typed = value.trim().toUpperCase();
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  return <dialog ref={dialog} className="access-dialog" aria-labelledby="access-title"
    aria-describedby="access-effect" onCancel={cancel}>
    <h2 id="access-title">{restoring ? "Restore guest?" : "Ban guest?"}</h2>
    <p className="access-person"><strong>{guest.first_name} {guest.last_name}</strong><br />Phone ending in {guest.phone_last4}</p>
    <p id="access-effect">{restoring
      ? "This guest will return to the expected list and can check in again."
      : "This guest will move to the banned list and cannot check in."}
      {guest.checked_in_at && " They’re already checked in. Banning them also clears their arrival."}</p>
    <label>Type {word} to confirm
      <input autoComplete="off" spellCheck={false} value={value} onChange={e => setValue(e.target.value)} />
    </label>
    <div className="access-actions">
      <button className="secondary" type="button" onClick={cancel}>Cancel</button>
      <button className="button" type="button" disabled={disabled || typed !== word}
        onClick={() => confirm(typed)}>{restoring ? "Restore guest" : "Ban guest"}</button>
    </div>
  </dialog>;
}

function GuestList({token, lock}: {token: string; lock: () => void}) {
  const [selected, setSelected] = useState<Guest | null>(null);
  const [guests, setGuests] = useState<Guest[]>([]), [loaded, setLoaded] = useState(false), [authorized, setAuthorized] = useState(false), [error, setError] = useState(""), [message, setMessage] = useState(""), [query, setQuery] = useState(""), [filter, setFilter] = useState("all"), [busy, setBusy] = useState(""), [updated, setUpdated] = useState("");
  const refresh = useCallback(async () => { try { const response = await fetch("https://christian-wedding-celebration.kingmarion1234.chatgpt.site/api/wedding", { cache: "no-store", headers: {"X-Door-Session": token} }); const data = await response.json() as { error: string; guests: Guest[]; refreshedAt: string;  }; if (!response.ok) { if (response.status === 401 || response.status === 403) { lock(); return; } throw new Error(data.error); } setGuests(data.guests); setAuthorized(true); setUpdated(new Date(data.refreshedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit" }));  setError(""); } catch (e) { setError(e instanceof Error ? e.message : "Can’t refresh the list. Check your connection."); } finally { setLoaded(true); } }, [lock, token]);
  useEffect(() => { refresh(); const interval = setInterval(refresh, 4000); const onFocus = () => refresh(); window.addEventListener("focus", onFocus); return () => { clearInterval(interval); window.removeEventListener("focus", onFocus); }; }, [refresh]);
  async function setArrival(guest: Guest, arrived: boolean) {
    if (busy) return;
    setBusy(guest.id);
    setMessage("");
    const name = `${guest.first_name} ${guest.last_name}`;
    try {
      const result = await post(arrived
        ? { action: "checkin", id: guest.id }
        : { action: "undoCheckin", id: guest.id, checkedInAt: guest.checked_in_at }, token);
      setMessage(!arrived ? `${name} is back on the expected list.`
        : result.alreadyCheckedIn ? `${name} was already checked in by the door team.`
        : `${name} is checked in.`);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Couldn’t update arrival. Please retry.");
    } finally {
      await refresh();
      setBusy("");
    }
  }
  async function changeAccess(confirmation: string) {
    if (!selected || busy || error) return;
    const guest = selected;
    setSelected(null);
    setBusy(guest.id);
    setMessage("");
    const name = `${guest.first_name} ${guest.last_name}`;
    try {
      await post({
        action: guest.banned_at ? "restore" : "ban", id: guest.id, confirmation,
        previous: guest.banned_at ?? guest.checked_in_at
      }, token);
      setMessage(guest.banned_at ? `${name} is back on the expected list.` : `${name} is banned. Do not admit. To undo, choose Banned and restore the guest.`);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Couldn’t change guest access. Please refresh.");
    } finally {
      await refresh();
      setBusy("");
    }
  }

  const active = guests.filter(g => !g.banned_at);
  const arrived = active.filter(g => g.checked_in_at).length;
  const search = query.toLowerCase().trim();
  const filtered = guests.filter(g => {
    if (!`${g.first_name} ${g.last_name}`.toLowerCase().includes(search)) return false;
    if (filter === "banned") return !!g.banned_at;
    if (g.banned_at) return filter === "all" && !!search;
    return filter === "all" || (filter === "arrived" ? !!g.checked_in_at : !g.checked_in_at);
  });
  const disabled = !!busy || !!error;
  return <><Header active="door" /><main id="main" className="door">
    <div className="door-heading">
      <div><p className="eyebrow">A warm welcome starts here</p><h1>Guest check-in</h1></div>
      <button className="secondary" onClick={lock}>Lock list</button>
    </div>
    {error && <p role="alert" className="error">{error}{authorized && " Displayed information may be out of date."}</p>}
    {message && <p role="status" className="notice">{message}</p>}
    {!loaded ? <p role="status">Opening the guest list…</p> :
      !authorized ? <button className="secondary" onClick={refresh}>Retry</button> : <>
        <div className="stats">
          <div><b>{active.length}</b><span>Active RSVPs</span></div>
          <div><b>{arrived}</b><span>Arrived</span></div>
          <div><b>{active.length - arrived}</b><span>Expected</span></div>
        </div>
        <div className="list-toolbar">
          <label className="search">Find a guest
            <input type="search" placeholder="Search first or last name" value={query} onChange={e => setQuery(e.target.value)} />
          </label>
          <label>Show
            <select value={filter} onChange={e => setFilter(e.target.value)}>
              <option value="all">Guest list</option><option value="expected">Expected</option>
              <option value="arrived">Arrived</option><option value="banned">Banned ({guests.length - active.length})</option>
            </select>
          </label>
          <button className="secondary" onClick={refresh}>Refresh</button>
        </div>
        <p className="sync-note">Updates every 4 seconds · Last synced {updated} · {filtered.length} shown</p>
        <div className="guest-list">{filtered.length ? filtered.map(g =>
          <article className="guest" key={g.id}>
            <span className="initials" aria-hidden="true">{g.first_name[0]}{g.last_name[0]}</span>
            <div className="guest-info">
              <h3>{g.first_name} {g.last_name}</h3><p>Phone ending in {g.phone_last4}</p>
              <button type="button" className="guest-access" aria-haspopup="dialog" disabled={disabled}
                aria-label={`${g.banned_at ? "Restore" : "Ban"} ${g.first_name} ${g.last_name}`}
                onClick={() => setSelected(g)}>{g.banned_at ? "Restore guest…" : "Ban guest…"}</button>
            </div>
            {g.banned_at ? <strong className="banned-status">Banned<br />Do not admit</strong> :
              <label className="arrival-control">
                <input type="checkbox" checked={!!g.checked_in_at} disabled={disabled}
                  aria-label={`Arrived: ${g.first_name} ${g.last_name}`}
                  onChange={event => setArrival(g, event.target.checked)} />
                <span className="arrived">{busy === g.id ? "Saving…" : "Arrived"}
                  {g.checked_in_at && <small>{new Date(g.checked_in_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</small>}
                </span>
              </label>}
          </article>
        ) : <div className="empty">
          <h3>{filter === "banned" && !search ? "No banned guests" : guests.length ? "No matching guests" : "The guest list starts here."}</h3>
          <p>{guests.length ? "Try a different name or filter." : "Guests will appear here as soon as they RSVP."}</p>
        </div>}</div>
        {selected && <AccessDialog guest={selected} disabled={disabled} cancel={() => setSelected(null)} confirm={changeAccess} />}
      </>}
  </main><Footer /></>;
}
