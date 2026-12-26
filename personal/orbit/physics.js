// Physics for the orbit slingshot. No DOM in here, so it also runs in Node.
//
// Bodies are discs that attract each other with F = G·m₁·m₂/r², stepped with leapfrog so orbits
// don't gain or lose energy. When two discs touch, a damped spring pushes them apart. The same
// contact force F acts on both, and each body's load is F spread across its own diameter, so the
// smaller body is always closer to breaking.

export const G = 14400;
export const DT = 1 / 1200;            // simulated seconds per step
export const STRENGTH = 65000;         // load at which a body breaks
const STIFFNESS = 4e5;                 // contact spring; heavy pairs get a stiffer one, see below
const DAMPING = 0.2;                   // fraction of critical; the bounce loses roughly half its speed
const FRICTION = 0.4;
const DAMAGE_FLOOR = 0.15;             // knocks below this fraction of STRENGTH leave no mark

// Mass and radius here are the starting values; the page's sliders change them in place.
export const KINDS = {
  star: { name: "Star", mass: 1000, radius: 46 },
  planet: { name: "Planet", mass: 60, radius: 18 },
  third: { name: "Third body", mass: 500, radius: 34 },
};

export const LIMITS = { radius: [6, 100], mass: [10, 4000] };

// Easter egg: the heaviest possible body at the smallest possible size is a black hole.
export const HORIZON = 20;             // drawn larger than the body itself so it can be seen
const HOLE_DRAG = 0.6;                 // per second; real orbits this wide would not decay, but these do
export const isHole = ({ mass, radius }) => mass >= LIMITS.mass[1] * 0.995 && radius <= LIMITS.radius[0] * 1.01;
export const captureDistance = (b) => HORIZON + (b.hole ? 0 : b.radius * 0.6);

export function makeBody(id, x, y, vx = 0, vy = 0) {
  const { mass, radius } = KINDS[id];
  return { id, mass, radius, x, y, vx, vy, ax: 0, ay: 0, angle: 0, spin: 0, damage: 0, broken: false, hole: isHole(KINDS[id]) };
}

// `contacts` maps "idA|idB" to { a, b, force, peak, nx, ny }; the normal points from a to b.
export function makeWorld(bodies = []) {
  return { bodies, contacts: new Map() };
}

export function cloneWorld(world) {
  return makeWorld(world.bodies.map((b) => ({ ...b })));
}

function accelerate(world) {
  const { bodies, contacts } = world;
  for (const b of bodies) { b.ax = 0; b.ay = 0; b.torque = 0; }

  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      const a = bodies[i], b = bodies[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const r = Math.hypot(dx, dy) || 1e-6;
      const nx = dx / r, ny = dy / r;
      // Once bodies overlap deeply, stop gravity growing toward infinity.
      const pull = (G * a.mass * b.mass) / Math.max(r, (a.radius + b.radius) / 2) ** 2;
      let fx = nx * pull, fy = ny * pull;   // force on a; b gets the opposite

      const overlap = a.radius + b.radius - r;
      const key = `${a.id}|${b.id}`;
      const touching = contacts.get(key);
      if (overlap > 0 && !a.hole && !b.hole) {   // nothing bounces off a black hole
        const reduced = (a.mass * b.mass) / (a.mass + b.mass);
        const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        const k = Math.max(STIFFNESS, 1200 * reduced);
        const deep = Math.max(0, overlap - 0.6 * Math.min(a.radius, b.radius));   // bottoming out
        const force = Math.max(0, k * (overlap + 10 * deep) + 2 * DAMPING * Math.sqrt(k * reduced) * closing);

        // Friction opposes the surfaces sliding past each other, and sets both bodies spinning.
        const tx = -ny, ty = nx;
        const slide = (a.vx - b.vx) * tx + (a.vy - b.vy) * ty + a.spin * a.radius + b.spin * b.radius;
        const drag = Math.max(-FRICTION * force, Math.min(FRICTION * force, slide * reduced * 60));

        fx -= nx * force + tx * drag;
        fy -= ny * force + ty * drag;
        a.torque -= drag * a.radius;
        b.torque -= drag * b.radius;

        const c = touching || { a, b, peak: 0 };
        Object.assign(c, { force, nx, ny, peak: Math.max(c.peak, force) });
        contacts.set(key, c);
      } else if (touching) {
        contacts.delete(key);
      }

      a.ax += fx / a.mass; a.ay += fy / a.mass;
      b.ax -= fx / b.mass; b.ay -= fy / b.mass;
    }
  }
}

// Share of its strength a body is using under a contact force. 1 or more breaks it.
export const load = (body, force) => force / (2 * body.radius) / STRENGTH;

// Black holes drain the motion of everything else, so orbits spiral in, then swallow what gets close.
// A swallowed body is only marked here; the page removes it.
function feedHoles(world, dt) {
  const { bodies } = world;
  for (const h of bodies) {
    if (!h.hole || h.swallowed) continue;
    for (const b of bodies) {
      if (b === h || b.swallowed) continue;
      const lost = (1 - Math.exp(-HOLE_DRAG * dt)) / (h.mass + b.mass);
      const dvx = (b.vx - h.vx) * lost, dvy = (b.vy - h.vy) * lost;
      b.vx -= dvx * h.mass; b.vy -= dvy * h.mass;
      h.vx += dvx * b.mass; h.vy += dvy * b.mass;
      if (Math.hypot(b.x - h.x, b.y - h.y) < captureDistance(b)) b.swallowed = h.id;
    }
  }
}

// Kick, drift, kick. Returns the contacts that ended during this step.
export function step(world, dt = DT) {
  const { bodies, contacts } = world;
  if (!world.ready) { accelerate(world); world.ready = true; }
  const before = [...contacts.values()];
  const kick = () => {
    for (const b of bodies) {
      b.vx += b.ax * dt / 2;
      b.vy += b.ay * dt / 2;
      b.spin += b.torque / (0.5 * b.mass * b.radius ** 2) * dt / 2;
    }
  };
  kick();
  for (const b of bodies) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.angle += b.spin * dt;
  }
  accelerate(world);
  kick();
  feedHoles(world, dt);

  for (const c of contacts.values()) {
    for (const b of [c.a, c.b]) if (load(b, c.force) >= 1) b.broken = true;
  }
  const ended = before.filter((c) => !contacts.has(`${c.a.id}|${c.b.id}`));
  for (const c of ended) {
    for (const b of [c.a, c.b]) {
      const l = load(b, c.peak);
      if (l > DAMAGE_FLOOR) b.damage += l * l;
      if (b.damage >= 1) b.broken = true;
    }
  }
  return ended;
}

// Slide overlapping bodies apart until they just touch, for when a body is resized on the spot.
export function separate(world) {
  const { bodies } = world;
  for (let pass = 0; pass < 8; pass++) {
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i], b = bodies[j];
        const dx = b.x - a.x, dy = b.y - a.y, r = Math.hypot(dx, dy) || 1e-6;
        const overlap = a.radius + b.radius - r;
        if (overlap <= 0 || a.hole || b.hole) continue;
        const share = overlap / r / (a.mass + b.mass);
        a.x -= dx * share * b.mass; a.y -= dy * share * b.mass;
        b.x += dx * share * a.mass; b.y += dy * share * a.mass;
      }
    }
  }
}

export function centreOfMass(bodies) {
  const m = bodies.reduce((s, b) => s + b.mass, 0) || 1;
  const sum = (k) => bodies.reduce((s, b) => s + b.mass * b[k], 0) / m;
  return { x: sum("x"), y: sum("y"), vx: sum("vx"), vy: sum("vy") };
}

// Move to the frame where the centre of mass stands still. Relative motion is unchanged.
export function zeroDrift(world) {
  const c = centreOfMass(world.bodies);
  for (const b of world.bodies) { b.vx -= c.vx; b.vy -= c.vy; }
  return c;
}

export function circularSpeed(a, b, r) {
  return Math.sqrt((G * (KINDS[a].mass + KINDS[b].mass)) / r);
}

// Exact two-body answer: where is this pair heading?
export function classify(a, b) {
  const mu = G * (a.mass + b.mass);
  const x = b.x - a.x, y = b.y - a.y, vx = b.vx - a.vx, vy = b.vy - a.vy;
  const r = Math.hypot(x, y);
  const energy = (vx * vx + vy * vy) / 2 - mu / r;
  const h = x * vy - y * vx;
  const e = Math.sqrt(Math.max(0, 1 + (2 * energy * h * h) / (mu * mu)));
  const closest = (h * h) / mu / (1 + e);
  const outbound = x * vx + y * vy > 0;
  let type;
  if (energy >= 0 && outbound) type = "escape";
  else if (closest <= a.radius + b.radius) type = "impact";
  else type = energy >= 0 ? "escape" : "orbit";
  return { type, e, energy, closest };
}
