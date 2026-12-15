export type TiltPoint = { x: number; y: number };
export type TiltStatus = "idle" | "permission" | "requesting" | "waiting" | "active" | "paused" | "denied" | "unavailable";
type Sample = { beta: number | null; gamma: number | null };
type Environment = {
  requestPermission?: () => Promise<string>;
  listen: (receive: (sample: Sample) => void) => () => void;
  angle: () => number;
};

const clamp = (value: number) => Math.max(-1, Math.min(1, value));
const difference = (value: number, origin: number) => ((value - origin + 540) % 360) - 180;

// Relative to the way the guest holds the phone, in screen coordinates.
export function createTiltTracker() {
  let origin: { beta: number; gamma: number; angle: number } | null = null;
  let filtered: TiltPoint = { x: 0, y: 0 };
  return {
    reset() { origin = null; filtered = { x: 0, y: 0 }; },
    sample({ beta, gamma }: Sample, angle: number): TiltPoint | null {
      if (beta === null || gamma === null || !Number.isFinite(beta) || !Number.isFinite(gamma)) return null;
      if (!origin || origin.angle !== angle) { origin = { beta, gamma, angle }; filtered = { x: 0, y: 0 }; }
      const horizontal = difference(gamma, origin.gamma) / 24;
      const vertical = difference(beta, origin.beta) / 24;
      const radians = angle * Math.PI / 180;
      const x = clamp(horizontal * Math.cos(radians) + vertical * Math.sin(radians));
      const y = clamp(vertical * Math.cos(radians) - horizontal * Math.sin(radians));
      filtered = { x: filtered.x + (x - filtered.x) * .22, y: filtered.y + (y - filtered.y) * .22 };
      return filtered;
    }
  };
}

// One sensor listener shared by every photo. No sensor data leaves this page.
export function createTiltInput(env: Environment, onStatus: (status: TiltStatus) => void, timeoutMs = 8000) {
  const tracker = createTiltTracker();
  const listeners = new Set<(point: TiltPoint | null) => void>();
  let detach: (() => void) | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  // Start on the first visible, motion-enabled render. A manual stop takes priority.
  let epoch = 0, wanted = true, paused = true, received = false;
  let needsPermission = Boolean(env.requestPermission);
  let status: TiltStatus = "idle";
  const report = (next: TiltStatus) => { if (next !== status) { status = next; onStatus(next); } };
  const emit = (point: TiltPoint | null) => listeners.forEach(listener => listener(point));
  const cleanup = () => { detach?.(); detach = undefined; clearTimeout(timer); tracker.reset(); emit(null); };
  function listen() {
    // A returning visitor may already receive readings without another prompt.
    cleanup(); received = false; report(needsPermission ? "permission" : "waiting");
    detach = env.listen(sample => {
      const point = tracker.sample(sample, env.angle());
      if (!point) return;
      needsPermission = false; received = true; clearTimeout(timer); report("active"); emit(point);
    });
    if (!needsPermission) {
      timer = setTimeout(() => { if (!received) { wanted = false; cleanup(); report("unavailable"); } }, timeoutMs);
    }
  }
  return {
    subscribe(listener: (point: TiltPoint | null) => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    async start() {
      if (status === "requesting" || (wanted && status !== "permission")) return;
      wanted = false;
      cleanup();
      const attempt = ++epoch;
      report("requesting");
      try {
        // Invoke directly in the button's click handler to retain iOS user activation.
        const permission = needsPermission && env.requestPermission ? await env.requestPermission() : "granted";
        if (attempt !== epoch) return;
        if (permission !== "granted") { report("denied"); return; }
        needsPermission = false;
        wanted = true;
        if (paused) report("paused"); else listen();
      } catch { if (attempt === epoch) report("denied"); }
    },
    stop() { ++epoch; wanted = false; cleanup(); report("idle"); },
    setPaused(value: boolean) {
      if (paused === value) return;
      paused = value;
      if (!wanted) return;
      if (paused) { cleanup(); report("paused"); } else listen();
    },
    recenter() { tracker.reset(); emit({ x: 0, y: 0 }); },
    dispose() { ++epoch; wanted = false; cleanup(); listeners.clear(); }
  };
}
