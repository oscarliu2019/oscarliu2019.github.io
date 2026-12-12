import { useState, useEffect } from 'react';
import { Mail, ArrowLeft, Copy, BookHeart, Shuffle, Check, Heart } from 'lucide-react';
import { packs, token, unpack, nextPack } from './postcards';
import './Post.css';

function album() {
  try {
    const v = JSON.parse(localStorage.getItem('park.post') || '[]');
    return Array.isArray(v) ? v.filter((c) => typeof c === 'string' && unpack(c)?.b) : [];
  } catch {
    return [];
  }
}
function LinkCopy({ code, children }) {
  const [done, set] = useState('');
  const url = window.location.href.split('#')[0] + code;
  return (
    <>
      <button
        className="post-main"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            set('copied');
          } catch {
            set('manual');
          }
        }}
      >
        {done === 'copied' ? <Check size={19} /> : <Copy size={18} />}
        {done === 'copied' ? '已复制，粘贴给对方吧' : children}
      </button>
      {done === 'manual' && (
        <input aria-label="长按复制链接" readOnly value={url} onFocus={(e) => e.target.select()} />
      )}
    </>
  );
}
export default function Post() {
  // An incoming reply can replace the invitation in the same browser tab.
  const [revision, change] = useState(0);
  useEffect(() => {
    const refresh = () => change((n) => n + 1);
    window.addEventListener('hashchange', refresh);
    return () => window.removeEventListener('hashchange', refresh);
  }, []);
  return <Letter key={revision} />;
}

function Letter() {
  const [initial] = useState(() => unpack(window.location.hash));
  const [codes, save] = useState(album);
  const [id, pick] = useState(() => initial?.id ?? nextPack(codes.map(unpack)));
  const [step, set] = useState(initial?.b ? 'result' : initial ? 'invite' : 'start');
  const [a, A] = useState(initial?.a || ''),
    [b, B] = useState(initial?.b || '');
  const [temp, warn] = useState(false);
  const pack = packs[id],
    choice = step === 'first' ? a : b;
  const qs = pack.slice(1, 4).map((q) => q.split('|'));
  const history = codes.map(unpack);
  const score = qs.filter((_, i) => a[i] === b[i]).length;
  function reset(index) {
    A('');
    B('');
    pick(index);
    set('start');
    window.history.replaceState(window.history.state, '', '#post');
  }
  useEffect(() => {
    if (step !== 'result') return;
    const code = token(id, a, b);
    const list = [code, ...album().filter((c) => c !== code)].slice(0, 72);
    try {
      localStorage.setItem('park.post', JSON.stringify(list));
    } catch {
      warn(true);
    }
    save(list);
  }, [step, id, a, b]);
  function answer(i) {
    const next = choice + i;
    if (step === 'first') {
      A(next);
      if (next.length === 3) set('pass');
    } else {
      B(next);
      if (next.length === 3) set('result');
    }
  }
  const question = qs[choice.length];
  const seen = new Set(history.map((v) => v.id));
  return (
    <main className="post">
      <div className="post-line">
        <span>圆猪邮政 · NO. {String(id + 1).padStart(2, '0')}</span>
        <button
          onClick={() => (step === 'book' ? reset(nextPack(history)) : set('book'))}
          disabled={!['start', 'book', 'result'].includes(step)}
        >
          <BookHeart size={17} />
          {step === 'book' ? '回邮局' : '邮册 ' + seen.size + '/' + packs.length}
        </button>
      </div>
      <div className="letter">
        {step === 'book' ? (
          <>
            <h1>一起拆过的信</h1>
            <p>这台设备上最近的答卷</p>
            {!history.length && <p>完成第一封信，或打开对方的回信，就会在这里留下邮戳。</p>}
            {history.map(({ id: i, a: x, b: y }, j) => (
              <button
                key={codes[j]}
                className="post-choice"
                onClick={() => {
                  pick(i);
                  A(x);
                  B(y);
                  set('result');
                }}
              >
                {packs[i][0]} · {x.split('').filter((c, k) => c === y[k]).length} 个相同
              </button>
            ))}
          </>
        ) : step === 'start' || step === 'invite' ? (
          <>
            <img className="post-art" src={process.env.PUBLIC_URL + '/images/post.svg'} alt="" />
            <small>
              {step === 'invite'
                ? '收到一封默契信'
                : seen.has(id)
                  ? '老地方，再玩一次'
                  : '今天的三道选择题'}
            </small>
            <h1>{pack[0]}</h1>
            <p>
              {step === 'invite'
                ? '对方已经选好了。你选完三题，就能拆信看答案。'
                : '各自选三次，再一起拆信。可以传手机，也可以把链接发给对方。'}
            </p>
            <button
              className="post-main"
              onClick={() => {
                A(step === 'start' ? '' : a);
                B('');
                set(step === 'start' ? 'first' : 'second');
              }}
            >
              <Mail size={19} />
              {step === 'invite' ? '轮到我选' : '我先选'}
            </button>
            {step === 'start' && (
              <button className="post-quiet" onClick={() => reset((id + 1) % packs.length)}>
                <Shuffle size={17} />
                换个主题
              </button>
            )}
          </>
        ) : step === 'pass' ? (
          <>
            <img className="post-art" src={process.env.PUBLIC_URL + '/images/post.svg'} alt="" />
            <h1>答案已封好</h1>
            <p>在一起就把手机交给对方。异地可以复制邀请，等对方答完把回信发回来。</p>
            <LinkCopy code={token(id, a)}>复制邀请链接</LinkCopy>
            <button className="post-choice" onClick={() => set('second')}>
              接过手机，我来答
            </button>
            <small>链接包含选项，请只发给对方。</small>
          </>
        ) : step === 'result' ? (
          <>
            <small>{pack[0]} · 约会邮戳</small>
            <h1>
              {score === 3 ? '三次都想到一起了' : score === 0 ? '交换三件新发现' : score + ' 次不约而同'}
            </h1>
            {qs.map(([q, ...options], i) => (
              <div key={q} className="post-pair">
                <b>{q}</b>
                {a[i] === b[i] ? (
                  <span>
                    <Heart fill="currentColor" size={14} />
                    都选了 {options[a[i]]}
                  </span>
                ) : (
                  <>
                    <span>先答 · {options[a[i]]}</span>
                    <span>后答 · {options[b[i]]}</span>
                  </>
                )}
              </div>
            ))}
            <p className="post-plan">{pack[4]}</p>
            <LinkCopy code={token(id, a, b)}>复制回信，分享结果</LinkCopy>
            <small>回信里有两个人的答案，只发给对方哦。</small>
            <button className="post-quiet" onClick={() => reset((id + 1) % packs.length)}>
              再开一封
            </button>
            {temp && <small>当前浏览器没有保存邮册</small>}
          </>
        ) : (
          <>
            <small>
              {step === 'first' ? '第一位' : '第二位'} · {pack[0]}
            </small>
            <div className="post-dots">
              {qs.map((q, i) => (
                <i key={i} className={choice.length >= i ? 'on' : ''} />
              ))}
            </div>
            <h1>{question[0]}？</h1>
            {question.slice(1).map((v, i) => (
              <button className="post-choice" key={v} onClick={() => answer(i)}>
                <b>{'ABC'[i]}</b>
                {v}
              </button>
            ))}
            {choice.length > 0 && (
              <button
                className="post-quiet"
                onClick={() => (step === 'first' ? A(a.slice(0, -1)) : B(b.slice(0, -1)))}
              >
                <ArrowLeft size={16} />
                改上一题
              </button>
            )}
          </>
        )}
      </div>
    </main>
  );
}
