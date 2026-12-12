import { useEffect, useRef, useState } from 'react';
import {
  Heart,
  Music2,
  Shuffle,
  VolumeX,
  Gamepad2,
  ChevronRight,
  Gift,
  History,
  Mail,
  Orbit,
} from 'lucide-react';
import './GameLobby.css';
import { nextPack, packs, unpack } from './postcards';

export const games = [
  ['post', '默契邮局', '双人', '三题一封信', '/images/post.svg'],
  ['sky', '云海方舟', '休闲', '3D 空战', '/images/sky.webp'],
  ['catcher', '心动夹夹乐', '休闲', '3D 夹物', '/images/catcher.webp'],
  ['matchThree', '吉伊消消乐', '休闲', '三消', 66],
  ['sevenGhostGame', '和狮萨一起来玩7怪523', '纸牌', '7 怪 523', 76],
  ['duiduipengGame', '吉伊对对碰', '休闲', '配对', 365],
  ['blackjackGame', '和狮萨宝宝玩21点', '纸牌', '21 点', 353],
  ['detectiveGame', '一句话侦探', '动脑', '推理', 43],
  ['turtleSoupGame', '海龟汤', '动脑', '猜谜', 61],
  ['rockGrassBadgeGame', '精灵弹珠救援', '休闲', '弹珠', '/images/rock/shuiling.png'],
  ['twentyFourGame', '和绵绵玩24点', '纸牌', '24 点', 27],
  ['chiikawaQuiz', 'Chiikawa知识问答', '动脑', '问答', 78],
  ['zhenhuanQuiz', '甄嬛传知识问答', '动脑', '问答', 144],
  ['whatToEatToday', '今天吃什么', '日常', '美食', 170],
  ['messageToPig', '想对猪说的话', '日常', '信箱', '23birthday'],
].map(([id, title, type, tag, img]) => ({
  id,
  title,
  type,
  tag,
  src: process.env.PUBLIC_URL + (String(img).startsWith('/') ? img : '/images/chiikawa/' + img + '.webp'),
}));
const filters = ['全部', '双人', '休闲', '动脑', '纸牌', '日常', '收藏'];
const read = (key) => {
  try {
    return window.localStorage.getItem('park.' + key);
  } catch {
    return null;
  }
};
const save = (key, v) => {
  try {
    window.localStorage.setItem('park.' + key, v);
  } catch {
    /* Optional preference */
  }
};
function GameLobby({ onStartGame, onMusic, music, filter, setFilter }) {
  const [faves, setFaves] = useState(() => (read('faves') || '').split(',').filter(Boolean));
  const [secret, reveal] = useState(false);
  const count = useRef(0),
    timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  const visible = games.filter(
    (g) =>
      filter === '全部' ||
      (filter === '收藏'
        ? faves.includes(g.id)
        : filter === '双人'
          ? ['post', 'twentyFourGame', 'catcher', 'whatToEatToday'].includes(g.id)
          : g.type === filter),
  );
  let sent = [];
  try {
    sent = JSON.parse(read('post') || '[]')
      .map(unpack)
      .filter(Boolean);
  } catch {}
  const tonight = packs[nextPack(sent)][0];
  const recent = games.find((g) => g.id === read('last'));
  function open(g) {
    onStartGame(g.id);
  }
  function heart(g) {
    const list = faves.includes(g.id) ? faves.filter((id) => id !== g.id) : [...faves, g.id];
    setFaves(list);
    save('faves', list.join(','));
  }
  function celebrate() {
    if (++count.current < 5) return;
    count.current = 0;
    reveal(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => reveal(false), 3400);
  }
  return (
    <main className="game-lobby">
      <div className="park-inner">
        <header className="park-head">
          <button className="park-title" onClick={celebrate}>
            <Gamepad2 size={28} />
            圆猪乐园
          </button>
          <button className="park-music" onClick={onMusic} aria-label="音乐播放器">
            {music ? <Music2 size={20} /> : <VolumeX size={20} />}
          </button>
        </header>
        {secret && (
          <div role="status" className="park-surprise">
            <Gift />
            猪一头23岁生日快乐🎂！
          </div>
        )}
        {filter === '全部' && (
          <div className="park-special">
            <button className="featured mail-feature" onClick={() => open(games[0])}>
              <img alt="" src={games[0].src} />
              <small>
                <Mail size={15} /> 双人 · 可异地
              </small>
              <b>默契邮局</b>
              <em>{tonight}</em>
              <span>这封信 · {tonight}</span>
              <i>
                一起选 <ChevronRight size={16} />
              </i>
            </button>
            <button className="featured sky-feature" onClick={() => open(games[1])}>
              <img alt="" src={games[1].src} />
              <small>
                <Orbit size={16} /> 3D · 空战
              </small>
              <b>云海方舟</b>
              <span>夜城追击 · 松手连锁闪击</span>
              <i>
                去登舰 <ChevronRight size={16} />
              </i>
            </button>
          </div>
        )}
        {recent && (
          <button className="park-last" onClick={() => open(recent)}>
            <History size={17} /> 最近玩过 <b>{recent.title}</b>
            <ChevronRight size={17} />
          </button>
        )}
        <div className="park-row">
          <h1 onClick={celebrate}>Chiikawa的游戏屋</h1>
          <button
            onClick={() => open(visible[Math.floor(Math.random() * visible.length)])}
            disabled={!visible.length}
          >
            <Shuffle size={16} />
            随机玩
          </button>
        </div>
        <nav className="park-tabs" aria-label="游戏分类">
          {filters.map((f) => (
            <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {f}
            </button>
          ))}
        </nav>
        <section className="park-grid">
          {visible
            .filter((g) => filter !== '全部' || !['post', 'sky'].includes(g.id))
            .map((g) => (
              <article key={g.id}>
                <button className="game-entry" onClick={() => open(g)}>
                  <div className="park-thumb">
                    <img alt="" loading="lazy" src={g.src} />
                  </div>
                  <strong>{g.title}</strong>
                  <span className="park-tag">{g.tag}</span>
                </button>
                <button
                  className="park-fav"
                  aria-label={(faves.includes(g.id) ? '取消收藏' : '收藏') + g.title}
                  title={g.title}
                  aria-pressed={faves.includes(g.id)}
                  onClick={() => heart(g)}
                >
                  <Heart size={16} fill={faves.includes(g.id) ? 'currentColor' : 'none'} />
                </button>
              </article>
            ))}
        </section>
        {!visible.length && <p className="park-empty">点游戏右上角的爱心，就能在这里找到它。</p>}
      </div>
    </main>
  );
}
export default GameLobby;
