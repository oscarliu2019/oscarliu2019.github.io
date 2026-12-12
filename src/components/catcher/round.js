export const names = ['蛋糕', '拉面'];
export const seats = [-1.075, 1.075];
export const chances = 5;
const swing = 1.49;
export function newRound() {
  return {
    phase: 'aim',
    clock: 0,
    t: 0,
    x: 0,
    angle: 0,
    drop: 0,
    closed: 0,
    pressure: 0,
    flash: 10,
    turn: 0,
    target: -1,
    carried: -1,
    caught: [false, false],
    crowns: [false, false],
    left: chances,
    notice: '抓齐蛋糕和拉面，解锁约会照',
  };
}
const smooth = (t) => t * t * (3 - 2 * t);
function setPhase(g, phase) {
  g.t = 0;
  g.phase = phase;
}
function below(g) {
  return seats.findIndex((x, i) => !g.caught[i] && Math.abs(x - g.x) <= 0.46);
}
export function press(g) {
  if (g.phase === 'aim') {
    g.target = below(g);
    g.start = g.x;
    g.left--;
    setPhase(g, 'lower');
    return 'down';
  }
  if (g.phase === 'grip') {
    g.good = Math.abs(g.pressure - 0.5) <= 0.18;
    if (g.good && Math.abs(g.pressure - 0.5) <= 0.07) g.crowns[g.target] = true;
    g.notice = g.crowns[g.target]
      ? '正中金线！获得小皇冠'
      : g.good
        ? '夹紧啦！'
        : g.pressure < 0.5
          ? '力气小了点，等指针进绿区'
          : '用力过头啦，在绿区收爪';
    setPhase(g, 'close');
    return g.good ? 'yes' : 'no';
  }
}
export function tick(g, delta) {
  g.t += delta;
  g.clock += delta;
  g.flash += delta;
  switch (g.phase) {
    case 'aim':
      g.angle += delta * (g.caught.some(Boolean) ? 1.92 : 1.53);
      g.x = Math.sin(g.angle) * swing;
      break;
    case 'lower':
      g.drop = smooth(Math.min(1, g.t / 0.57));
      if (g.target >= 0) g.x = g.start + (seats[g.target] - g.start) * g.drop;
      if (g.drop === 1) {
        g.pressure = 0;
        g.good = false;
        if (g.target >= 0) setPhase(g, 'grip');
        else {
          g.notice = seats.some((x, i) => g.caught[i] && Math.abs(x - g.x) < 0.46)
            ? '这份已经抓到啦，试试另一边'
            : '扑空啦，等虚线对准目标再按';
          setPhase(g, 'close');
        }
      }
      break;
    case 'grip':
      g.pressure = 0.5 - 0.5 * Math.cos(g.t * (g.caught.some(Boolean) ? 3.28 : 2.68));
      break;
    case 'close':
      g.closed = smooth(Math.min(1, g.t / 0.29));
      if (g.closed === 1) {
        if (g.good) g.carried = g.target;
        setPhase(g, 'lift');
      }
      break;
    case 'lift':
      g.drop = 1 - smooth(Math.min(1, g.t / 0.78));
      if (g.drop === 0) {
        if (g.carried >= 0) {
          g.caught[g.carried] = true;
          g.flash = 0;
          g.notice = g.crowns[g.target]
            ? '完美收爪！' + names[g.target] + '戴上了皇冠'
            : '抓到' + names[g.carried] + '啦！还差' + names[1 - g.carried];
        }
        g.carried = -1;
        setPhase(g, 'open');
      }
      break;
    case 'open':
      g.closed = 1 - smooth(Math.min(1, g.t / 0.28));
      if (g.closed === 0) {
        const win = g.caught.every(Boolean);
        if (win) g.flash = 0;
        g.angle = Math.asin(g.x / swing);
        if (g.x > 0) g.angle = Math.PI - g.angle;
        setPhase(g, win ? 'win' : g.left === 0 ? 'lost' : 'aim');
      }
      break;
    default:
      break;
  }
  g.win = g.phase === 'win';
  g.active = g.phase === 'aim';
  g.aligned = below(g) >= 0;
}
