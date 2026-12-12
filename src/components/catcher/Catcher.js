import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, Heart, RotateCcw, Volume2, VolumeX, Camera, ArrowDown, Hand } from 'lucide-react';
import { makeStage } from './stage';
import { names, newRound, press, tick } from './round';
import './catcher.css';

function savePhoto(canvas, left, crowns) {
  const sheet = document.createElement('canvas');
  sheet.width = 1080;
  sheet.height = 1220;
  const c = sheet.getContext('2d');
  c.fillStyle = '#fff9e9';
  c.fillRect(0, 0, 1080, 1220);
  const sky = c.createLinearGradient(0, 0, 0, 1000);
  sky.addColorStop(0, '#86d3df');
  sky.addColorStop(1, '#fff6cf');
  c.fillStyle = sky;
  c.fillRect(50, 50, 980, 942);
  c.drawImage(canvas, 0, canvas.height * 0.11, canvas.width, canvas.height * 0.89, 50, 50, 980, 942);
  c.textAlign = 'center';
  c.fillStyle = '#783744';
  c.font = 'bold 62px sans-serif';
  c.fillText(crowns === 2 ? '双皇冠  ♥  完美约会' : '蛋糕  ♥  拉面', 540, 1092);
  c.fillStyle = '#b7625d';
  c.font = 'bold 33px sans-serif';
  c.fillText(
    '圆猪乐园   /   ' + new Date().toLocaleDateString('zh-CN') + '   /   ' + (5 - left) + ' 次抓齐',
    540,
    1163,
  );
  const a = document.createElement('a');
  a.download = '圆猪乐园-心动合影.png';
  a.href = sheet.toDataURL();
  a.click();
}

export default function Catcher({ onGoBack, music, toggleMusic }) {
  const canvas = useRef(),
    game = useRef(newRound()),
    stage = useRef(),
    sound = useRef(),
    meter = useRef(),
    drag = useRef();
  const [view, update] = useState(() => newRound());
  const [failed, fail] = useState(false);
  const action = useRef();
  const show = () => update({ ...game.current, caught: [...game.current.caught] });
  const tone = (which) => {
    if (!music || !window.AudioContext || !which) return;
    try {
      const ac = sound.current || (sound.current = new AudioContext());
      if (ac.state === 'suspended') ac.resume();
      const seq = {
        down: [520, 390],
        yes: [520, 656, 784, 1046],
        no: [330, 247],
        win: [659, 784, 988, 1047, 1318],
      }[which];
      seq.forEach((hz, i) => {
        const t = ac.currentTime + 0.095 * i,
          osc = ac.createOscillator(),
          vol = ac.createGain();
        osc.frequency.value = hz;
        vol.gain.setValueAtTime(0.055, t);
        vol.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
        osc.connect(vol);
        vol.connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.31);
      });
    } catch {
      /* Audio is optional. */
    }
  };
  action.current = () => {
    const g = game.current;
    if (g.phase === 'lost' || g.phase === 'win') {
      game.current = newRound();
      show();
      return;
    }
    const cue = press(g);
    if (cue) {
      tone(cue);
      show();
    }
  };
  const victory = useRef();
  victory.current = () => tone('win');
  useEffect(() => {
    let frame,
      prev = performance.now();
    try {
      stage.current = makeStage(canvas.current);
    } catch {
      fail(true);
      return;
    }
    const loop = (now) => {
      const g = game.current,
        old = g.phase;
      const delta = Math.min(0.06, Math.max(0, (now - prev) / 1000));
      prev = now;
      tick(g, delta);
      if (old !== g.phase) {
        show();
        if (g.win) victory.current();
      }
      if (meter.current) meter.current.style.left = 100 * g.pressure + '%';
      stage.current.render(g);
      frame = requestAnimationFrame(loop);
    };
    const keys = (e) => {
      if (e.code === 'Space' && e.target.tagName !== 'BUTTON') {
        e.preventDefault();
        if (!e.repeat) action.current();
      }
    };
    frame = requestAnimationFrame(loop);
    window.addEventListener('keydown', keys);
    return () => {
      window.removeEventListener('keydown', keys);
      cancelAnimationFrame(frame);
      stage.current.dispose();
      if (sound.current) {
        sound.current.close();
        sound.current = null;
      }
    };
  }, []);
  const { phase, left, caught, notice } = view;
  const won = phase === 'win',
    lost = phase === 'lost',
    ready = phase === 'aim',
    grip = phase === 'grip';
  const label =
    won || lost ? '再来一局' : grip ? '收爪' : ready ? '下爪' : phase === 'lower' ? '下降中' : '收爪中';
  const crowns = view.crowns.filter(Boolean).length;
  const hint = won
    ? '滑动选角度，拍张纪念照'
    : lost
      ? '代币用完啦，差一点就抓齐了'
      : grip
        ? '绿区收爪，正中金线得皇冠'
        : phase === 'lower'
          ? '准备收爪…'
          : notice;
  return (
    <section className="catcher" aria-label="心动夹夹乐">
      <div className="cc-shell">
        <div className="cc-top">
          <button onClick={onGoBack} aria-label="返回大厅">
            <ChevronLeft />
          </button>
          <h1>{won ? (crowns === 2 ? '双皇冠约会！' : '约会套餐集齐啦') : '心动夹夹乐'}</h1>
          <button onClick={toggleMusic} aria-label={music ? '关闭音乐' : '开启音乐'}>
            {music ? <Volume2 /> : <VolumeX />}
          </button>
        </div>
        {failed ? (
          <p>当前浏览器没能启动 3D 画面。请用支持 WebGL 2 的浏览器打开。</p>
        ) : (
          <div className="cc-cabinet">
            <div className="cc-status">
              <div className="cc-tickets">
                <i>★</i> × {left}
              </div>
              {names.map((n, i) => (
                <span key={n} className={caught[i] ? 'cc-done' : ''}>
                  <Heart size={17} fill={caught[i] ? 'currentColor' : 'none'} />
                  {n}
                </span>
              ))}
            </div>
            <div className="cc-glass">
              <canvas
                ref={canvas}
                aria-label="3D 夹物机"
                onPointerDown={(e) => {
                  if (won) {
                    drag.current = e.clientX;
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }
                }}
                onPointerMove={(e) => {
                  if (won && drag.current != null) {
                    game.current.turn += (e.clientX - drag.current) * 0.015;
                    drag.current = e.clientX;
                  }
                }}
                onPointerUp={() => (drag.current = null)}
                onPointerCancel={() => (drag.current = null)}
              />
              {grip && (
                <div className="cc-gauge">
                  <div />
                  <i ref={meter} />
                </div>
              )}
            </div>
            <div className="cc-panel">
              <div role="status">{hint}</div>
              <div className="cc-buttons">
                {won && (
                  <button
                    className="cc-photo"
                    onClick={() => {
                      stage.current.render(game.current, true);
                      savePhoto(canvas.current, left, crowns);
                    }}
                  >
                    <Camera size={21} />
                    保存照片
                  </button>
                )}
                <button
                  className="cc-press"
                  disabled={!ready && !lost && !won && !grip}
                  onClick={() => action.current()}
                >
                  {won || lost ? <RotateCcw size={20} /> : grip ? <Hand /> : <ArrowDown />}
                  {label}
                </button>
              </div>
            </div>
          </div>
        )}
        <div className="cc-note">
          {won
            ? '下次约会，一起去吃吧'
            : lost
              ? '每局都有 5 枚代币'
              : grip
                ? '指针会来回走，不着急'
                : '对准目标下爪  ·  指针进绿区时收爪'}
        </div>
      </div>
    </section>
  );
}
