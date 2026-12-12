import { useEffect, useState, useRef } from 'react';
import {
  ArrowLeft,
  RotateCcw,
  Pause,
  VolumeX,
  Volume2,
  Zap,
  Plane,
  Maximize,
  Minimize,
} from 'lucide-react';
import { world } from './world';
import { routes, earnsPaint } from './flight';
import { paints } from './ship';
import './sky.css';
import DuelHUD from './DuelHUD';

function read(key) {
  try {
    return Number(localStorage.getItem('sky.' + key)) || 0;
  } catch {
    return 0;
  }
}
function save(key, value) {
  try {
    localStorage.setItem('sky.' + key, value);
  } catch {}
}
const views = ['全舰', '温室', '风扇', '机库'];
const viewNames = ['云海方舟', '空中花园', '升力风扇', '飞船机库'];
export default function Sky({ onGoBack, music, toggleMusic }) {
  const canvas = useRef(),
    engine = useRef();
  const [hud, set] = useState({ mode: 'hangar', route: 0 }),
    [error, fail] = useState(false),
    [clear, hide] = useState(false);
  const [best, record] = useState(() => routes.map((_, i) => read('best' + i)));
  const [pointsBest, recordPoints] = useState(() => routes.map((_, i) => read('points' + i)));
  const [owned, collect] = useState(() => [true, ...routes.map((_, i) => !!read('unlock' + i))]);
  const [paint, setPaint] = useState(() => (owned[read('paint')] ? read('paint') : 0));
  const [preview, choose] = useState(paint);
  const [reward, unlock] = useState(0);
  const {
    mode,
    route,
    hits,
    passed,
    x,
    next,
    progress,
    feedback,
    points,
    combo,
    stars,
    star,
    view = 0,
  } = hud;
  useEffect(() => {
    if (mode !== 'done') return;
    if (points > pointsBest[route]) {
      recordPoints(pointsBest.map((n, i) => (i === route ? points : n)));
      save('points' + route, points);
    }
    if (earnsPaint({ hits, stars }) && !owned[route + 1]) {
      save('unlock' + route, 1);
      collect(owned.map((old, i) => old || i === route + 1));
      unlock(route + 1);
    }
  }, [mode, route, points, pointsBest, stars, hits, owned]);
  const equip = (id) => {
    setPaint(id);
    save('paint', id);
    choose(id);
    engine.current.dress(id);
  };
  const focus = (id) => {
    choose(paint);
    engine.current.dress(paint);
    engine.current.hangar(id);
  };
  const audio = useRef(null);
  const lastGate = useRef(0);
  useEffect(
    () => () => {
      audio.current?.close();
    },
    [],
  );
  useEffect(() => {
    if (mode !== 'air' || passed === lastGate.current) return;
    lastGate.current = passed;
    if (!music || !passed || !audio.current) return;
    const ac = audio.current;
    const chord = !hud.bonus
      ? [196]
      : hud.bonus >= 240
        ? [660, 988, 1320]
        : [440 * Math.pow(2, Math.min(combo - 1, 7) / 12)];
    chord.forEach((freq, i) => {
      const osc = ac.createOscillator(),
        gain = ac.createGain(),
        when = ac.currentTime + i * 0.062;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, when);
      gain.gain.linearRampToValueAtTime(0.055, when + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.29);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(when);
      osc.stop(when + 0.31);
    });
  }, [mode, music, passed, hud.bonus, combo]);
  const audible = useRef(music);
  audible.current = music;
  function cue(event) {
    const ac = audio.current;
    if (!ac || !audible.current || ac.state !== 'running') return;
    const [hz, tail, length, vol] = {
      alert: [320, 620, 0.44, 0.07],
      surge: [1450, 117, 0.43, 0.102],
      hit: [840, 1260, 0.063, 0.025],
      hurt: [177, 57, 0.32, 0.081],
      roll: [225, 1244, 0.31, 0.06],
      break: [780, 107, 0.27, 0.072],
      up: [452, 1550, 0.56, 0.07],
    }[event];
    const o = ac.createOscillator(),
      g = ac.createGain(),
      t = ac.currentTime;
    o.type = event === 'hit' ? 'sine' : 'triangle';
    o.frequency.setValueAtTime(hz, t);
    o.frequency.exponentialRampToValueAtTime(tail, t + length);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.009);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    o.connect(g);
    g.connect(ac.destination);
    o.start(t);
    o.stop(t + length + 0.01);
  }
  const unlockAudio = () => {
    if (music && window.AudioContext)
      try {
        audio.current = audio.current || new AudioContext();
        audio.current.resume().catch(() => {});
      } catch {}
  };
  const combat = () => {
    unlockAudio();
    engine.current.dress(paint);
    engine.current.battle();
  };
  const launch = () => {
    unlockAudio();
    lastGate.current = 0;
    unlock(0);
    engine.current.dress(paint);
    engine.current.start();
  };
  useEffect(() => {
    try {
      engine.current = world(canvas.current, set, cue);
      if (window.location.hash === '#sky/duel') engine.current.battle();
    } catch (e) {
      console.error(e);
      fail(true);
    }
    return () => engine.current?.dispose();
  }, []);
  useEffect(() => {
    if (mode !== 'done' || hits <= best[route]) return;
    record(best.map((n, i) => (i === route ? hits : n)));
    save('best' + route, hits);
  }, [mode, hits, route, best]);
  useEffect(() => {
    engine.current?.dress(paint);
  }, [paint]);
  useEffect(() => {
    engine.current?.frameModel(clear);
  }, [clear]);
  const hangar = mode === 'hangar';
  return (
    <main className={hud.duel ? 'sky skyline' : clear ? 'sky unobstructed' : 'sky'}>
      <canvas
        ref={canvas}
        aria-label={hud.duel ? '按住拖过多架敌机，松手闪击，点翻滚反击' : '云海方舟，拖动旋转，双指缩放'}
        onPointerDown={() => {
          if (hud.duel) unlockAudio();
        }}
        onKeyDown={() => {
          if (hud.duel) unlockAudio();
        }}
      />
      {!clear && (
        <div className="sky-head">
          <button aria-label="返回大厅" onClick={onGoBack}>
            <ArrowLeft />
          </button>
          <strong>
            {hud.duel ? (
              <>
                <i>Y</i> / 夜城追击
              </>
            ) : (
              <>
                YUAN <i>/</i> 07
              </>
            )}
          </strong>
          <button aria-label={music ? '关闭音乐' : '开启音乐'} onClick={toggleMusic}>
            {music ? <Volume2 /> : <VolumeX />}
          </button>
          {hangar ? (
            <button aria-label="隐藏界面" onClick={() => hide(true)}>
              <Maximize />
            </button>
          ) : (
            (mode === 'air' || (hud.duel && !hud.frozen && ['ready', 'live'].includes(hud.duel.phase))) && (
              <button aria-label="暂停飞行" onClick={() => engine.current.pause()}>
                <Pause />
              </button>
            )
          )}
        </div>
      )}
      {clear && (
        <button className="sky-clear" aria-label="显示界面" onClick={() => hide(false)}>
          <Minimize />
        </button>
      )}
      {error ? (
        <div className="sky-summary">
          <h2>无法启动 3D 画面</h2>
          <p>需要支持 WebGL 2 的浏览器。</p>
          <button onClick={onGoBack}>返回大厅</button>
        </div>
      ) : hangar && !clear ? (
        <>
          <div className="sky-title">
            <span>浮空母舰 &nbsp; / &nbsp; 云海空战</span>
            <h1>{viewNames[view]}</h1>
            <small>拖动环视 · 双指或滚轮缩放</small>
          </div>
          <nav className="sky-views" aria-label="观景位置">
            {views.map((name, i) => (
              <button key={name} aria-pressed={view === i} onClick={() => focus(i)}>
                {name}
              </button>
            ))}
          </nav>
          <footer className="sky-dock">
            {view === 3 ? (
              <>
                <div className="sky-paints">
                  {paints.map(([name, c], i) => (
                    <button
                      key={name}
                      aria-pressed={preview === i}
                      onClick={() => {
                        choose(i);
                        engine.current.dress(i);
                      }}
                    >
                      <i style={{ background: '#' + c.toString(16).padStart(6, '0') }} />
                      {name}
                      <small>{!owned[i] ? '预览' : paint === i ? '使用中' : '已解锁'}</small>
                    </button>
                  ))}
                </div>
                <p>
                  {owned[preview]
                    ? '选好涂装，回到甲板选择航线'
                    : routes[preview - 1] + '单局过 5 环，含 2 个蓝星环'}
                </p>
                <div className="sky-actions">
                  <button onClick={() => focus(0)}>返回</button>
                  <button
                    className="sky-launch"
                    onClick={() => {
                      if (owned[preview]) equip(preview);
                      else engine.current.season(preview - 1);
                      engine.current.dress(owned[preview] ? preview : paint);
                      engine.current.hangar();
                    }}
                  >
                    {owned[preview] ? '使用这套涂装' : '去挑战这条航线'}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="sky-routes">
                  {routes.map((n, i) => (
                    <button key={i} aria-pressed={route === i} onClick={() => engine.current.season(i)}>
                      {n}
                      <small>
                        {['轻松', '进阶', '极速'][i]} · {best[i]}/8
                      </small>
                    </button>
                  ))}
                </div>
                <p>
                  {view === 0
                    ? '夜城追击 · 空战闯三波，穿环赢涂装'
                    : owned[route + 1]
                      ? '已解锁「' + paints[route + 1][0] + '」 · 最高 ' + pointsBest[route] + ' 分'
                      : '过 5 环通关 · 其中有 2 个蓝星环就送涂装'}
                </p>
                <div className="sky-actions">
                  <button aria-label="重置视角" onClick={() => focus(0)}>
                    <RotateCcw size={19} />
                  </button>
                  <button className="sky-launch cruise" onClick={launch}>
                    <Plane size={19} />
                    穿环飞行
                  </button>
                  <button className="battle-launch" onClick={combat}>
                    <Zap size={17} fill="currentColor" />
                    空战出击
                  </button>
                </div>
              </>
            )}{' '}
          </footer>
        </>
      ) : hud.duel ? (
        <DuelHUD
          hud={hud}
          engine={engine.current}
          back={() => focus(0)}
          replay={combat}
          unlockAudio={unlockAudio}
        />
      ) : mode === 'air' ? (
        <>
          <div className="sky-score">
            <b>穿环 {hits} / 8</b>
            <span className="sky-stars">★ {stars}/3</span>
            <span>{points} 分</span>
            <i style={{ width: 100 * progress + '%' }} />
          </div>
          {combo >= 2 && passed < 8 && (
            <div className="sky-combo" key={combo}>
              {combo} 连穿
            </div>
          )}
          <div className="sky-guide">
            <b>
              {feedback ||
                (passed === 8
                  ? '自动着陆'
                  : star != null
                    ? '二选一 · 蓝星环更窄，穿过会加速'
                    : '左右滑动或按方向键，对齐金环')}
            </b>
            <div className="sky-track">
              <i style={{ left: 50 + next * 11 + '%' }} />
              {star != null && (
                <strong className="sky-branch" style={{ left: 50 + star * 11 + '%' }}>
                  ★
                </strong>
              )}
              <Plane size={24} style={{ left: 50 + x * 11 + '%' }} />
            </div>
          </div>
        </>
      ) : (
        !hangar && (
          <div className="sky-summary">
            <small>
              {routes[route]} · {passed}/8 航标
            </small>
            <h2>
              {mode === 'paused'
                ? '飞行暂停'
                : hits === 8
                  ? '完美着陆'
                  : hits >= 5
                    ? '回港成功'
                    : '已着陆，再试一次'}
            </h2>
            <p>
              {points} 分 · 蓝星环 {stars} · 正中 {hud.centers} · 最佳 {pointsBest[route]} 分
            </p>
            <button
              className="sky-launch"
              onClick={() => (mode === 'paused' ? engine.current.pause() : launch())}
            >
              {mode === 'paused' ? '继续飞行' : '再飞一次'}
            </button>
            {mode === 'done' && reward > 0 && (
              <button
                className="sky-reward"
                onClick={() => {
                  equip(reward);
                  engine.current.hangar(3);
                }}
              >
                换上新涂装 · {paints[reward][0]}
              </button>
            )}
            <button onClick={() => focus(0)}>回到观景台</button>
          </div>
        )
      )}
    </main>
  );
}
