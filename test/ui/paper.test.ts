import { describe, expect, it } from 'vitest';
import { Paper } from '#ui/paper.ts';

const WIDTH = 180;
const HEIGHT = 320;

function sheet() {
  const paper = new Paper();
  paper.resize(WIDTH, HEIGHT);
  return paper;
}

/** Runs frames until the sheet is still; fails if it never is. */
function rest(paper: Paper) {
  for (let i = 0; i < 1200; i++) if (!paper.advance(1 / 60)) return;
  throw new Error('the sheet never came to rest');
}

/** Where the middle of the sheet is. */
function centre(paper: Paper) {
  const { x, y, turn } = paper.pose();
  return {
    x: x + (WIDTH / 2) * Math.cos(turn) - (HEIGHT / 2) * Math.sin(turn),
    y: y + (WIDTH / 2) * Math.sin(turn) + (HEIGHT / 2) * Math.cos(turn),
  };
}

describe('the stub as paper', () => {
  it('given a first frame with no time gone by, when the stub is tossed, then it still goes', () => {
    const paper = sheet();
    paper.toss({ x: 100, y: 500 }, 0.4);
    expect(paper.advance(0)).toBe(true);
    rest(paper);
    expect(paper.torn).toBe(true);
    expect(centre(paper).x).toBeCloseTo(100, -1);
    expect(centre(paper).y).toBeCloseTo(500, -1);
  });

  it('given a short pull, when it is let go, then the perforation holds and the stub is whole', () => {
    const paper = sheet();
    paper.grab({ x: 90, y: 40 });
    paper.pull({ x: 110, y: 60 });
    for (let i = 0; i < 30; i++) paper.advance(1 / 60);
    expect(paper.torn).toBe(false);
    paper.drop((p) => p);
    rest(paper);
    expect(paper.whole).toBe(true);
  });

  it('given a long pull, when it is held, then the stub comes off and stays under the hand', () => {
    const paper = sheet();
    paper.grab({ x: WIDTH / 2, y: HEIGHT / 2 });
    paper.pull({ x: 300, y: 400 });
    for (let i = 0; i < 120; i++) paper.advance(1 / 60);
    expect(paper.torn).toBe(true);
    // Lifted, it is drawn a little larger: the middle is off by that much.
    expect(Math.abs(centre(paper).x - 300)).toBeLessThan(12);
    expect(Math.abs(centre(paper).y - 400)).toBeLessThan(12);
  });

  it('given a torn stub, when it goes home, then it ends flat on its ticket', () => {
    const paper = sheet();
    paper.toss({ x: 100, y: 500 }, 0.4);
    rest(paper);
    paper.home();
    expect(paper.advance(0)).toBe(true);
    rest(paper);
    expect(paper.whole).toBe(true);
  });
});
