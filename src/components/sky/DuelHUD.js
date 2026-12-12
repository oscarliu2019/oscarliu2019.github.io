import { useEffect, useState } from 'react';
import { Orbit, Zap, HeartPulse, Focus, Wind, RotateCcw } from 'lucide-react';
import { gear, waves } from './duel';
import './duel.css';

const icons = [Zap, Focus, HeartPulse, Wind];
const at = ([left, top]) => ({ left, top });
function bestOf(route) {
  try {
    return Number(localStorage.getItem('sky.duel.' + route)) || 0;
  } catch {
    return 0;
  }
}
export default function DuelHUD({ hud, engine, back, replay, unlockAudio }) {
  const { duel: d, frozen, route } = hud;
  const [best, record] = useState(() => bestOf(route));
  const count = d.links.length;
  const coarse = window.matchMedia('(pointer:coarse)').matches;
  const end = ['won', 'lost'].includes(d.phase);
  const ready = d.phase === 'ready';
  const win = d.phase === 'won';
  const boss = d.foes.find((f) => f.boss);
  const perfect = d.threats.some((t) => t.perfect) && !d.cool;
  const danger = d.threats.some((t) => t.near && t.t > 0.32);
  useEffect(() => {
    if (end && d.points > best) {
      record(d.points);
      try {
        localStorage.setItem('sky.duel.' + route, d.points);
      } catch {}
    }
  }, [end, best, d.points, route]);
  const blur = (e) => e.currentTarget.blur();
  return (
    <section className="battle" aria-label="云海空战">
      {d.flash > 0.91 && <div className="battle-hurt" />}
      <div className="battle-info">
        <div className="battle-stats">
          <b>
            <i>0{d.round + 1}</i>　{waves[d.round]}
          </b>
          <strong>{String(d.points).padStart(5, '0')}</strong>
        </div>
        <div className="battle-hull" aria-label={'能量 ' + d.hp + ' / ' + d.max}>
          {Array.from({ length: d.max }, (_, i) => (
            <i key={i} className={d.hp > i ? 'lit' : ''} />
          ))}
        </div>
        {boss && (
          <div className="battle-boss">
            <i style={{ width: (100 * boss.hp) / boss.max + '%' }} />
            <b>
              {boss.hp <= boss.max / 2 ? '暴走 · ' : ''}
              {Math.ceil((100 * boss.hp) / boss.max)}%
            </b>
          </div>
        )}
      </div>
      {!end && !frozen && d.phase !== 'upgrade' && (
        <>
          {d.storm && (
            <div
              className={'city-wave' + (d.storm.safe ? ' safe' : '')}
              style={{
                '--mid': d.storm.x + 'px',
                '--gap': d.storm.half + 'px',
                '--sweep': d.jet[1] - 154 * (1 - d.storm.progress) + 'px',
              }}
            >
              <i />
              <span>⌄</span>
              <i />
            </div>
          )}
          {d.foes.map((f) => (
            <div
              key={f.id}
              className={
                'battle-foe' +
                (d.links.includes(f.id) ? ' tagged' : '') +
                (f.wind > 0.53 ? ' charging' : '')
              }
              style={{ ...at(f.pos), '--above': (f.boss ? 1.89 : 0.72) * d.unit + 'px' }}
            >
              {d.links.includes(f.id) && (
                <strong>{f.boss ? '×' + count : d.links.indexOf(f.id) + 1}</strong>
              )}
              {!f.boss && (
                <div>
                  <i style={{ width: (f.hp / f.max) * 100 + '%' }} />
                </div>
              )}
            </div>
          ))}
          {d.threats.map((t) => (
            <div
              key={t.id}
              className={'battle-flare' + (t.perfect && !d.cool ? ' perfect' : t.near ? ' close' : '')}
              style={{ ...at(t.pos), width: d.unit * (1.2 + (1 - t.t) * 1.8), opacity: 0.43 + 0.56 * t.t }}
            />
          ))}
          <div
            className={'battle-aim' + (d.lock !== null ? ' locked' : '')}
            style={{ ...at(d.aim), width: d.unit * d.range * 1.46, height: d.vertical * d.range * 1.21 }}
          >
            <i />
            <i />
            <i />
            <i />
          </div>
          {d.storm ? (
            <div className="battle-combo warn">
              {d.storm.safe ? '已入安全区' : '横扫 · 移入蓝区'}　{d.storm.left.toFixed(1)}s
            </div>
          ) : d.escaped > 0 ? (
            <div className="battle-combo">闪避成功 +150</div>
          ) : d.surge > 0 ? (
            <div className="battle-combo flash-combo">{d.volley} 重闪击</div>
          ) : d.perfect > 0 ? (
            <div className="battle-combo">完美反击 +120</div>
          ) : (
            d.combo >= 3 && <div className="battle-combo">{d.combo} 连击</div>
          )}
          {count > 0 && (
            <div className="arc-meter" style={{ ...at(d.aim), marginTop: d.vertical * 0.81 + 7 }}>
              {[0, 1, 2, ...(count > 3 ? [3] : [])].map((i) => (
                <i key={i} className={i < count ? 'full' : ''} />
              ))}
            </div>
          )}
          {d.phase === 'clear' ? (
            <strong className="battle-clear">{d.round === 2 ? '空域已清空' : '突破成功'}</strong>
          ) : (
            <div className="battle-bottom">
              <div className={'battle-tip' + (danger ? ' danger' : '')}>
                <b>
                  {d.storm
                    ? d.storm.safe
                      ? '保持位置'
                      : '移入蓝区或翻滚'
                    : ready
                      ? '按住拖动，松手闪击'
                      : perfect
                        ? '现在翻滚！'
                        : d.roll > 0
                          ? '翻滚中'
                          : danger
                            ? d.cool
                              ? '移开躲避'
                              : '翻滚反击'
                            : count
                              ? count + ' 重锁定 · 松手闪击'
                              : !d.charged
                                ? '闪击恢复中'
                                : boss
                                  ? '跟住首领，蓄满三重'
                                  : '扫过敌机，松手闪击'}
                </b>
                <span>
                  {d.storm
                    ? '红光掠过前躲开'
                    : danger && !d.cool
                      ? '光圈变金时翻滚，触发完美反击'
                      : coarse
                        ? boss
                          ? '持续按住蓄力 · 红球靠近时翻滚'
                          : '划过多架可连锁 · 三重清除红球'
                        : '鼠标拖动或方向键 + X · 空格翻滚'}
                </span>
              </div>
              <button
                className={perfect ? 'battle-roll perfect' : 'battle-roll'}
                aria-label="翻滚反击"
                disabled={d.cool > 0 || ready}
                onPointerDown={(e) => {
                  e.preventDefault();
                  engine.dodge();
                }}
                onClick={(e) => {
                  if (!e.detail) engine.dodge();
                  blur(e);
                }}
              >
                <Orbit size={25} />
                {d.cool > 0 ? d.cool.toFixed(1) + 's' : '翻滚'}
              </button>
            </div>
          )}
        </>
      )}
      {d.phase === 'upgrade' && (
        <div className="battle-shade">
          <div className="battle-panel">
            <small>突破成功　/　下一波</small>
            <h2>{waves[d.round + 1]}</h2>
            <p>选一个升级，立即继续</p>
            <div className="battle-upgrades">
              {gear.map((item, i) => {
                if (d.skills.includes(i)) return null;
                const Icon = icons[i];
                return (
                  <button
                    key={i}
                    onClick={() => {
                      unlockAudio();
                      engine.pick(i);
                    }}
                  >
                    <Icon size={21} />
                    <b>{item.name}</b>
                    <span>{item.info}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
      {(end || frozen) && (
        <div className="battle-shade">
          <div className="battle-panel">
            <small>夜城追击　/　{['日落', '极光', '夜航'][route]}</small>
            <h2>{frozen ? '空战暂停' : win ? '风暴领主已击败' : '能量耗尽'}</h2>
            <strong className="battle-total">
              {d.points} <em>分</em>
            </strong>
            <p>
              击败 {d.kills} 架 · {d.top} 连击 · 最高 {d.maxLinks} 重闪击
            </p>
            <p>{frozen ? '按住扫过目标，松手闪击。三重以上可清除红球。' : '本航线最佳 ' + best + ' 分'}</p>
            <button className="sky-launch" onClick={() => (frozen ? engine.pause() : replay())}>
              <RotateCcw size={18} />
              {frozen ? '继续空战' : '再战一局'}
            </button>
            <button onClick={back}>回到观景台</button>
          </div>
        </div>
      )}
    </section>
  );
}
