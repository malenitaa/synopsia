// How a piece of paper moves while it is torn, pulled around and dropped. No page in here: the
// stub gives it the pointer and draws the pose it returns.

export interface Point {
  x: number;
  y: number;
}

/** One strip of the sheet: how far down and up it is, in pixels, and its slope, in radians. */
export interface Strip {
  y: number;
  z: number;
  slope: number;
}

export interface Pose {
  x: number;
  y: number;
  /** In the plane of the page, in radians. */
  turn: number;
  /** Out of the plane, around the long side, in radians. */
  yaw: number;
  scale: number;
  /** From 0, lying on the page, to 1, held over it. */
  lift: number;
  strips: Strip[];
}

/** Strips the sheet is cut in to bend it: enough for the text to look curved. */
export const STRIPS = 14;

// Pulled less than this share of the sheet's height, the perforation holds.
const TEAR_AT = 0.2;
const STEP = 1 / 240;
const RAD = Math.PI / 180;

const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));

const rotate = (p: Point, angle: number): Point => ({
  x: p.x * Math.cos(angle) - p.y * Math.sin(angle),
  y: p.x * Math.sin(angle) + p.y * Math.cos(angle),
});

/** A value on a spring. Damping under 1 swings past its goal before it settles. */
class Spring {
  value = 0;
  speed = 0;

  move(goal: number, response: number, damping: number, push = 0) {
    const w = (2 * Math.PI) / response;
    this.speed += ((goal - this.value) * w * w - 2 * damping * w * this.speed + push) * STEP;
    this.value += this.speed * STEP;
  }

  set(value: number) {
    this.value = value;
    this.speed = 0;
  }
}

export class Paper {
  /** Whether the perforation gave way. */
  torn = false;
  held = false;

  private width = 1;
  private height = 1;
  // The point of the sheet that is held, and where it is. Both from the sheet's own corner.
  private grip: Point = { x: 0, y: 0 };
  private pointer: Point = { x: 0, y: 0 };
  // What the sheet still has to catch up with when it comes off: it jumps to the hand.
  private lag: Point = { x: 0, y: 0 };
  private goal: Point = { x: 0, y: 0 };
  private goalTurn = 0;
  private homing = true;
  private tossed = false;

  private x = new Spring();
  private y = new Spring();
  private rip = new Spring();
  private turn = new Spring();
  private curl = new Spring();
  private yaw = new Spring();
  private lift = new Spring();
  private wave = 0;
  private phase = 0;
  private left = 0;

  resize(width: number, height: number) {
    this.width = width;
    this.height = height;
  }

  grab(at: Point) {
    // Where on the sheet the hand is, however the sheet is turned.
    const arm = rotate({ x: at.x - this.x.value, y: at.y - this.y.value }, -this.turn.value);
    this.hold(this.torn ? { x: this.grip.x + arm.x, y: this.grip.y + arm.y } : at);
    this.pointer = at;
    this.held = true;
    this.homing = false;
    this.tossed = false;
    this.goalTurn = this.turn.value;
  }

  pull(to: Point) {
    this.pointer = to;
  }

  /** Lets go. `keep` brings the place where the sheet would land inside what can be seen. */
  drop(keep: (centre: Point) => Point) {
    this.held = false;
    const far = Math.hypot(this.x.value - this.grip.x, this.y.value - this.grip.y);
    if (!this.torn || far < TEAR_AT * this.height) {
      this.home();
      return;
    }
    // A throw goes on for a while, and the sheet stays turned the way it fell.
    this.goalTurn = clamp(this.turn.value + this.turn.speed * 0.15, 35 * RAD);
    const arm = rotate(
      { x: this.width / 2 - this.grip.x, y: this.height / 2 - this.grip.y },
      this.goalTurn,
    );
    const centre = keep({
      x: this.x.value + this.x.speed * 0.16 + arm.x,
      y: this.y.value + this.y.speed * 0.16 + arm.y,
    });
    this.goal = { x: centre.x - arm.x, y: centre.y - arm.y };
  }

  /** Tears the sheet off by itself and leaves its centre at a place. */
  toss(centre: Point, turn: number) {
    this.hold({ x: this.width / 2, y: this.height / 2 });
    this.held = false;
    this.homing = false;
    this.tossed = true;
    this.goal = centre;
    this.goalTurn = turn;
  }

  home() {
    this.held = false;
    this.homing = true;
    this.tossed = false;
    this.goal = this.grip;
    this.goalTurn = 0;
  }

  /** Goes straight to where it would end, for who asked for less motion. */
  settle() {
    if (this.homing) this.reset();
    else if (this.held) {
      const far = Math.hypot(this.pointer.x - this.grip.x, this.pointer.y - this.grip.y);
      if (far > TEAR_AT * this.height) this.torn = true;
      if (!this.torn) return;
      this.x.set(this.pointer.x);
      this.y.set(this.pointer.y);
    } else {
      this.torn = true;
      this.x.set(this.goal.x);
      this.y.set(this.goal.y);
      this.turn.set(this.goalTurn);
    }
  }

  /** Moves on by some seconds. Returns false once nothing moves. */
  advance(seconds: number): boolean {
    // A tab that was away does not catch up.
    this.left += Math.min(seconds, 0.05);
    // The first frame can come with no time gone by: nothing moved yet, but it will.
    if (this.left < STEP) return true;
    while (this.left >= STEP) {
      this.left -= STEP;
      if (this.torn) this.fly();
      else this.tear();
    }
    const moving =
      this.held ||
      this.tossed ||
      (this.homing && this.torn) ||
      [this.curl, this.yaw, this.lift, this.turn, this.rip].some((s) => Math.abs(s.speed) > 0.01) ||
      Math.hypot(this.x.speed, this.y.speed) > 2 ||
      this.wave > 0.004;
    if (!moving && this.homing && !this.torn) this.reset();
    return moving;
  }

  /** On its way back to the ticket. */
  get returning() {
    return this.homing;
  }

  /** The sheet is on its ticket, flat. */
  get whole() {
    return !this.torn && !this.held && this.homing && this.rip.value === 0;
  }

  pose(): Pose {
    const scale = 1 + 0.05 * this.lift.value;
    const arm = rotate(this.grip, this.turn.value);
    return {
      x: this.x.value - arm.x * scale,
      y: this.y.value - arm.y * scale,
      turn: this.turn.value,
      yaw: this.yaw.value,
      scale,
      lift: this.lift.value,
      strips: this.bend(),
    };
  }

  // The same pose, told from another point of the sheet.
  private hold(grip: Point) {
    const arm = rotate({ x: grip.x - this.grip.x, y: grip.y - this.grip.y }, this.turn.value);
    this.x.value += arm.x;
    this.y.value += arm.y;
    this.grip = grip;
  }

  private reset() {
    this.torn = false;
    for (const s of [this.rip, this.turn, this.curl, this.yaw, this.lift]) s.set(0);
    this.x.set(this.grip.x);
    this.y.set(this.grip.y);
    this.wave = 0;
    this.lag = { x: 0, y: 0 };
  }

  // Still on: the perforation opens from the end nearest to the hand, and the sheet turns
  // around the other one.
  private tear() {
    const pull = this.held
      ? Math.hypot(this.pointer.x - this.grip.x, this.pointer.y - this.grip.y) /
        (TEAR_AT * this.height)
      : 0;
    this.rip.move(this.tossed ? 1.4 : Math.min(pull, 1.4), this.tossed ? 0.45 : 0.12, 1);
    const open = Math.max(0, this.rip.value);
    const fromTop = this.grip.y <= this.height / 2;
    const pivot = { x: 0, y: fromTop ? this.height : 0 };
    const side = fromTop ? 1 : -1;
    this.turn.value = side * open * 8 * RAD;
    const arm = rotate({ x: this.grip.x - pivot.x, y: this.grip.y - pivot.y }, this.turn.value);
    this.x.set(pivot.x + arm.x);
    this.y.set(pivot.y + arm.y);
    this.curl.move(side * open * 0.5, 0.2, 0.7);
    this.yaw.move(-open * 0.25, 0.2, 0.7);
    this.lift.move(open * 0.4, 0.25, 1);
    if (open < 1) return;

    this.torn = true;
    this.tossed = false;
    // The rip is over; a speed left on it would keep the page drawing for ever.
    this.rip.set(1);
    // The fibres let go at once: a jolt runs through the sheet.
    this.curl.speed -= side * 9;
    this.turn.speed = side * 3;
    this.wave = 0.22;
    this.lag = { x: this.x.value - this.pointer.x, y: this.y.value - this.pointer.y };
    if (this.held) this.goalTurn = 10 * RAD;
  }

  private fly() {
    if (this.held) {
      const fade = Math.exp(-STEP / 0.05);
      this.lag = { x: this.lag.x * fade, y: this.lag.y * fade };
      const next = { x: this.pointer.x + this.lag.x, y: this.pointer.y + this.lag.y };
      // The pointer comes in jumps, one per frame: its speed is smoothed.
      const ease = STEP / 0.035;
      this.x.speed += ((next.x - this.x.value) / STEP - this.x.speed) * ease;
      this.y.speed += ((next.y - this.y.value) / STEP - this.y.speed) * ease;
      this.x.value = next.x;
      this.y.value = next.y;
    } else {
      this.x.move(this.goal.x, 0.6, 0.85);
      this.y.move(this.goal.y, 0.6, 0.85);
    }

    // The air: in sheets per second, along the page and along the sheet.
    const air = { x: this.x.speed / this.height, y: this.y.speed / this.height };
    const own = rotate(air, -this.turn.value);
    const speed = Math.hypot(air.x, air.y);

    // The free part of the sheet trails behind the hand.
    const arm = rotate(
      { x: this.width / 2 - this.grip.x, y: this.height / 2 - this.grip.y },
      this.turn.value,
    );
    const trail = clamp((arm.y * air.x - arm.x * air.y) / this.height, 3);
    this.turn.move(this.goalTurn, this.homing ? 0.45 : 0.75, this.homing ? 0.9 : 0.38, trail * 22);

    // At rest it never lies quite flat again, until it is back on its ticket.
    const rest = this.homing ? 0 : 0.3;
    this.curl.move(rest - clamp(own.y * 0.2, 1.3), 0.42, 0.35);
    this.yaw.move(clamp(own.x * 0.09, 0.6), 0.4, 0.45);
    this.lift.move(this.held ? 1 : 0, 0.4, 0.9);
    const ripple = Math.min(0.26, speed * 0.035);
    this.wave += (ripple - this.wave) * (STEP / (ripple > this.wave ? 0.05 : 0.35));
    this.phase += STEP * (9 + Math.min(speed, 8) * 1.5);

    const away = Math.hypot(this.x.value - this.goal.x, this.y.value - this.goal.y);
    const still = Math.hypot(this.x.speed, this.y.speed) < 30;
    if (this.homing && away < 1 && still && Math.abs(this.turn.value) < 0.01) this.reset();
  }

  // The sheet bends from the height it is held at, out to both ends.
  private bend(): Strip[] {
    const size = this.height / STRIPS;
    const from = clamp(this.grip.y / this.height, 1) * STRIPS;
    const slopes = Array.from({ length: STRIPS }, (_, i) => {
      const along = (i + 0.5 - from) / STRIPS;
      const loose = Math.min(1, Math.abs(along) * 2);
      return this.curl.value * along + this.wave * loose * Math.sin(along * 8 - this.phase);
    });
    const strips: Strip[] = [];
    let y = 0;
    let z = 0;
    let gripY = 0;
    let gripZ = 0;
    slopes.forEach((slope, i) => {
      strips.push({ y, z, slope });
      const part = Math.max(0, Math.min(1, from - i));
      gripY += part * size * Math.cos(slope);
      gripZ += part * size * Math.sin(slope);
      y += size * Math.cos(slope);
      z += size * Math.sin(slope);
    });
    // The held point stays under the hand.
    return strips.map((s) => ({
      y: s.y - gripY + this.grip.y,
      z: s.z - gripZ,
      slope: s.slope,
    }));
  }
}
