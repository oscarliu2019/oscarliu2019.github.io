import { Component, lazy, Suspense, useState, useEffect, useLayoutEffect, useRef } from 'react';
import { ChevronLeft, Music2, VolumeX, SkipBack, SkipForward, X, Pause, Play } from 'lucide-react';
import './App.css';
import LockScreen from './components/LockScreen';
import GameLobby, { games } from './components/GameLobby';

const Quiz = lazy(() => import('./components/QuizGame'));
const views = {
  sky: lazy(() => import('./components/sky/Sky')),
  post: lazy(() => import('./components/Post')),
  catcher: lazy(() => import('./components/catcher/Catcher')),
  matchThree: lazy(() => import('./components/MatchThreeGame')),
  chiikawaQuiz: Quiz,
  zhenhuanQuiz: Quiz,
  blackjackGame: lazy(() => import('./components/BlackjackGame')),
  sevenGhostGame: lazy(() => import('./components/SevenGhostGame')),
  whatToEatToday: lazy(() => import('./components/WhatToEatToday')),
  duiduipengGame: lazy(() => import('./components/DuiDuiPengGame')),
  twentyFourGame: lazy(() => import('./components/TwentyFourGame')),
  messageToPig: lazy(() => import('./components/MessageToPig')),
  rockGrassBadgeGame: lazy(() => import('./components/RockGrassBadgeGame')),
  detectiveGame: lazy(() => import('./components/DetectiveGame')),
  turtleSoupGame: lazy(() => import('./components/TurtleSoupGame')),
};
const MUSIC_LIST = [
  { name: '宝宝歌', file: 'baby.mp3' },
  { name: '惜春词', file: 'xichunci.mp3' },
  { name: '疯狂动物城', file: 'try everything.mp3' },
  { name: '他不懂', file: 'hebudong.mp3' },
  { name: '这就是爱', file: 'zheshijiai.mp3' },
  { name: '宝宝歌2', file: 'baby2.mp3' },
  { name: 'vitas', file: 'vitas.mp3' },
  { name: '三生三世', file: 'sansansans.mp3' },
];

function Player({ audio, playing, toggle, close }) {
  const [time, update] = useState(0);
  const [index, set] = useState(() => Number(audio.current?.dataset.track || 0));
  function skip(d) {
    const i = (index + d + MUSIC_LIST.length) % MUSIC_LIST.length;
    const a = audio.current;
    a.src = process.env.PUBLIC_URL + '/audio/' + MUSIC_LIST[i].file;
    a.dataset.track = i;
    set(i);
    if (playing) a.play().catch(() => {});
  }
  useEffect(() => {
    const a = audio.current;
    const sync = () => update(a.currentTime);
    sync();
    a.addEventListener('timeupdate', sync);
    const escape = (e) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', escape);
    return () => {
      a.removeEventListener('timeupdate', sync);
      window.removeEventListener('keydown', escape);
    };
  }, [audio, close]);
  return (
    <div className="radio-shade" onClick={close}>
      <div role="dialog" aria-label="音乐播放器" className="radio" onClick={(e) => e.stopPropagation()}>
        <div>
          <Music2 size={20} />
          <b>{MUSIC_LIST[index].name}</b>
          <button onClick={close} aria-label="关闭播放器">
            <X />
          </button>
        </div>
        <input
          aria-label="播放进度"
          type="range"
          value={time}
          max={audio.current?.duration || 1}
          step=".1"
          onChange={(e) => {
            audio.current.currentTime = +e.target.value;
            update(+e.target.value);
          }}
        />
        <div>
          <button aria-label="上一首" onClick={() => skip(-1)}>
            <SkipBack />
          </button>
          <button onClick={toggle} aria-label={playing ? '暂停音乐' : '播放音乐'}>
            {playing ? <Pause /> : <Play />}
          </button>
          <button aria-label="下一首" onClick={() => skip(1)}>
            <SkipForward />
          </button>
        </div>
      </div>
    </div>
  );
}

class Retry extends Component {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <div className="park-loading">
        游戏没能加载。<button onClick={() => window.location.reload()}>重新加载</button>
        <button onClick={this.props.home}>返回大厅</button>
      </div>
    ) : (
      this.props.children
    );
  }
}

function route() {
  const id = window.location.hash.slice(1).split('/')[0];
  return Object.prototype.hasOwnProperty.call(views, id) ? id : 'home';
}
function App() {
  const [screen, go] = useState('lock'),
    [open, show] = useState(false);
  const [music, play] = useState(() => {
    try {
      return localStorage.getItem('park.sound') !== 'off';
    } catch {
      return true;
    }
  });
  const audio = useRef(),
    shell = useRef(),
    scroll = useRef(0);
  const [filter, setFilter] = useState('全部');
  const unlocked = screen !== 'lock';
  const toggle = () => {
    if (music) audio.current.pause();
    else audio.current.play().catch(() => {});
    try {
      localStorage.setItem('park.sound', music ? 'off' : 'on');
    } catch {}
    play(!music);
  };
  function enter() {
    const id = route();
    if (id !== 'home') {
      const url = window.location.href;
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      window.history.pushState({ room: true }, '', url);
    }
    go(id);
    if (music) audio.current.play().catch(() => {});
  }
  function start(id) {
    scroll.current = shell.current.scrollTop;
    window.history.pushState({ room: true }, '', '#' + id);
    go(id);
  }
  function home() {
    if (window.history.state?.room) window.history.back();
    else {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      go('home');
    }
  }
  useEffect(() => {
    if (!unlocked) return;
    const sync = () => {
      show(false);
      go(route());
    };
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, [unlocked]);
  useLayoutEffect(() => {
    shell.current.scrollTop = screen === 'home' ? scroll.current : 0;
    if (views[screen])
      try {
        localStorage.setItem('park.last', screen);
      } catch {}
  }, [screen]);
  const Game = views[screen],
    record = games.find((g) => g.id === screen);
  const standalone = ['sky', 'catcher'].includes(screen);
  return (
    <div className="App" ref={shell}>
      <audio
        preload="none"
        src={process.env.PUBLIC_URL + '/audio/' + MUSIC_LIST[0].file}
        ref={audio}
        loop
      />
      {!unlocked ? (
        <LockScreen onUnlock={enter} />
      ) : !Game ? (
        <GameLobby
          filter={filter}
          setFilter={setFilter}
          onStartGame={start}
          onMusic={() => show(true)}
          music={music}
        />
      ) : (
        <div className={'room room-' + (Game === Quiz ? 'quiz' : screen)}>
          {!standalone && (
            <header className="room-top">
              <button aria-label="返回大厅" onClick={home}>
                <ChevronLeft size={23} />
                大厅
              </button>
              <b>{record?.title}</b>
              <button aria-label="音乐播放器" onClick={() => show(true)}>
                {music ? <Music2 size={20} /> : <VolumeX size={20} />}
              </button>
            </header>
          )}
          <Retry key={screen} home={home}>
            <Suspense
              fallback={
                <div className="park-loading" role="status">
                  正在打开{record?.title}…
                </div>
              }
            >
              <Game
                onGoBack={home}
                onGameOver={home}
                music={music}
                toggleMusic={toggle}
                gameId={screen}
                gameTitle={record?.title}
                quizDataPath={screen === 'chiikawaQuiz' ? 'chiikawa_quiz.json' : 'zhenhuan_quiz.json'}
              />
            </Suspense>
          </Retry>
        </div>
      )}
      {open && <Player audio={audio} playing={music} toggle={toggle} close={() => show(false)} />}
    </div>
  );
}
export default App;
