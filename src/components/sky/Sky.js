import { useEffect, useState, useRef } from 'react';
import { ArrowLeft, RotateCcw, Pause, VolumeX, Volume2, Plane, Maximize, Minimize } from 'lucide-react';
import { world, routes } from './world';
import './sky.css';

export default function Sky({ onGoBack, music, toggleMusic }) {
  const canvas = useRef(),
    engine = useRef();
  const [hud, set] = useState({ mode: 'hangar', route: 0 }),
    [error, fail] = useState(false),
    [clear, hide] = useState(false);
  const [best, record] = useState(() =>
    routes.map((_, i) => {
      try {
        return Number(localStorage.getItem('sky.best' + i)) || 0;
      } catch {
        return 0;
      }
    }),
  );
  const { mode, route, hits, passed, x, next, progress, feedback } = hud;
  useEffect(() => {
    try {
      engine.current = world(canvas.current, set);
    } catch (e) {
      console.error(e);
      fail(true);
    }
    return () => engine.current?.dispose();
  }, []);
  useEffect(() => {
    if (mode !== 'done' || hits <= best[route]) return;
    record(best.map((n, i) => (i === route ? hits : n)));
    try {
      localStorage.setItem('sky.best' + route, hits);
    } catch {}
  }, [mode, hits, route, best]);
  const hangar = mode === 'hangar';
  return (
    <main className="sky">
      <canvas ref={canvas} aria-label="云海方舟，拖动旋转，双指缩放" />
      {!clear && (
        <div className="sky-head">
          <button aria-label="返回大厅" onClick={onGoBack}>
            <ArrowLeft />
          </button>
          <strong>
            YUAN <i>/</i> 07
          </strong>
          <button aria-label={music ? '关闭音乐' : '开启音乐'} onClick={toggleMusic}>
            {music ? <Volume2 /> : <VolumeX />}
          </button>
          {hangar ? (
            <button aria-label="隐藏界面" onClick={() => hide(true)}>
              <Maximize />
            </button>
          ) : (
            mode === 'air' && (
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
            <span>浮空母舰 &nbsp; / &nbsp; 回港飞行</span>
            <h1>云海方舟</h1>
            <small>拖动环视 · 双指或滚轮缩放</small>
          </div>
          <footer className="sky-dock">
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
            <p>滑动或按方向键穿环 · 命中 5 个即可过关</p>
            <div className="sky-actions">
              <button aria-label="重置视角" onClick={() => engine.current.hangar()}>
                <RotateCcw size={19} />
              </button>
              <button className="sky-launch" onClick={() => engine.current.start()}>
                <Plane size={19} />
                开始飞行
              </button>
            </div>
          </footer>
        </>
      ) : mode === 'air' ? (
        <>
          <div className="sky-score">
            <b>穿环 {hits} / 8</b>
            <span>{passed === 8 ? '自动着陆' : routes[route]}</span>
            <i style={{ width: 100 * progress + '%' }} />
          </div>
          <div className="sky-guide">
            <b>{feedback || (passed === 8 ? '准备着陆' : '左右滑动，对齐金色标记')}</b>
            <div className="sky-track">
              <i style={{ left: 50 + next * 11 + '%' }} />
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
              穿过 {hits} 个光环 · 最佳 {best[route]} 个
            </p>
            <button
              className="sky-launch"
              onClick={() => (mode === 'paused' ? engine.current.pause() : engine.current.start())}
            >
              {mode === 'paused' ? '继续飞行' : '再飞一次'}
            </button>
            <button onClick={() => engine.current.hangar()}>回到观景台</button>
          </div>
        )
      )}
    </main>
  );
}
