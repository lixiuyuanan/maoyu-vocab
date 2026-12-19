// ==UserScript==
// @name         墨鱼背单词
// @namespace    local.maoyu.vocab
// @version      1.4.5
// @description  透明底黑字单词浮层，点击/滚轮翻词，多词表分别记忆进度；墨墨待完成/新学完成/复习完成三词库，网页端背词并同步回墨墨，本地词典与 Bing 翻译兜底
// @match        *://*/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_addStyle
// @grant        GM_xmlhttpRequest
// @connect      raw.githubusercontent.com
// @connect      cdn.jsdelivr.net
// @connect      gh-proxy.com
// @connect      gh-proxy.org
// @connect      api.github.com
// @connect      open.maimemo.com
// @connect      cn.bing.com
// @homepageURL  https://github.com/lixiuyuanan/maoyu-vocab
// @supportURL   https://github.com/lixiuyuanan/maoyu-vocab/issues
// @updateURL    https://gh-proxy.com/https://raw.githubusercontent.com/lixiuyuanan/maoyu-vocab/main/maoyu-vocab.user.js
// @downloadURL  https://gh-proxy.com/https://raw.githubusercontent.com/lixiuyuanan/maoyu-vocab/main/maoyu-vocab.user.js
// @run-at       document-idle
// @noframes
// ==/UserScript==

(function () {
  'use strict';

  const KEY_SETTINGS = 'mw:settings-v1';
  const KEY_LISTS = 'mw:lists-v1';
  const KEY_CACHE = 'mw:dir-cache-v1';
  const KEY_POS = 'mw:pos-v1';
  const KEY_PROGRESS = 'mw:progress-v1';
  const KEY_MM = 'mw:maimemo-v1';
  const KEY_BING = 'mw:bing-v1';

  const MM_BASE = 'https://open.maimemo.com/open/api/v1';
  const MM_LIST_ID = 'maimemo:today';
  const MM_WS_LIST_ID = 'maimemo:ws';
  const MM_TOKEN_PAGE = 'https://open.maimemo.com/open/api/v1/tokens/openapi';
  const MM_WEB_PAGE = 'https://www.maimemo.com/';
  const MM_WS_URL = 'wss://tc-apis.maimemo.com/study/ws/webstudy';
  const MM_WS_EV = { READY: 1, PING: 2, INIT: 1001, GET_WORD: 1002, SUBMIT: 1003 };
  const MM_WS_RATE = {
    '1': { value: 1, name: '认识', label: '1 认识' },
    '2': { value: 2, name: '模糊', label: '2 模糊' },
    '3': { value: 3, name: '忘记', label: '3 忘记' },
    '4': { value: 4, name: '太简单', label: '4 太简单' }
  };

  const HIT_EXTRA = 16;
  const REMOTE_LIST = {
    id: 'remote:cet4-recent',
    name: 'CET4 近年高频 · GitHub',
    file: 'cet4_recent.txt'
  };
  const REMOTE_URLS = [
    'https://gh-proxy.com/https://raw.githubusercontent.com/lixiuyuanan/maoyu-vocab/main/words/cet4_recent.txt',
    'https://gh-proxy.org/https://raw.githubusercontent.com/lixiuyuanan/maoyu-vocab/main/words/cet4_recent.txt',
    'https://cdn.jsdelivr.net/gh/lixiuyuanan/maoyu-vocab@main/words/cet4_recent.txt',
    'https://raw.githubusercontent.com/lixiuyuanan/maoyu-vocab/main/words/cet4_recent.txt',
    'https://api.github.com/repos/lixiuyuanan/maoyu-vocab/contents/words/cet4_recent.txt?ref=main'
  ];
  const DICT_URLS = [
    'https://gh-proxy.com/https://raw.githubusercontent.com/lixiuyuanan/maoyu-vocab/main/words/dict_cn.txt',
    'https://gh-proxy.org/https://raw.githubusercontent.com/lixiuyuanan/maoyu-vocab/main/words/dict_cn.txt',
    'https://cdn.jsdelivr.net/gh/lixiuyuanan/maoyu-vocab@main/words/dict_cn.txt',
    'https://raw.githubusercontent.com/lixiuyuanan/maoyu-vocab/main/words/dict_cn.txt'
  ];

  const DEFAULTS = {
    style: 'a',
    size: 11,
    progress: true,
    revealNear: true,
    invertDark: false,
    showExample: true,
    showNote: true,
    siteMode: 'all',
    sites: [],
    listId: 'builtin',
    pos: null
  };

  const BUILTIN = {
    id: 'builtin',
    name: '示例词库',
    words: [
      { word: 'abandon', phonetic: '/əˈbændən/', meaning: 'v. 放弃；抛弃', sentence: 'They had to abandon the car.' },
      { word: 'absorb', phonetic: '/əbˈzɔːb/', meaning: 'v. 吸收；理解', sentence: 'Plants absorb water through their roots.' },
      { word: 'accurate', phonetic: '/ˈækjərət/', meaning: 'adj. 准确的', sentence: 'The report is accurate.' },
      { word: 'adapt', phonetic: '/əˈdæpt/', meaning: 'v. 适应；改编', sentence: 'Children adapt quickly to new schools.' },
      { word: 'adjust', phonetic: '/əˈdʒʌst/', meaning: 'v. 调整；适应', sentence: 'Adjust the mirror before driving.' },
      { word: 'adopt', phonetic: '/əˈdɒpt/', meaning: 'v. 采用；收养', sentence: 'They adopted a new method.' },
      { word: 'affect', phonetic: '/əˈfekt/', meaning: 'v. 影响', sentence: 'Noise affects concentration.' },
      { word: 'alternative', phonetic: '/ɔːlˈtɜːnətɪv/', meaning: 'n. 替代方案；adj. 备选的', sentence: 'We need an alternative plan.' },
      { word: 'anxiety', phonetic: '/æŋˈzaɪəti/', meaning: 'n. 焦虑', sentence: 'Exams cause anxiety for many students.' },
      { word: 'appeal', phonetic: '/əˈpiːl/', meaning: 'v. 呼吁；有吸引力', sentence: 'The design appeals to young people.' },
      { word: 'approach', phonetic: '/əˈprəʊtʃ/', meaning: 'n. 方法；v. 接近', sentence: 'Try a different approach.' },
      { word: 'assess', phonetic: '/əˈses/', meaning: 'v. 评估', sentence: "Teachers assess students' progress." },
      { word: 'assume', phonetic: '/əˈsjuːm/', meaning: 'v. 假定；承担', sentence: "Don't assume everyone agrees." },
      { word: 'balance', phonetic: '/ˈbæləns/', meaning: 'n. 平衡；v. 使平衡', sentence: 'Keep a balance between work and rest.' },
      { word: 'challenge', phonetic: '/ˈtʃælɪndʒ/', meaning: 'n. 挑战；v. 向…挑战', sentence: 'Learning a language is a challenge.' },
      { word: 'confident', phonetic: '/ˈkɒnfɪdənt/', meaning: 'adj. 自信的', sentence: 'She is confident about the interview.' },
      { word: 'consider', phonetic: '/kənˈsɪdə/', meaning: 'v. 考虑；认为', sentence: 'Consider all the options first.' },
      { word: 'contribute', phonetic: '/kənˈtrɪbjuːt/', meaning: 'v. 贡献；促成', sentence: 'Everyone contributed an idea.' },
      { word: 'decline', phonetic: '/dɪˈklaɪn/', meaning: 'v. 下降；婉拒', sentence: 'Sales declined last year.' },
      { word: 'demand', phonetic: '/dɪˈmɑːnd/', meaning: 'n. 需求；v. 要求', sentence: 'Demand for clean energy is rising.' }
    ]
  };

  const hasGM = typeof GM_getValue === 'function';

  function gmGet(key, fallback) {
    try {
      const raw = hasGM ? GM_getValue(key, '') : localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (err) {
      return fallback;
    }
  }

  function gmSet(key, value) {
    try {
      const raw = JSON.stringify(value);
      if (hasGM) GM_setValue(key, raw);
      else localStorage.setItem(key, raw);
    } catch (err) { /* ignore */ }
  }

  function addStyle(css) {
    if (typeof GM_addStyle === 'function') {
      GM_addStyle(css);
      return;
    }
    const style = document.createElement('style');
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
  }

  if (document.getElementById('mw-root')) return;

  let settings = Object.assign({}, DEFAULTS, gmGet(KEY_SETTINGS, {}));
  let savedPos = gmGet(KEY_POS, undefined);
  if (savedPos === undefined) savedPos = settings.pos || null;
  let progressMap = gmGet(KEY_PROGRESS, {});
  let mm = gmGet(KEY_MM, null);
  if (!mm || typeof mm !== 'object') mm = {};
  mm = Object.assign({
    token: '', wsToken: '', auto: true, marks: true, date: '', syncedAt: 0, progress: null,
    items: [], doneNew: [], doneReview: [],
    pickPending: true, pickNew: true, pickReview: true
  }, mm);
  mm.wsToken = typeof mm.wsToken === 'string' ? mm.wsToken : '';
  mm.items = Array.isArray(mm.items) ? mm.items : [];
  mm.doneNew = Array.isArray(mm.doneNew) ? mm.doneNew : [];
  mm.doneReview = Array.isArray(mm.doneReview) ? mm.doneReview : [];
  let bingCache = gmGet(KEY_BING, {});
  if (!bingCache || typeof bingCache !== 'object') bingCache = {};
  let bingTried = {};
  let mmSyncing = false;
  let dictMap = null;
  let dictLoading = false;
  let dictReady = false;
  let mmStatusEl = null;
  let wsStatusEl = null;
  let ws = null;
  let wsState = 'idle';
  let wsLastError = '';
  let wsPending = {};
  let wsSeq = 0;
  let wsWord = null;
  let wsPhase = 'recall';
  let wsProgress = null;
  let wsRecvAt = 0;
  let wsRecallMs = 0;
  let wsJudgeStart = 0;
  let wsBusy = false;
  let wsConnectPromise = null;
  let wsRetryTimer = 0;
  let wsRetryCount = 0;
  let wsWellArmed = 0;
  let wsWellTimer = 0;
  let customLists = gmGet(KEY_LISTS, []);
  let dirCache = gmGet(KEY_CACHE, null);
  let dirNeedsAuth = false;
  let queue = [];
  let queueSeed = 1;
  let qpos = 0;
  let hidden = false;
  let drag = null;
  let nearCursor = false;

  const CSS = `
    #mw-root{position:fixed;z-index:2147483647;background:transparent;border:0;padding:0;margin:0;
      cursor:pointer;user-select:none;-webkit-user-select:none;color:rgba(0,0,0,.72);
      font-family:system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;
      line-height:1.35;white-space:nowrap;opacity:1;transition:opacity .12s ease;touch-action:none;}
    #mw-root.mw-away{opacity:0;pointer-events:none;}
    #mw-root.mw-hidden,#mw-root.mw-site-off{display:none;}
    #mw-root::after{content:"";position:absolute;left:-4px;right:-4px;top:100%;height:16px;}
    #mw-root .mw-sep{opacity:.55;}
    #mw-root .mw-mean{opacity:.78;}
    #mw-root .mw-mark{opacity:.5;font-size:.85em;margin-right:.2em;}
    #mw-root .mw-mark:empty{display:none;}
    #mw-root.mw-b .mw-mark{display:none;}
    #mw-root .mw-progress{opacity:.45;font-variant-numeric:tabular-nums;margin-left:.35em;}
    #mw-root .mw-progress::before{content:"· ";}
    #mw-root.mw-b .mw-progress::before{content:"";}
    #mw-root.mw-a{font-family:Consolas,"SF Mono",Menlo,monospace;font-size:1em;letter-spacing:.01em;}
    #mw-root.mw-a .mw-word::before{content:"// ";}
    #mw-root.mw-b{text-align:right;}
    #mw-root.mw-b .mw-word{display:block;font-size:1.1em;font-weight:600;letter-spacing:-.01em;}
    #mw-root.mw-b .mw-mean{display:block;font-size:.86em;opacity:.62;margin-top:2px;}
    #mw-root.mw-b .mw-sep{display:none;}
    #mw-root.mw-b .mw-progress{display:block;margin-left:0;font-size:.8em;margin-top:2px;}
    #mw-root.mw-c{border-left:1px solid rgba(0,0,0,.2);padding-left:6px;font-size:.95em;color:rgba(0,0,0,.55);}
    #mw-root.mw-e{font-size:.95em;color:rgba(0,0,0,.5);}
    #mw-root.mw-ws .mw-sep{display:none;}
    #mw-root.mw-ws.mw-revealed .mw-mean{margin-left:.45em;}
    #mw-root.mw-ws .mw-word{font-weight:600;}
    #mw-root.mw-ws.mw-revealed{max-width:min(640px,80vw);white-space:normal;}
    #mw-root.mw-ws.mw-revealed .mw-mean{white-space:normal;}
    #mw-root .mw-rates{display:none;margin-left:.45em;gap:3px;vertical-align:baseline;}
    #mw-root.mw-revealed .mw-rates{display:inline-flex;}
    #mw-root .mw-rate{background:transparent;border:1px solid rgba(0,0,0,.18);border-radius:3px;
      color:inherit;font:inherit;font-size:.82em;line-height:1.35;padding:0 4px;cursor:pointer;opacity:.7;}
    #mw-root .mw-rate:hover{opacity:1;background:rgba(0,0,0,.06);}
    #mw-root.mw-invert .mw-rate{border-color:rgba(255,255,255,.28);}
    #mw-root.mw-invert .mw-rate:hover{background:rgba(255,255,255,.1);}
    #mw-root.mw-invert,#mw-root.mw-c.mw-invert,#mw-root.mw-e.mw-invert{color:rgba(255,255,255,.8);}
    #mw-root.mw-c.mw-invert{border-left-color:rgba(255,255,255,.25);}

    #mw-panel{position:fixed;top:16px;right:16px;width:304px;max-width:calc(100vw - 24px);background:#fff;
      color:#3a3a3a;border:1px solid #e6e6e6;border-radius:8px;z-index:2147483647;
      max-height:calc(100vh - 32px);overflow:auto;
      font:12px/1.55 system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;box-sizing:border-box;}
    #mw-panel *{box-sizing:border-box;}
    #mw-panel .mp-head{display:flex;align-items:center;justify-content:space-between;padding:9px 12px;
      border-bottom:1px solid #f0f0f0;font-size:12px;color:#555;}
    #mw-panel .mp-x{background:none;border:0;color:#999;font-size:16px;line-height:1;cursor:pointer;padding:0 2px;}
    #mw-panel .mp-body{padding:10px 12px 12px;}
    #mw-panel .mp-row{display:flex;gap:8px;margin-bottom:9px;}
    #mw-panel .mp-label{flex:0 0 34px;color:#888;padding-top:3px;}
    #mw-panel .mp-styles,#mw-panel .mp-sizes{display:flex;gap:4px;flex-wrap:wrap;}
    #mw-panel .mp-btn{background:#fff;border:1px solid #ddd;border-radius:4px;color:#444;font-size:11px;
      padding:3px 8px;cursor:pointer;line-height:1.5;font-family:inherit;}
    #mw-panel .mp-btn:hover{border-color:#bbb;}
    #mw-panel .mp-btn.on{border-color:#888;color:#111;}
    #mw-panel .mp-btn:disabled{color:#bbb;border-color:#eee;cursor:default;}
    #mw-panel a.mp-btn{display:inline-block;text-decoration:none;text-align:center;}
    #mw-panel .mp-mm-token{width:100%;font-size:11px;padding:3px 6px;border:1px solid #ddd;border-radius:4px;
      font-family:inherit;color:#333;background:#fff;}
    #mw-panel .mp-mm-status{font-size:10.5px;color:#999;margin-top:6px;line-height:1.5;word-break:break-all;}
    #mw-panel .mp-mm-sep{font-size:10.5px;color:#888;margin:8px 0 5px;padding-top:7px;border-top:1px solid #f0f0f0;}
    #mw-panel .mp-mm-wstoken{width:100%;font-size:11px;padding:3px 6px;border:1px solid #ddd;border-radius:4px;
      font-family:inherit;color:#333;background:#fff;}
    #mw-panel .mp-col{flex:1;min-width:0;}
    #mw-panel select{width:100%;font-size:11px;padding:3px 4px;border:1px solid #ddd;border-radius:4px;
      background:#fff;color:#333;font-family:inherit;}
    #mw-panel .mp-actions{display:flex;gap:6px;margin-top:6px;flex-wrap:wrap;}
    #mw-panel .mp-status{font-size:10.5px;color:#999;margin-top:6px;line-height:1.5;word-break:break-all;}
    #mw-panel .mp-toggles{display:flex;flex-wrap:wrap;gap:6px 14px;margin:8px 0 10px;font-size:11px;color:#555;}
    #mw-panel .mp-toggles label{display:flex;align-items:center;gap:4px;cursor:pointer;}
    #mw-panel .mp-toggles input{margin:0;}
    #mw-panel .mp-check{display:flex;align-items:center;gap:4px;font-size:11px;color:#555;cursor:pointer;}
    #mw-panel .mp-check input{margin:0;}
    #mw-panel .mp-site-line{display:flex;align-items:center;gap:6px;margin-top:5px;}
    #mw-panel .mp-host{flex:1;min-width:0;font-size:11px;color:#666;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
    #mw-panel .mp-sites{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px;}
    #mw-panel .mp-chip{display:inline-flex;align-items:center;gap:1px;border:1px solid #e4e4e4;border-radius:3px;
      padding:1px 2px 1px 5px;font-size:10.5px;color:#666;background:#fafafa;}
    #mw-panel .mp-chip button{border:0;background:none;color:#999;cursor:pointer;font-size:12px;line-height:1;padding:0 2px;}
    #mw-panel .mp-chip button:hover{color:#555;}
    #mw-panel .mp-foot{display:flex;align-items:center;justify-content:space-between;
      border-top:1px solid #f0f0f0;padding-top:8px;font-size:10.5px;color:#aaa;}
    #mw-panel .mp-foot .mp-btn{font-size:10.5px;}
  `;

  addStyle(CSS);

  function makeRandom(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(items, seed) {
    const a = items.slice();
    const rnd = makeRandom(Number.isFinite(seed) ? seed : Math.floor(Math.random() * 0x7fffffff));
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function listMap() {
    const map = { builtin: BUILTIN };
    customLists.forEach((l) => { if (l && l.id && Array.isArray(l.words) && l.words.length) map[l.id] = l; });
    if (dirCache && Array.isArray(dirCache.lists)) {
      dirCache.lists.forEach((l) => { if (l && l.id && Array.isArray(l.words) && l.words.length) map[l.id] = l; });
    }
    if (mm.token) {
      map[MM_LIST_ID] = maimemoListOf(MM_LIST_ID, '墨墨 · 今日', mmSelectedItems());
    }
    if (mm.wsToken) {
      map[MM_WS_LIST_ID] = maimemoListOf(MM_WS_LIST_ID, '墨墨 · 网页背词', []);
    }
    return map;
  }

  function currentList() {
    const map = listMap();
    return map[settings.listId] || BUILTIN;
  }

  function resetQueue() {
    const list = currentList();
    queueSeed = Math.floor(Math.random() * 0x7fffffff);
    queue = shuffle([...Array(list.words.length).keys()], queueSeed);
    qpos = 0;
  }

  function restoreQueue() {
    const list = currentList();
    if (!list.words.length) {
      queue = [];
      qpos = 0;
      return;
    }
    const rec = progressMap[settings.listId];
    if (!rec || !Number.isFinite(rec.seed)) {
      resetQueue();
      return;
    }
    queueSeed = rec.seed;
    queue = shuffle([...Array(list.words.length).keys()], queueSeed);
    let pos = Number.isFinite(rec.pos) ? rec.pos : 0;
    if (rec.word) {
      const idx = list.words.findIndex((w) => w.word === rec.word);
      if (idx < 0) {
        resetQueue();
        return;
      }
      const at = queue.indexOf(idx);
      if (at >= 0) pos = at;
    }
    qpos = Math.max(0, Math.min(pos, queue.length - 1));
  }

  function saveProgress() {
    const list = currentList();
    if (!list.words.length || !queue.length) return;
    const item = list.words[queue[qpos]] || list.words[0];
    progressMap[settings.listId] = {
      seed: queueSeed,
      pos: qpos,
      word: item.word,
      total: list.words.length,
      ts: Date.now()
    };
    gmSet(KEY_PROGRESS, progressMap);
  }

  function saveSettings() {
    gmSet(KEY_SETTINGS, settings);
  }

  function todayStr() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  function dictLookup(word) {
    if (!dictMap) return null;
    return dictMap.get(String(word).toLowerCase()) || null;
  }

  function maimemoWords(items) {
    return items.map((it) => {
      const entry = dictLookup(it.word);
      return {
        word: it.word,
        phonetic: entry ? entry[0] : '',
        meaning: entry ? entry[1] : (bingCache[it.word] || ''),
        sentence: '',
        isNew: Boolean(it.isNew)
      };
    }).filter((w) => w.word);
  }

  function maimemoListOf(id, name, items) {
    return { id, name, words: maimemoWords(items) };
  }

  function mmSelectedItems() {
    const out = [];
    const seen = {};
    const add = (items) => {
      items.forEach((it) => {
        if (!it.word || seen[it.word]) return;
        seen[it.word] = true;
        out.push(it);
      });
    };
    if (mm.pickPending) add(mm.items);
    if (mm.pickNew) add(mm.doneNew);
    if (mm.pickReview) add(mm.doneReview);
    return out;
  }

  function isMMListId(id) {
    return id === MM_LIST_ID;
  }

  function isMMWsListId(id) {
    return id === MM_WS_LIST_ID;
  }

  function mmStatusText() {
    if (!mm.token) return '未配置 Token · 有效期约 7 天';
    if (mmSyncing) return '同步中…';
    if (!mm.date) return '尚未同步';
    const t = new Date(mm.syncedAt || Date.now());
    const p = (n) => String(n).padStart(2, '0');
    let text = '待完成 ' + mm.items.length +
      ' · 新学完成 ' + mm.doneNew.length +
      ' · 复习完成 ' + mm.doneReview.length;
    if (mm.progress && mm.progress.total) {
      text += ' · 墨墨 ' + mm.progress.finished + '/' + mm.progress.total;
    }
    return text + ' · ' + p(t.getHours()) + ':' + p(t.getMinutes()) + ' 同步';
  }

  function updateMmStatus(text) {
    if (mmStatusEl) mmStatusEl.textContent = text || mmStatusText();
  }

  function mmRequest(method, path, body) {
    return new Promise((resolve, reject) => {
      if (typeof GM_xmlhttpRequest !== 'function') {
        reject(new Error('需要 Tampermonkey 的跨域请求权限'));
        return;
      }
      if (!mm.token) {
        reject(new Error('未配置 Token'));
        return;
      }
      GM_xmlhttpRequest({
        method,
        url: MM_BASE + path,
        headers: {
          'Authorization': 'Bearer ' + mm.token,
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        },
        data: body === undefined ? undefined : JSON.stringify(body),
        timeout: 20000,
        onload: (res) => {
          let data = null;
          try { data = JSON.parse(res.responseText || '{}'); } catch (err) { data = null; }
          if (res.status >= 200 && res.status < 300) {
            resolve(data || {});
            return;
          }
          if (res.status === 401) {
            reject(new Error('Token 失效，请重新获取'));
            return;
          }
          const info = data && (data.message || data.errors);
          reject(new Error('HTTP ' + res.status + (info ? ' · ' + (typeof info === 'string' ? info : JSON.stringify(info)) : '')));
        },
        onerror: () => reject(new Error('网络错误')),
        ontimeout: () => reject(new Error('请求超时'))
      });
    });
  }

  function parseTodayItems(res) {
    const arr = res && res.data && res.data.today_items;
    if (!Array.isArray(arr)) return null;
    return arr.map((x) => ({
      id: x.voc_id,
      word: String(x.voc_spelling || '').trim(),
      isNew: Boolean(x.is_new),
      finished: Boolean(x.is_finished),
      order: Number(x.order) || 0
    })).filter((x) => x.word).sort((a, b) => a.order - b.order);
  }

  async function syncMaimemo() {
    if (mmSyncing) return;
    if (!mm.token) {
      updateMmStatus('未配置 Token · 有效期约 7 天');
      return;
    }
    mmSyncing = true;
    updateMmStatus('同步中…');
    let ok = false;
    try {
      const res = await Promise.all([
        mmRequest('POST', '/memo/study/get_today_items', { is_finished: false, limit: 1000 }),
        mmRequest('POST', '/memo/study/get_today_items', { is_finished: true, limit: 1000 }).catch(() => null),
        mmRequest('POST', '/memo/study/get_study_progress', {}).catch(() => null)
      ]);
      mm.items = parseTodayItems(res[0]) || [];
      const done = parseTodayItems(res[1]);
      if (done) {
        mm.doneNew = done.filter((x) => x.isNew);
        mm.doneReview = done.filter((x) => !x.isNew);
      }
      const prog = res[2] && res[2].data && res[2].data.progress;
      mm.progress = prog ? {
        finished: Number(prog.finished) || 0,
        total: Number(prog.total) || 0,
        time: Number(prog.study_time) || 0
      } : null;
      const prevDate = mm.date;
      const wasMM = isMMListId(settings.listId);
      mm.date = todayStr();
      mm.syncedAt = Date.now();
      mm.failAt = 0;
      gmSet(KEY_MM, mm);
      if (prevDate && prevDate !== mm.date) {
        delete progressMap[MM_LIST_ID];
        gmSet(KEY_PROGRESS, progressMap);
      }
      rebuildListSelect();
      if (wasMM) {
        restoreQueue();
        render();
      }
      ok = true;
    } catch (err) {
      mm.failAt = Date.now();
      gmSet(KEY_MM, mm);
      updateMmStatus('同步失败：' + ((err && err.message) || String(err)));
    } finally {
      mmSyncing = false;
    }
    if (ok) {
      updateMmStatus();
      if (isMMListId(settings.listId)) ensureDict();
    }
  }

  function maybeAutoSync() {
    if (!mm.token || !mm.auto) return;
    if (mm.date === todayStr()) return;
    if (mm.failAt && Date.now() - mm.failAt < 10 * 60 * 1000) return;
    setTimeout(() => {
      if (!mmSyncing) syncMaimemo();
    }, 1500);
  }

  // ---------- 墨墨网页端学习协议（WebSocket + Protobuf） ----------
  // 协议逆向参考 U2yyy/MoFish (MIT)：maimemo.proto / momo_ws.py。
  // 信封 WebsocketProtocolMessage：1 id, 2 reply_id, 3 event, 4 data(bytes), 5 success, 6 errors。
  // 网关要求空 body 也显式写 field 4（22 00）；连上后等 SYSTEM_READY 才能发业务帧。

  function pbVarint(n) {
    const bytes = [];
    let v = n >>> 0;
    while (v > 0x7f) {
      bytes.push((v & 0x7f) | 0x80);
      v >>>= 7;
    }
    bytes.push(v);
    return bytes;
  }

  function pbTag(field, wire) {
    return pbVarint((field << 3) | wire);
  }

  function pbUtf8(str) {
    return Array.from(new TextEncoder().encode(str));
  }

  function pbString(field, str) {
    const data = pbUtf8(str);
    return pbTag(field, 2).concat(pbVarint(data.length), data);
  }

  function pbBytes(field, data) {
    const arr = data ? Array.from(data) : [];
    return pbTag(field, 2).concat(pbVarint(arr.length), arr);
  }

  function pbInt(field, v) {
    return pbTag(field, 0).concat(pbVarint(v >>> 0));
  }

  function pbBool(field, v) {
    return pbTag(field, 0).concat([v ? 1 : 0]);
  }

  function pbDecodeVarint(buf, pos) {
    let result = 0;
    let shift = 0;
    while (pos < buf.length) {
      const b = buf[pos];
      pos += 1;
      result += (b & 0x7f) * Math.pow(2, shift);
      if (!(b & 0x80)) return [result, pos];
      shift += 7;
    }
    return [result, pos];
  }

  function pbDecodeMessage(buf) {
    const out = {};
    let pos = 0;
    while (pos < buf.length) {
      const tag = pbDecodeVarint(buf, pos);
      const t = tag[0];
      pos = tag[1];
      if (!t) break;
      const field = Math.floor(t / 8);
      const wire = t & 7;
      let val;
      if (wire === 0) {
        const r = pbDecodeVarint(buf, pos);
        val = r[0];
        pos = r[1];
      } else if (wire === 2) {
        const len = pbDecodeVarint(buf, pos);
        pos = len[1];
        val = buf.slice(pos, pos + len[0]);
        pos += len[0];
      } else if (wire === 1) {
        val = buf.slice(pos, pos + 8);
        pos += 8;
      } else if (wire === 5) {
        val = buf.slice(pos, pos + 4);
        pos += 4;
      } else {
        break;
      }
      if (!out[field]) out[field] = [];
      out[field].push(val);
    }
    return out;
  }

  function pbGetStr(fields, num) {
    const v = fields[num];
    if (!v || !v.length) return '';
    if (typeof v[0] === 'string') return v[0];
    return new TextDecoder('utf-8').decode(v[0]);
  }

  function pbGetInt(fields, num, fallback) {
    const v = fields[num];
    return v && v.length && typeof v[0] === 'number' ? v[0] : (fallback || 0);
  }

  function pbGetBytesList(fields, num) {
    const v = fields[num];
    return Array.isArray(v) ? v.filter((x) => typeof x !== 'string') : [];
  }

  function pbEncodeEnvelope(id, event, data) {
    return new Uint8Array(
      pbString(1, id)
        .concat(pbInt(3, event))
        .concat(pbBytes(4, data || []))
        .concat(pbBool(5, true))
    );
  }

  function pbParseEnvelope(buf) {
    const f = pbDecodeMessage(buf);
    const errors = pbGetBytesList(f, 6).map((eb) => {
      const ef = pbDecodeMessage(eb);
      const err = {};
      Object.keys(ef).forEach((k) => {
        const v = ef[k][0];
        err[k] = typeof v === 'string' ? v : (typeof v === 'number' ? v : new TextDecoder('utf-8').decode(v));
      });
      return err;
    });
    const dataList = pbGetBytesList(f, 4);
    return {
      id: pbGetStr(f, 1),
      reply_id: pbGetStr(f, 2),
      event: pbGetInt(f, 3),
      data: dataList.length ? dataList[0] : new Uint8Array(0),
      success: Boolean(pbGetInt(f, 5, 0)),
      errors
    };
  }

  function pbParseGetWordResponse(buf) {
    const f = pbDecodeMessage(buf);
    const wordBufs = pbGetBytesList(f, 1);
    const wf = wordBufs.length ? pbDecodeMessage(wordBufs[0]) : {};
    const interpretations = [];
    pbGetBytesList(f, 2).forEach((ib) => {
      const fi = pbDecodeMessage(ib);
      const text = pbGetStr(fi, 3);
      if (!text) return;
      const tags = pbGetBytesList(fi, 5).map((t) => pbGetStr({ 1: [t] }, 1)).filter(Boolean);
      interpretations.push({ text, tags });
    });
    const examples = [];
    pbGetBytesList(f, 3).forEach((eb) => {
      const ef = pbDecodeMessage(eb);
      const en = pbGetStr(ef, 3);
      const cn = pbGetStr(ef, 4);
      if (en || cn) examples.push({ en, cn });
    });
    const notes = [];
    pbGetBytesList(f, 4).forEach((nb) => {
      const nf = pbDecodeMessage(nb);
      const title = pbGetStr(nf, 3);
      const text = pbGetStr(nf, 4);
      if (text) notes.push({ title, text });
    });
    let audio = '';
    pbGetBytesList(wf, 11).forEach((ab) => {
      const af = pbDecodeMessage(ab);
      const url = pbGetStr(af, 3);
      if (url && !audio) audio = url;
    });
    let progress = null;
    const progBufs = pbGetBytesList(f, 22);
    if (progBufs.length) {
      const pf = pbDecodeMessage(progBufs[0]);
      progress = { finished: pbGetInt(pf, 1), total: pbGetInt(pf, 2) };
    }
    const texts = interpretations.map((it) => it.text);
    return {
      id: pbGetStr(wf, 1),
      voc_id: pbGetInt(wf, 2),
      spelling: pbGetStr(wf, 3),
      phonetic_us: pbGetStr(wf, 4),
      phonetic_uk: pbGetStr(wf, 5),
      hyphenation: pbGetStr(wf, 6),
      difficulty: pbGetInt(wf, 7),
      audio,
      interpretation: texts.join('\n'),
      interpretations: texts,
      interpDetails: interpretations,
      examples,
      notes,
      study_time_ms: pbGetInt(f, 23),
      progress
    };
  }

  function pbEncodeGetWord(back) {
    return back ? new Uint8Array(pbBool(1, true)) : new Uint8Array(0);
  }

  function pbEncodeSubmit(wordId, responseValue, recallMs, studyMs) {
    return new Uint8Array(
      pbString(1, wordId)
        .concat(pbInt(2, responseValue))
        .concat(pbInt(4, recallMs))
        .concat(pbInt(5, studyMs))
    );
  }

  function pbParseSubmitResponse(buf) {
    const body = pbDecodeMessage(buf);
    const nextBufs = pbGetBytesList(body, 1);
    return nextBufs.length ? pbParseGetWordResponse(nextBufs[0]) : null;
  }

  function pbReplyPing(pingId) {
    return new Uint8Array(
      pbString(1, '')
        .concat(pbString(2, pingId))
        .concat(pbInt(3, MM_WS_EV.PING))
        .concat(pbBytes(4, []))
        .concat(pbBool(5, true))
    );
  }

  function readWebToken() {
    if (!/(^|\.)maimemo\.com$/i.test(location.hostname)) return '';
    try {
      const m = document.cookie.match(/(?:^|;\s*)userToken=([^;]+)/);
      return m ? decodeURIComponent(m[1]).trim() : '';
    } catch (err) {
      return '';
    }
  }

  function wsStatusText() {
    if (!mm.wsToken) return '未配置网页 Token · 在墨墨网页版登录后点「读取网页 Token」';
    if (wsState === 'connecting') return '连接中…';
    if (wsState === 'ready') {
      if (wsPhase === 'done') return '今日队列已学完';
      const p = wsProgress && wsProgress.total
        ? '墨墨 ' + wsProgress.finished + '/' + wsProgress.total + ' · '
        : '';
      return p + (wsWord ? '网页端背词中' : '已连接');
    }
    if (wsState === 'error' && wsLastError) return '连接失败：' + wsLastError;
    return '未连接';
  }

  function updateWsStatus(text) {
    if (wsStatusEl) wsStatusEl.textContent = text || wsStatusText();
  }

  function wsFailAll(message) {
    const pend = wsPending;
    wsPending = {};
    Object.keys(pend).forEach((id) => {
      clearTimeout(pend[id].timer);
      try { pend[id].reject(new Error(message)); } catch (err) { /* ignore */ }
    });
  }

  function wsClose(code, reason) {
    if (wsRetryTimer) {
      clearTimeout(wsRetryTimer);
      wsRetryTimer = 0;
    }
    const sock = ws;
    ws = null;
    if (sock) {
      try { sock.close(); } catch (err) { /* ignore */ }
    }
    wsFailAll('连接已关闭');
    if (wsState !== 'error') wsState = 'idle';
    if (code !== undefined) {
      wsLastError = code === 1000 || code === 1001
        ? '服务端关闭了连接（空闲超时）'
        : '服务端关闭了连接（code=' + code + (reason ? ', ' + reason : '') + '）';
    }
    updateWsStatus();
  }

  function wsHandleEnvelope(env) {
    if (env.event === MM_WS_EV.PING) {
      if (ws && ws.readyState === 1) {
        try { ws.send(pbReplyPing(env.id)); } catch (err) { /* ignore */ }
      }
      return;
    }
    if (env.event === MM_WS_EV.READY) {
      if (ws && ws.onready) {
        const cb = ws.onready;
        ws.onready = null;
        cb();
      }
      return;
    }
    if (env.reply_id && wsPending[env.reply_id]) {
      const p = wsPending[env.reply_id];
      delete wsPending[env.reply_id];
      clearTimeout(p.timer);
      p.resolve(env);
    }
  }

  function wsRequest(event, data, timeout) {
    return new Promise((resolve, reject) => {
      if (!ws || ws.readyState !== 1) {
        reject(new Error('连接已断开'));
        return;
      }
      wsSeq += 1;
      const id = 'req-' + wsSeq;
      const timer = setTimeout(() => {
        if (wsPending[id]) {
          delete wsPending[id];
          reject(new Error('请求超时'));
        }
      }, timeout || 10000);
      wsPending[id] = { resolve, reject, timer };
      try {
        ws.send(pbEncodeEnvelope(id, event, data));
      } catch (err) {
        clearTimeout(timer);
        delete wsPending[id];
        reject(err);
      }
    });
  }

  function wsErrorText(env) {
    const errs = env && env.errors;
    if (errs && errs.length) {
      const e = errs[0];
      const code = e.code || e.kind || '';
      const msg = e.message || e.detail || '';
      return (code ? code + ' ' : '') + msg;
    }
    return '';
  }

  function wsConnect() {
    if (ws && ws.readyState === 1 && wsState === 'ready') return Promise.resolve(true);
    if (wsConnectPromise) return wsConnectPromise;
    if (!mm.wsToken) {
      wsLastError = '未配置网页 Token';
      wsState = 'error';
      updateWsStatus();
      return Promise.resolve(false);
    }
    wsState = 'connecting';
    wsLastError = '';
    updateWsStatus();
    wsConnectPromise = new Promise((resolve) => {
      let sock = null;
      let settled = false;
      let readyTimer = 0;
      const finish = (ok) => {
        if (settled) return;
        settled = true;
        clearTimeout(readyTimer);
        wsConnectPromise = null;
        if (ok) {
          wsState = 'ready';
          wsRetryCount = 0;
          wsLastError = '';
        } else {
          wsState = 'error';
        }
        updateWsStatus();
        resolve(ok);
      };
      try {
        sock = new WebSocket(MM_WS_URL + '?token=' + encodeURIComponent(mm.wsToken));
      } catch (err) {
        wsLastError = '无法建立连接：' + ((err && err.message) || String(err));
        finish(false);
        return;
      }
      sock.binaryType = 'arraybuffer';
      ws = sock;
      wsPending = {};
      wsWord = null;
      wsPhase = 'recall';
      wsProgress = null;
      wsRetryCount = 0;
      readyTimer = setTimeout(() => {
        wsLastError = '等待 SYSTEM_READY 超时';
        if (ws === sock) {
          ws = null;
          try { sock.close(); } catch (err) { /* ignore */ }
        }
        finish(false);
      }, 12000);
      sock.onopen = () => { /* 等服务端推 SYSTEM_READY */ };
      sock.onmessage = (ev) => {
        if (ws !== sock) return;
        if (typeof ev.data === 'string') return;
        try {
          const env = pbParseEnvelope(new Uint8Array(ev.data));
          wsHandleEnvelope(env);
        } catch (err) { /* ignore bad frame */ }
      };
      sock.onerror = () => {
        if (ws !== sock) return;
        wsLastError = '网络错误';
      };
      sock.onclose = (ev) => {
        if (ws !== sock) return;
        ws = null;
        wsFailAll('连接已断开');
        if (!settled) {
          wsLastError = ev.code === 3401
            ? 'Token 无效或已过期，请重新获取网页 Token'
            : '连接被关闭（code=' + ev.code + (ev.reason ? ', ' + ev.reason : '') + '）';
          wsState = 'error';
          finish(false);
          return;
        }
        if (wsState === 'ready') {
          wsLastError = ev.code === 1000 || ev.code === 1001
            ? '服务端关闭了连接（空闲超时）'
            : '连接断开（code=' + ev.code + (ev.reason ? ', ' + ev.reason : '') + '）';
          wsState = 'idle';
          updateWsStatus();
          if (isMMWsListId(settings.listId)) {
            if (wsRetryCount < 3) {
              wsRetryCount += 1;
              wsRetryTimer = setTimeout(() => {
                wsRetryTimer = 0;
                if (isMMWsListId(settings.listId) && wsState !== 'ready') wsStart(true);
              }, 1500 * wsRetryCount);
            } else {
              updateStatus('连接断开：' + wsLastError);
            }
          }
        }
      };
      sock.onready = () => { finish(true); };
    });
    return wsConnectPromise;
  }

  function wsSetProgress(prog) {
    if (!prog || !prog.total) return;
    wsProgress = prog;
    mm.progress = { finished: prog.finished, total: prog.total, time: wsWord ? wsWord.study_time_ms : 0 };
    gmSet(KEY_MM, mm);
  }

  function wsApplyWord(word) {
    wsBusy = false;
    if (!word || !word.id) {
      wsWord = null;
      wsPhase = 'done';
      if (wsProgress && wsProgress.total && wsProgress.finished >= wsProgress.total) {
        updateStatus('今日队列已学完');
      }
      updateWsStatus();
      render();
      return;
    }
    wsWord = word;
    wsPhase = 'recall';
    wsBusy = false;
    wsRecvAt = Date.now();
    wsRecallMs = 0;
    wsJudgeStart = 0;
    wsDisarmWell();
    if (word.progress) wsSetProgress(word.progress);
    updateWsStatus();
    render();
  }

  async function wsInitStudy() {
    const env = await wsRequest(MM_WS_EV.INIT, new Uint8Array(0), 15000);
    if (!env.success) throw new Error('初始化失败：' + (wsErrorText(env) || '未知错误'));
    const wen = await wsRequest(MM_WS_EV.GET_WORD, pbEncodeGetWord(false), 10000);
    if (!wen.success) throw new Error('取词失败：' + (wsErrorText(wen) || '未知错误'));
    wsApplyWord(pbParseGetWordResponse(wen.data));
  }

  async function wsStart(forceReconnect) {
    if (!mm.wsToken) {
      const cookieToken = readWebToken();
      if (cookieToken) {
        mm.wsToken = cookieToken;
        gmSet(KEY_MM, mm);
        if (wsStatusEl) {
          const inp = panel && panel.querySelector('.mp-mm-wstoken');
          if (inp) inp.value = cookieToken;
        }
      }
    }
    if (!mm.wsToken) {
      updateWsStatus();
      updateStatus('先粘贴网页 Token 或点「读取网页 Token」');
      return;
    }
    if (!forceReconnect && wsState === 'ready' && ws && ws.readyState === 1) return;
    if (wsBusy) return;
    wsBusy = true;
    wsState = 'connecting';
    updateWsStatus();
    wsClose();
    try {
      const ok = await wsConnect();
      if (!ok) throw new Error(wsLastError || '连接失败');
      await wsInitStudy();
      updateStatus('网页端已连接');
    } catch (err) {
      wsLastError = (err && err.message) || String(err);
      wsState = 'error';
      wsBusy = false;
      updateWsStatus();
      updateStatus('连接失败：' + wsLastError);
    }
  }

  function wsDisarmWell() {
    if (wsWellTimer) {
      clearTimeout(wsWellTimer);
      wsWellTimer = 0;
    }
    wsWellArmed = 0;
    const btn = root.querySelector('.mw-rate[data-rate="4"]');
    if (btn) btn.textContent = '太简单';
  }

  function wsRate(key, byClick) {
    if (!wsWord || wsPhase !== 'reveal' || wsBusy) return;
    if (key === '4' && !byClick) return;
    wsDisarmWell();
    wsSubmit(MM_WS_RATE[key].value);
  }

  function wsReveal() {
    if (wsPhase !== 'recall' || !wsWord) return;
    wsRecallMs = Date.now() - wsRecvAt;
    wsPhase = 'reveal';
    wsJudgeStart = Date.now();
    updateWsStatus();
    render();
  }

  async function wsSubmit(value) {
    if (wsPhase !== 'reveal' || !wsWord || wsBusy) return;
    wsBusy = true;
    wsDisarmWell();
    let recallMs = Math.max(wsRecallMs, 300);
    let studyMs = Math.max(Date.now() - wsJudgeStart, 300);
    const elapsed = Date.now() - wsRecvAt;
    const budget = elapsed - 100;
    if (recallMs + studyMs > budget) {
      const ratio = Math.max(0, budget) / (recallMs + studyMs);
      recallMs = Math.max(300, Math.floor(recallMs * ratio));
      studyMs = Math.max(300, Math.floor(studyMs * ratio));
      if (recallMs + studyMs > budget) {
        await new Promise((resolve) => setTimeout(resolve, recallMs + studyMs - budget));
      }
    }
    const cur = wsWord;
    updateWsStatus('提交中…');
    try {
      const env = await wsRequest(MM_WS_EV.SUBMIT, pbEncodeSubmit(cur.id, value, recallMs, studyMs), 10000);
      if (!env.success) throw new Error(wsErrorText(env) || '服务端拒绝');
      const next = pbParseSubmitResponse(env.data);
      if (next && next.progress) wsSetProgress(next.progress);
      wsApplyWord(next);
      updateStatus('已提交：' + MM_WS_RATE[String(value)].name);
      if (mm.token) syncMaimemo();
    } catch (err) {
      wsBusy = false;
      wsPhase = 'reveal';
      wsLastError = '提交失败：' + ((err && err.message) || String(err));
      updateWsStatus();
      updateStatus(wsLastError);
      render();
    }
  }

  async function wsPrev() {
    if (!ws || wsState !== 'ready' || !wsWord || wsBusy) return;
    if (wsPhase === 'recall') {
      updateStatus('先看答案再回退');
      return;
    }
    wsBusy = true;
    wsDisarmWell();
    try {
      const env = await wsRequest(MM_WS_EV.GET_WORD, pbEncodeGetWord(true), 10000);
      if (!env.success) throw new Error(wsErrorText(env) || '没有可回退的词');
      const word = pbParseGetWordResponse(env.data);
      if (!word || !word.id) throw new Error('没有可回退的词');
      wsBusy = false;
      wsApplyWord(word);
      updateStatus('已回退到上一个词');
    } catch (err) {
      wsBusy = false;
      updateStatus('回退失败：' + ((err && err.message) || String(err)));
    }
  }

  function wsWordPhonetic(item) {
    if (item && item.phonetic) return item.phonetic;
    if (wsWord) {
      const p = wsWord.phonetic_us || wsWord.phonetic_uk;
      if (p) return /[\[\/]/.test(p) ? p : '[' + p + ']';
      const entry = dictLookup(wsWord.spelling);
      if (entry && entry[0]) return entry[0];
    }
    return '';
  }

  function wsWordMeaning(item) {
    if (wsWord && wsWord.interpretation) return wsWord.interpretation;
    if (item && item.meaning) return item.meaning;
    const entry = wsWord ? dictLookup(wsWord.spelling) : null;
    if (entry && entry[1]) return entry[1];
    return (wsWord && bingCache[wsWord.spelling]) || '';
  }

  function wsWordExampleText() {
    if (!wsWord || !wsWord.examples || !wsWord.examples.length) return '';
    const ex = wsWord.examples[0];
    return [ex.en, ex.cn].filter(Boolean).join(' ');
  }

  function wsWordNoteText() {
    if (!wsWord || !wsWord.notes || !wsWord.notes.length) return '';
    const n = wsWord.notes[0];
    return (n.title ? n.title + '：' : '') + n.text;
  }

  function bingLookup(word) {
    return new Promise((resolve, reject) => {
      if (typeof GM_xmlhttpRequest !== 'function') {
        reject(new Error('需要 Tampermonkey 的跨域请求权限'));
        return;
      }
      const url = 'https://cn.bing.com/dict/SerpHoverTrans?q=' + encodeURIComponent(word) + '&mkt=zh-CN';
      GM_xmlhttpRequest({
        method: 'GET',
        url,
        headers: { 'Accept': 'text/html,*/*' },
        timeout: 12000,
        onload: (res) => {
          if (res.status < 200 || res.status >= 300) {
            reject(new Error('HTTP ' + res.status));
            return;
          }
          const text = res.responseText || '';
          if (!text.trim()) {
            resolve(null);
            return;
          }
          try {
            const doc = new DOMParser().parseFromString(text, 'text/html');
            const attr = doc.querySelector('.ht_attr');
            const phonetic = attr ? attr.textContent.replace(/[[\]]/g, '').trim() : '';
            const parts = [];
            doc.querySelectorAll('li').forEach((li) => {
              const pos = li.querySelector('.ht_pos');
              const trs = li.querySelector('.ht_trs');
              const tr = trs ? trs.textContent.trim() : '';
              if (!tr) return;
              parts.push((pos ? pos.textContent.trim() + ' ' : '') + tr);
            });
            let meaning = parts.join(' / ');
            if (meaning.length > 80) meaning = meaning.slice(0, 79) + '…';
            resolve(meaning ? { phonetic, meaning } : null);
          } catch (err) {
            resolve(null);
          }
        },
        onerror: () => reject(new Error('网络错误')),
        ontimeout: () => reject(new Error('超时'))
      });
    });
  }

  function maybeBing(word) {
    if ((!dictReady && !isMMWsListId(settings.listId)) || !word || bingCache[word] || bingTried[word]) return;
    bingTried[word] = true;
    bingLookup(word).then((res) => {
      if (!res || !res.meaning) return;
      bingCache[word] = res.meaning;
      gmSet(KEY_BING, bingCache);
      if (isMMListId(settings.listId)) {
        const list = currentList();
        const cur = list.words[queue[qpos]];
        if (cur && cur.word === word) render();
      } else if (isMMWsListId(settings.listId)) {
        if (wsWord && wsWord.spelling === word) render();
      }
    }).catch(() => { /* ignore */ });
  }

  async function loadDictCache() {
    try {
      const rec = await idbGetFrom('dict', 'cn');
      if (rec && rec.data) {
        const map = new Map();
        Object.keys(rec.data).forEach((k) => map.set(k, rec.data[k]));
        dictMap = map.size ? map : null;
      }
    } catch (err) { /* ignore */ }
    if (dictMap) {
      dictReady = true;
      return true;
    }
    return false;
  }

  async function ensureDict() {
    if (dictReady || dictLoading) return;
    dictLoading = true;
    updateMmStatus('正在加载词典…');
    if (await loadDictCache()) {
      dictLoading = false;
      updateMmStatus();
      if (isMMListId(settings.listId)) render();
      return;
    }
    updateMmStatus('正在下载词典（约 4MB）…');
    for (let i = 0; i < DICT_URLS.length; i += 1) {
      try {
        const text = await gmFetch(DICT_URLS[i], 120000);
        const map = new Map();
        const lines = text.split(/\r?\n/);
        for (let j = 0; j < lines.length; j += 1) {
          const line = lines[j];
          if (!line || line.charCodeAt(0) === 35) continue;
          const a = line.indexOf('|');
          if (a <= 0) continue;
          const b = line.indexOf('|', a + 1);
          if (b <= a) continue;
          map.set(line.slice(0, a).toLowerCase(), [line.slice(a + 1, b), line.slice(b + 1)]);
        }
        if (!map.size) throw new Error('词典为空');
        dictMap = map;
        dictReady = true;
        const data = Object.fromEntries(map);
        try { await idbSetTo('dict', 'cn', { ts: Date.now(), data }); } catch (err) { /* cache optional */ }
        dictLoading = false;
        updateMmStatus();
        if (isMMListId(settings.listId)) render();
        return;
      } catch (err) { /* try next source */ }
    }
    dictMap = new Map();
    dictReady = true;
    dictLoading = false;
    updateMmStatus('词典下载失败，改用 Bing 翻译');
    if (isMMListId(settings.listId)) render();
  }

  function makeWord(parts) {
    const word = (parts[0] || '').trim();
    if (!word) return null;
    let phonetic = '';
    let meaning = '';
    let sentence = '';
    if (parts.length === 2) {
      meaning = (parts[1] || '').trim();
    } else {
      phonetic = (parts[1] || '').trim();
      meaning = (parts[2] || '').trim();
      sentence = (parts[3] || '').trim();
    }
    return meaning ? { word, phonetic, meaning, sentence } : null;
  }

  function parseWords(text, name) {
    const trimmed = (text || '').trim();
    if (!trimmed) return [];
    if (/\.json$/i.test(name) || trimmed[0] === '[' || trimmed[0] === '{') {
      try {
        const data = JSON.parse(trimmed);
        const arr = Array.isArray(data) ? data : (Array.isArray(data.words) ? data.words : []);
        return arr.map((x) => {
          const word = String(x.word || '').trim();
          const meaning = String(x.meaning || '').trim();
          if (!word || !meaning) return null;
          return {
            word,
            phonetic: String(x.phonetic || ''),
            meaning,
            sentence: String(x.sentence || '')
          };
        }).filter(Boolean);
      } catch (err) {
        if (/\.json$/i.test(name)) return [];
      }
    }
    return trimmed.split(/\r?\n/).map((line) => {
      const s = line.trim();
      if (!s || s.startsWith('#')) return null;
      let parts = s.split('|').map((x) => x.trim());
      if (parts.length === 1 && s.includes('\t')) parts = s.split('\t').map((x) => x.trim());
      if (parts.length === 1) {
        const m = s.match(/^(\S+)\s+(.+)$/);
        if (m) parts = [m[1], '', m[2], ''];
      }
      return makeWord(parts);
    }).filter(Boolean);
  }

  function isDarkPage() {
    let el = document.body;
    while (el) {
      const bg = getComputedStyle(el).backgroundColor;
      if (bg && bg !== 'transparent' && bg !== 'rgba(0, 0, 0, 0)') {
        const nums = bg.match(/\d+(\.\d+)?/g);
        if (nums && nums.length >= 3) {
          const r = Number(nums[0]);
          const g = Number(nums[1]);
          const b = Number(nums[2]);
          return (0.299 * r + 0.587 * g + 0.114 * b) < 110;
        }
      }
      el = el.parentElement;
    }
    return false;
  }

  function ensureQueue() {
    const list = currentList();
    if (!list.words.length) return;
    if (queue.length !== list.words.length) restoreQueue();
  }

  const root = document.createElement('div');
  root.id = 'mw-root';
  root.innerHTML =
    '<span class="mw-mark"></span>' +
    '<span class="mw-word"></span>' +
    '<span class="mw-sep"> · </span>' +
    '<span class="mw-mean"></span>' +
    '<span class="mw-rates">' +
      '<button class="mw-rate" type="button" data-rate="1" title="认识 (Z)">认识</button>' +
      '<button class="mw-rate" type="button" data-rate="2" title="模糊 (X)">模糊</button>' +
      '<button class="mw-rate" type="button" data-rate="3" title="忘记 (C)">忘记</button>' +
      '<button class="mw-rate" type="button" data-rate="4" title="太简单（仅点击）">太简单</button>' +
    '</span>' +
    '<span class="mw-progress"></span>';

  const markEl = root.querySelector('.mw-mark');
  const wordEl = root.querySelector('.mw-word');
  const meanEl = root.querySelector('.mw-mean');
  const progressEl = root.querySelector('.mw-progress');
  const ratesEl = root.querySelector('.mw-rates');
  let rootHover = false;

  function renderWs() {
    const list = currentList();
    const item = list.words.length ? list.words[0] : null;
    root.classList.remove('mw-revealed');
    markEl.textContent = '';
    if (wsState === 'connecting') {
      wordEl.textContent = '连接中…';
      meanEl.textContent = '';
      progressEl.textContent = '';
      return;
    }
    if (wsState === 'error') {
      wordEl.textContent = '连接失败';
      meanEl.textContent = wsLastError || '';
      progressEl.textContent = '';
      return;
    }
    if (!wsWord) {
      wordEl.textContent = wsPhase === 'done' ? '今日队列已学完' : '未连接';
      meanEl.textContent = '';
      progressEl.textContent = wsProgress && wsProgress.total
        ? '墨墨 ' + wsProgress.finished + '/' + wsProgress.total : '';
      return;
    }
    wordEl.textContent = wsWord.spelling || (item ? item.word : '');
    const shown = wsPhase === 'reveal';
    if (shown) {
      root.classList.add('mw-revealed');
      const ph = wsWordPhonetic(item);
      const mean = wsWordMeaning(item).replace(/\s*\n\s*/g, ' / ');
      const parts = [(ph ? ph + ' ' : '') + mean];
      if (settings.showExample) {
        const exText = wsWordExampleText();
        if (exText) parts.push(exText);
      }
      if (settings.showNote) {
        const noteText = wsWordNoteText();
        if (noteText) parts.push(noteText);
      }
      meanEl.textContent = parts.filter(Boolean).join(' · ');
      if (!mean) maybeBing(wsWord.spelling);
    } else {
      meanEl.textContent = '';
    }
    let prog = wsProgress && wsProgress.total
      ? '墨墨 ' + wsProgress.finished + '/' + wsProgress.total
      : '';
    progressEl.textContent = prog;
  }

  function render() {
    if (isMMWsListId(settings.listId)) {
      renderWs();
      return;
    }
    ensureQueue();
    const list = currentList();
    if (!list.words.length) {
      markEl.textContent = '';
      wordEl.textContent = '词库为空';
      meanEl.textContent = '';
      progressEl.textContent = '';
      return;
    }
    const item = list.words[queue[qpos]] || list.words[0];
    const isMM = isMMListId(settings.listId);
    markEl.textContent = isMM && mm.marks ? (item.isNew ? '新' : '复') : '';
    wordEl.textContent = item.word;
    meanEl.textContent = item.meaning;
    let prog = (qpos + 1) + '/' + queue.length;
    if (isMM && mm.progress && mm.progress.total) {
      prog += ' · 墨墨 ' + mm.progress.finished + '/' + mm.progress.total;
    }
    progressEl.textContent = prog;
    saveProgress();
    if (isMM && !item.meaning) maybeBing(item.word);
  }

  function nextWord() {
    if (isMMWsListId(settings.listId)) {
      if (wsPhase === 'recall') wsReveal();
      return;
    }
    const list = currentList();
    if (!list.words.length) return;
    ensureQueue();
    qpos += 1;
    if (qpos >= queue.length) resetQueue();
    render();
  }

  function prevWord() {
    if (isMMWsListId(settings.listId)) {
      wsPrev();
      return;
    }
    const list = currentList();
    if (!list.words.length) return;
    ensureQueue();
    qpos -= 1;
    if (qpos < 0) qpos = queue.length - 1;
    render();
  }

  function siteAllowed() {
    if (settings.siteMode !== 'list') return true;
    const host = location.hostname;
    if (!host) return false;
    return (settings.sites || []).some((s) => host === s || host.endsWith('.' + s));
  }

  function shouldShow() {
    if (!settings.revealNear) return true;
    if (panel && panel.style.display === 'block') return true;
    if (drag) return true;
    return nearCursor;
  }

  function apply() {
    root.className = 'mw-' + settings.style +
      (isMMWsListId(settings.listId) ? ' mw-ws' : '') +
      (isMMWsListId(settings.listId) && wsPhase === 'reveal' ? ' mw-revealed' : '') +
      (hidden ? ' mw-hidden' : '') +
      (settings.invertDark && isDarkPage() ? ' mw-invert' : '') +
      (siteAllowed() ? '' : ' mw-site-off') +
      (shouldShow() ? '' : ' mw-away');
    root.style.fontSize = settings.size + 'px';
    progressEl.style.display = settings.progress ? '' : 'none';
  }

  function setPos(left, top) {
    const rect = root.getBoundingClientRect();
    const maxLeft = Math.max(0, window.innerWidth - rect.width);
    const maxTop = Math.max(0, window.innerHeight - rect.height);
    root.style.left = Math.max(0, Math.min(left, maxLeft)) + 'px';
    root.style.top = Math.max(0, Math.min(top, maxTop)) + 'px';
    root.style.right = 'auto';
    root.style.bottom = 'auto';
  }

  function clamp(n, min, max) {
    return Math.max(min, Math.min(n, max));
  }

  function anchorsFromRect(rect) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    return {
      ax: rect.left + rect.width / 2 < vw / 2 ? 'left' : 'right',
      ay: rect.top + rect.height / 2 < vh / 2 ? 'top' : 'bottom',
      left: rect.left,
      top: rect.top,
      right: vw - rect.right,
      bottom: vh - rect.bottom
    };
  }

  function applyAnchors(p) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (p.ax === 'left') {
      root.style.left = clamp(Number(p.left) || 0, 0, Math.max(0, vw - 40)) + 'px';
      root.style.right = 'auto';
    } else {
      root.style.right = clamp(Number(p.right) || 0, 0, Math.max(0, vw - 40)) + 'px';
      root.style.left = 'auto';
    }
    if (p.ay === 'top') {
      root.style.top = clamp(Number(p.top) || 0, 0, Math.max(0, vh - 16)) + 'px';
      root.style.bottom = 'auto';
    } else {
      root.style.bottom = clamp(Number(p.bottom) || 0, 0, Math.max(0, vh - 16)) + 'px';
      root.style.top = 'auto';
    }
  }

  let posSaveTimer = 0;

  function persistPos() {
    savedPos = anchorsFromRect(root.getBoundingClientRect());
    gmSet(KEY_POS, savedPos);
  }

  function queuePosSave() {
    if (posSaveTimer) return;
    posSaveTimer = setTimeout(() => {
      posSaveTimer = 0;
      persistPos();
    }, 250);
  }

  function place() {
    if (savedPos && (savedPos.ax === 'left' || savedPos.ax === 'right') &&
        (savedPos.ay === 'top' || savedPos.ay === 'bottom')) {
      applyAnchors(savedPos);
      return;
    }
    if (savedPos && Number.isFinite(savedPos.left) && Number.isFinite(savedPos.top)) {
      const rect = root.getBoundingClientRect();
      const migrated = anchorsFromRect({
        left: savedPos.left,
        top: savedPos.top,
        width: rect.width,
        height: rect.height,
        right: savedPos.left + rect.width,
        bottom: savedPos.top + rect.height
      });
      savedPos = migrated;
      gmSet(KEY_POS, migrated);
      applyAnchors(migrated);
      return;
    }
    root.style.left = 'auto';
    root.style.top = 'auto';
    root.style.right = '24px';
    root.style.bottom = '24px';
  }

  function toggleHidden() {
    hidden = !hidden;
    apply();
  }

  root.addEventListener('pointerenter', () => { rootHover = true; });
  root.addEventListener('pointerleave', () => { rootHover = false; });
  document.addEventListener('mousemove', (e) => {
    const r = root.getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right &&
      e.clientY >= r.top && e.clientY <= r.bottom + HIT_EXTRA;
    if (inside !== rootHover) rootHover = inside;
  }, { passive: true });

  ratesEl.querySelectorAll('.mw-rate').forEach((btn) => {
    btn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
    });
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      wsRate(btn.dataset.rate, true);
    });
  });

  root.addEventListener('pointerdown', (e) => {
    if (e.target && e.target.closest && e.target.closest('.mw-rate')) return;
    if (e.button !== 0) return;
    drag = {
      x: e.clientX,
      y: e.clientY,
      left: root.offsetLeft,
      top: root.offsetTop,
      moved: false
    };
    try { root.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    apply();
  });

  root.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) drag.moved = true;
    if (drag.moved) {
      setPos(drag.left + dx, drag.top + dy);
      queuePosSave();
    }
  });

  root.addEventListener('pointerup', (e) => {
    if (!drag) return;
    const moved = drag.moved;
    drag = null;
    try { root.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    if (moved) {
      if (posSaveTimer) {
        clearTimeout(posSaveTimer);
        posSaveTimer = 0;
      }
      persistPos();
    } else if (isMMWsListId(settings.listId)) {
      if (wsPhase === 'recall') wsReveal();
    } else {
      nextWord();
    }
    apply();
  });

  root.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
  });

  root.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    e.stopPropagation();
    openPanel();
  });

  let wheelAcc = 0;
  let wheelLock = 0;
  root.addEventListener('wheel', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const now = Date.now();
    if (now < wheelLock) return;
    const unit = e.deltaMode === 1 ? 16 : (e.deltaMode === 2 ? 120 : 1);
    const dy = e.deltaY * unit;
    if (!dy) return;
    if (wheelAcc && Math.sign(dy) !== Math.sign(wheelAcc)) wheelAcc = 0;
    wheelAcc += dy;
    if (Math.abs(wheelAcc) >= 40) {
      if (wheelAcc > 0) nextWord();
      else prevWord();
      wheelAcc = 0;
      wheelLock = now + 130;
    }
  }, { passive: false });

  let panel = null;
  let listSelect = null;
  let statusEl = null;
  let fileInput = null;
  let deleteBtn = null;
  let delArmId = '';
  let delTimer = 0;

  function canDeleteListId(id) {
    if (!id || id === 'builtin' || id === MM_LIST_ID || id === MM_WS_LIST_ID) return false;
    if (id.indexOf('dir:') === 0) return true;
    return customLists.some((l) => l.id === id);
  }

  function resetDeleteArm() {
    if (delTimer) {
      clearTimeout(delTimer);
      delTimer = 0;
    }
    delArmId = '';
    if (deleteBtn) deleteBtn.textContent = '删除词表';
  }

  function updateDeleteState() {
    if (!deleteBtn) return;
    deleteBtn.disabled = !canDeleteListId(settings.listId);
    if (delArmId && delArmId !== settings.listId) resetDeleteArm();
  }

  function deleteCurrentList() {
    const id = settings.listId;
    if (!canDeleteListId(id)) return;
    if (id.indexOf('dir:') === 0) {
      resetDeleteArm();
      updateStatus('文件夹词表请从文件夹里删除');
      return;
    }
    if (delArmId !== id) {
      delArmId = id;
      deleteBtn.textContent = '确认删除';
      if (delTimer) clearTimeout(delTimer);
      delTimer = setTimeout(() => {
        delTimer = 0;
        if (delArmId === id) resetDeleteArm();
      }, 3000);
      return;
    }
    customLists = customLists.filter((l) => l.id !== id);
    gmSet(KEY_LISTS, customLists);
    delete progressMap[id];
    gmSet(KEY_PROGRESS, progressMap);
    settings.listId = 'builtin';
    saveSettings();
    resetDeleteArm();
    rebuildListSelect();
    restoreQueue();
    render();
    updateStatus('已删除词表');
  }

  function rebuildListSelect() {
    if (!listSelect) return;
    const map = listMap();
    if (!map[settings.listId]) {
      settings.listId = 'builtin';
      saveSettings();
    }
    listSelect.innerHTML = '';
    Object.values(map).forEach((l) => {
      const opt = document.createElement('option');
      opt.value = l.id;
      opt.textContent = l.name + ' · ' + l.words.length;
      listSelect.appendChild(opt);
    });
    listSelect.value = settings.listId;
    updateDeleteState();
  }

  function updateStatus(text) {
    if (!statusEl) return;
    if (text) {
      statusEl.textContent = text;
      return;
    }
    if (dirCache) {
      statusEl.textContent = '文件夹：' + dirCache.folder + ' · ' + dirCache.lists.length + ' 个词表' +
        (dirNeedsAuth ? ' · 需授权刷新' : '');
    } else {
      statusEl.textContent = '未选择文件夹';
    }
  }

  function idb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open('mw-fs', 2);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('handles')) db.createObjectStore('handles');
        if (!db.objectStoreNames.contains('dict')) db.createObjectStore('dict');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error('存储被其他标签页占用，请刷新后重试'));
    });
  }

  function idbGetFrom(store, key) {
    return idb().then((db) => new Promise((resolve, reject) => {
      const tx = db.transaction(store, 'readonly').objectStore(store).get(key);
      tx.onsuccess = () => { resolve(tx.result); db.close(); };
      tx.onerror = () => { reject(tx.error); db.close(); };
    }));
  }

  function idbSetTo(store, key, value) {
    return idb().then((db) => new Promise((resolve, reject) => {
      const tx = db.transaction(store, 'readwrite').objectStore(store).put(value, key);
      tx.onsuccess = () => { resolve(); db.close(); };
      tx.onerror = () => { reject(tx.error); db.close(); };
    }));
  }

  function idbGet(key) {
    return idbGetFrom('handles', key);
  }

  function idbSet(key, value) {
    return idbSetTo('handles', key, value);
  }

  async function readFolder(handle, requestPermission) {
    try {
      const opts = { mode: 'read' };
      let perm = await handle.queryPermission(opts);
      if (perm !== 'granted' && requestPermission) {
        perm = await handle.requestPermission(opts);
      }
      if (perm !== 'granted') return { ok: false, needsAuth: true };

      const lists = [];
      for await (const entry of handle.entries()) {
        const name = entry[0];
        const item = entry[1];
        if (!item || item.kind !== 'file') continue;
        if (!/\.(txt|json)$/i.test(name)) continue;
        try {
          const text = await (await item.getFile()).text();
          const words = parseWords(text, name);
          if (words.length) {
            lists.push({
              id: 'dir:' + name,
              name: name.replace(/\.(txt|json)$/i, ''),
              words
            });
          }
        } catch (err) { /* skip unreadable file */ }
      }
      dirCache = { folder: handle.name, lists, ts: Date.now() };
      gmSet(KEY_CACHE, dirCache);
      dirNeedsAuth = false;
      return { ok: true };
    } catch (err) {
      return { ok: false, error: String((err && err.message) || err) };
    }
  }

  async function loadFolderOnStart() {
    let handle = null;
    try { handle = await idbGet('dir'); } catch (err) { handle = null; }
    if (!handle) return;
    const res = await readFolder(handle, false);
    if (res.ok) {
      rebuildListSelect();
      updateStatus();
      render();
    } else if (res.needsAuth) {
      dirNeedsAuth = true;
      updateStatus();
    }
  }

  async function chooseFolder() {
    if (!window.showDirectoryPicker) {
      updateStatus('此浏览器不支持文件夹读取，请用「导入文件」');
      return;
    }
    let handle = null;
    try { handle = await idbGet('dir'); } catch (err) { handle = null; }

    if (handle) {
      const res = await readFolder(handle, true);
      if (res.ok) {
        adoptFolder();
        return;
      }
    }

    try {
      const picked = await window.showDirectoryPicker({ mode: 'read' });
      try { await idbSet('dir', picked); } catch (err) { /* handle clone may fail in test env */ }
      const res = await readFolder(picked, true);
      if (res.ok) {
        adoptFolder();
      } else if (res.error) {
        updateStatus('读取失败：' + res.error);
      }
    } catch (err) {
      /* user cancelled */
    }
  }

  function adoptFolder() {
    if (dirCache && dirCache.lists.length && settings.listId === 'builtin') {
      settings.listId = dirCache.lists[0].id;
      saveSettings();
      restoreQueue();
    }
    rebuildListSelect();
    updateStatus();
    render();
  }

  async function importFiles(files) {
    const added = [];
    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      try {
        const words = parseWords(await file.text(), file.name);
        if (!words.length) continue;
        added.push({
          id: 'import:' + Date.now() + ':' + i,
          name: file.name.replace(/\.(txt|json)$/i, ''),
          words
        });
      } catch (err) { /* skip */ }
    }
    if (!added.length) return;
    customLists = customLists.filter((l) => !added.some((a) => a.name === l.name)).concat(added);
    gmSet(KEY_LISTS, customLists);
    settings.listId = added[0].id;
    saveSettings();
    restoreQueue();
    rebuildListSelect();
    render();
    updateStatus('已导入 ' + added.length + ' 个词表');
  }

  function gmFetch(url, timeout) {
    return new Promise((resolve, reject) => {
      if (typeof GM_xmlhttpRequest === 'function') {
        GM_xmlhttpRequest({
          method: 'GET',
          url,
          timeout: timeout || 15000,
          onload: (res) => {
            if (res.status >= 200 && res.status < 300) resolve(res.responseText);
            else reject(new Error('HTTP ' + res.status));
          },
          onerror: () => reject(new Error('网络错误')),
          ontimeout: () => reject(new Error('超时'))
        });
        return;
      }
      fetch(url, { cache: 'no-cache' }).then((r) => {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.text();
      }).then(resolve, reject);
    });
  }

  async function updateRemoteList() {
    updateStatus('正在从 GitHub 获取词表…');
    let lastErr = null;
    for (let i = 0; i < REMOTE_URLS.length; i += 1) {
      try {
        let text = await gmFetch(REMOTE_URLS[i]);
        if (/^https:\/\/api\.github\.com\//.test(REMOTE_URLS[i])) {
          const data = JSON.parse(text);
          const bin = atob(String(data.content || '').replace(/\s+/g, ''));
          const bytes = new Uint8Array(bin.length);
          for (let j = 0; j < bin.length; j += 1) bytes[j] = bin.charCodeAt(j);
          text = new TextDecoder('utf-8').decode(bytes);
        }
        const words = parseWords(text, REMOTE_LIST.file);
        if (!words.length) throw new Error('词表为空');
        customLists = customLists.filter((l) => l.id !== REMOTE_LIST.id).concat([{
          id: REMOTE_LIST.id,
          name: REMOTE_LIST.name,
          words
        }]);
        gmSet(KEY_LISTS, customLists);
        settings.listId = REMOTE_LIST.id;
        saveSettings();
        restoreQueue();
        rebuildListSelect();
        render();
        updateStatus('已更新：' + words.length + ' 词');
        return words.length;
      } catch (err) {
        lastErr = err;
      }
    }
    updateStatus('更新失败：' + ((lastErr && lastErr.message) || String(lastErr)));
    return 0;
  }

  function syncSites() {
    if (!panel) return;
    const host = location.hostname;
    const hostEl = panel.querySelector('.mp-host');
    const addBtn = panel.querySelector('.mp-site-add');
    const box = panel.querySelector('.mp-sites');
    hostEl.textContent = host || '无域名';
    panel.querySelector('.mp-listonly').checked = settings.siteMode === 'list';

    box.innerHTML = '';
    (settings.sites || []).forEach((s) => {
      const chip = document.createElement('span');
      chip.className = 'mp-chip';
      chip.textContent = s;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = '×';
      remove.title = '移除';
      remove.addEventListener('click', () => {
        settings.sites = (settings.sites || []).filter((v) => v !== s);
        saveSettings();
        syncSites();
        apply();
      });
      chip.appendChild(remove);
      box.appendChild(chip);
    });

    const matched = host && (settings.sites || []).some((s) => host === s || host.endsWith('.' + s));
    addBtn.textContent = matched ? '移除当前网站' : '加入当前网站';
    addBtn.disabled = !host;
    if (settings.siteMode === 'list' && !(settings.sites || []).length) {
      const empty = document.createElement('span');
      empty.className = 'mp-chip';
      empty.textContent = '列表为空';
      box.appendChild(empty);
    }
  }

  function syncPanel() {
    if (!panel) return;
    panel.querySelectorAll('[data-style]').forEach((btn) => {
      btn.classList.toggle('on', btn.dataset.style === settings.style);
    });
    panel.querySelectorAll('[data-size]').forEach((btn) => {
      btn.classList.toggle('on', Number(btn.dataset.size) === settings.size);
    });
    panel.querySelectorAll('input[data-k]').forEach((input) => {
      input.checked = Boolean(settings[input.dataset.k]);
    });
    const footTip = panel.querySelector('.mp-foot span');
    if (footTip) footTip.textContent = '右键浮层设置 · Alt+W 隐藏';
    panel.querySelectorAll('input[data-mm]').forEach((input) => {
      input.checked = Boolean(mm[input.dataset.mm]);
    });
    const wsTokenInput = panel.querySelector('.mp-mm-wstoken');
    if (wsTokenInput && document.activeElement !== wsTokenInput) wsTokenInput.value = mm.wsToken;
    updateMmStatus();
    updateWsStatus();
    rebuildListSelect();
    syncSites();
    updateStatus();
  }

  function ensurePanel() {
    if (panel) return;
    panel = document.createElement('div');
    panel.id = 'mw-panel';
    panel.style.display = 'none';
    panel.innerHTML =
      '<div class="mp-head"><span>墨鱼背单词</span><button class="mp-x" title="关闭">×</button></div>' +
      '<div class="mp-body">' +
        '<div class="mp-row"><div class="mp-label">样式</div><div class="mp-styles">' +
          '<button class="mp-btn" data-style="a">A 注释</button>' +
          '<button class="mp-btn" data-style="b">B 双行</button>' +
          '<button class="mp-btn" data-style="c">C 脚注</button>' +
          '<button class="mp-btn" data-style="e">E 一行</button>' +
        '</div></div>' +
        '<div class="mp-row"><div class="mp-label">字号</div><div class="mp-sizes">' +
          '<button class="mp-btn" data-size="10">10</button>' +
          '<button class="mp-btn" data-size="11">11</button>' +
          '<button class="mp-btn" data-size="12">12</button>' +
          '<button class="mp-btn" data-size="13">13</button>' +
        '</div></div>' +
        '<div class="mp-row"><div class="mp-label">词库</div><div class="mp-col">' +
          '<select class="mp-list" aria-label="词库"></select>' +
          '<div class="mp-actions">' +
            '<button class="mp-btn mp-folder">读取文件夹</button>' +
            '<button class="mp-btn mp-import">导入文件</button>' +
            '<button class="mp-btn mp-remote">更新词表</button>' +
            '<button class="mp-btn mp-del" disabled>删除词表</button>' +
          '</div>' +
          '<div class="mp-status"></div>' +
        '</div></div>' +
        '<div class="mp-row"><div class="mp-label">墨墨</div><div class="mp-col">' +
          '<input type="password" class="mp-mm-token" placeholder="粘贴墨墨 Token" autocomplete="off">' +
          '<div class="mp-actions">' +
            '<button class="mp-btn mp-mm-save">保存</button>' +
            '<button class="mp-btn mp-mm-sync">立即同步</button>' +
            '<a class="mp-btn mp-mm-open" href="' + MM_TOKEN_PAGE + '" target="_blank" rel="noopener">获取 Token</a>' +
          '</div>' +
          '<div class="mp-mm-status"></div>' +
          '<div class="mp-toggles" style="margin:6px 0 0">' +
            '<label><input type="checkbox" data-mm="pickPending">未学习</label>' +
            '<label><input type="checkbox" data-mm="pickNew">今天新学</label>' +
            '<label><input type="checkbox" data-mm="pickReview">复习过</label>' +
          '</div>' +
          '<div class="mp-toggles" style="margin:6px 0 0">' +
            '<label><input type="checkbox" data-mm="auto">每天自动同步</label>' +
            '<label><input type="checkbox" data-mm="marks">显示新/复标记</label>' +
          '</div>' +
          '<div class="mp-mm-sep">网页背词（同步回墨墨）</div>' +
          '<input type="password" class="mp-mm-wstoken" placeholder="粘贴网页版 ws_token" autocomplete="off">' +
          '<div class="mp-actions">' +
            '<button class="mp-btn mp-mm-wssave">保存并连接</button>' +
            '<button class="mp-btn mp-mm-wsfetch">读取网页 Token</button>' +
            '<button class="mp-btn mp-mm-wsstop">断开</button>' +
            '<a class="mp-btn mp-mm-wsopen" href="' + MM_WEB_PAGE + '" target="_blank" rel="noopener">打开墨墨网页版</a>' +
          '</div>' +
          '<div class="mp-mm-status mp-mm-wsstatus"></div>' +
        '</div></div>' +
        '<div class="mp-row"><div class="mp-label">网站</div><div class="mp-col">' +
          '<label class="mp-check"><input type="checkbox" class="mp-listonly"> 仅在指定网站显示</label>' +
          '<div class="mp-site-line"><span class="mp-host"></span><button class="mp-btn mp-site-add">加入当前网站</button></div>' +
          '<div class="mp-sites"></div>' +
        '</div></div>' +
        '<div class="mp-toggles">' +
          '<label><input type="checkbox" data-k="revealNear">靠近时显示</label>' +
          '<label><input type="checkbox" data-k="showExample">显示例句</label>' +
          '<label><input type="checkbox" data-k="showNote">显示助记</label>' +
          '<label><input type="checkbox" data-k="invertDark">深色页面反白</label>' +
          '<label><input type="checkbox" data-k="progress">显示进度</label>' +
        '</div>' +
        '<div class="mp-foot"><button class="mp-btn mp-reset">重置位置</button><span>右键浮层设置 · Alt+W 隐藏</span></div>' +
      '</div>';

    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.txt,.json';
    input.multiple = true;
    input.hidden = true;
    panel.appendChild(input);
    fileInput = input;

    listSelect = panel.querySelector('.mp-list');
    statusEl = panel.querySelector('.mp-status');
    mmStatusEl = panel.querySelector('.mp-mm-status');
    deleteBtn = panel.querySelector('.mp-del');
    const mmTokenInput = panel.querySelector('.mp-mm-token');
    mmTokenInput.value = mm.token;
    wsStatusEl = panel.querySelector('.mp-mm-wsstatus');
    const wsTokenInput = panel.querySelector('.mp-mm-wstoken');
    wsTokenInput.value = mm.wsToken;

    panel.querySelector('.mp-mm-wssave').addEventListener('click', () => {
      mm.wsToken = wsTokenInput.value.trim();
      gmSet(KEY_MM, mm);
      wsClose();
      wsBusy = false;
      if (!mm.wsToken && isMMWsListId(settings.listId)) {
        settings.listId = mm.token ? MM_LIST_ID : 'builtin';
        saveSettings();
        wsWord = null;
        wsPhase = 'recall';
        wsState = 'idle';
      }
      if (mm.wsToken) {
        settings.listId = MM_WS_LIST_ID;
        saveSettings();
        wsWord = null;
        wsPhase = 'recall';
        wsState = 'idle';
        wsLastError = '';
      }
      rebuildListSelect();
      restoreQueue();
      render();
      apply();
      if (mm.wsToken) {
        updateWsStatus('连接中…');
        wsStart(true).then(() => {
          if (wsState === 'ready') updateStatus('网页端已连接');
        });
      } else {
        updateWsStatus();
      }
    });

    panel.querySelector('.mp-mm-wsfetch').addEventListener('click', () => {
      const tok = readWebToken();
      if (!tok) {
        updateWsStatus('当前页面不是墨墨网页版，请先点「打开墨墨网页版」登录');
        return;
      }
      wsTokenInput.value = tok;
      mm.wsToken = tok;
      gmSet(KEY_MM, mm);
      settings.listId = MM_WS_LIST_ID;
      saveSettings();
      wsClose();
      wsBusy = false;
      wsWord = null;
      wsPhase = 'recall';
      wsState = 'idle';
      wsLastError = '';
      rebuildListSelect();
      restoreQueue();
      render();
      apply();
      updateWsStatus('连接中…');
      wsStart(true).then(() => {
        if (wsState === 'ready') updateStatus('网页端已连接');
      });
    });

    panel.querySelector('.mp-mm-wsstop').addEventListener('click', () => {
      wsClose();
      wsBusy = false;
      wsWord = null;
      wsPhase = 'recall';
      wsState = 'idle';
      wsLastError = '';
      updateWsStatus();
      render();
    });

    panel.querySelector('.mp-mm-save').addEventListener('click', () => {
      mm.token = mmTokenInput.value.trim();
      gmSet(KEY_MM, mm);
      if (!mm.token && isMMListId(settings.listId)) {
        settings.listId = 'builtin';
        saveSettings();
      }
      rebuildListSelect();
      restoreQueue();
      render();
      if (mm.token) {
        updateMmStatus('已保存，正在测试…');
        syncMaimemo();
      } else {
        updateMmStatus();
      }
    });

    panel.querySelector('.mp-mm-sync').addEventListener('click', () => {
      if (!mm.token) {
        mm.token = mmTokenInput.value.trim();
        gmSet(KEY_MM, mm);
        rebuildListSelect();
      }
      syncMaimemo();
    });

    panel.querySelectorAll('input[data-mm]').forEach((checkbox) => {
      checkbox.addEventListener('change', () => {
        const key = checkbox.dataset.mm;
        mm[key] = checkbox.checked;
        gmSet(KEY_MM, mm);
        if (key.indexOf('pick') === 0) {
          rebuildListSelect();
          if (isMMListId(settings.listId)) {
            restoreQueue();
            render();
          }
        }
        if (key === 'marks') render();
        if (key === 'auto') maybeAutoSync();
      });
    });

    panel.querySelector('.mp-x').addEventListener('click', () => {
      panel.style.display = 'none';
      apply();
    });

    panel.querySelectorAll('[data-style]').forEach((btn) => {
      btn.addEventListener('click', () => {
        settings.style = btn.dataset.style;
        saveSettings();
        apply();
        syncPanel();
      });
    });

    panel.querySelectorAll('[data-size]').forEach((btn) => {
      btn.addEventListener('click', () => {
        settings.size = Number(btn.dataset.size);
        saveSettings();
        apply();
        syncPanel();
      });
    });

    panel.querySelectorAll('input[data-k]').forEach((checkbox) => {
      checkbox.addEventListener('change', () => {
        settings[checkbox.dataset.k] = checkbox.checked;
        saveSettings();
        apply();
        if (checkbox.dataset.k === 'showExample' || checkbox.dataset.k === 'showNote') render();
      });
    });

    panel.querySelector('.mp-listonly').addEventListener('change', (e) => {
      settings.siteMode = e.target.checked ? 'list' : 'all';
      saveSettings();
      syncSites();
      apply();
    });

    panel.querySelector('.mp-site-add').addEventListener('click', () => {
      const host = location.hostname;
      if (!host) return;
      const sites = settings.sites || [];
      const idx = sites.findIndex((s) => host === s || host.endsWith('.' + s));
      settings.sites = idx >= 0 ? sites.filter((_, i) => i !== idx) : sites.concat(host);
      saveSettings();
      syncSites();
      apply();
    });

    listSelect.addEventListener('change', () => {
      const wasWs = isMMWsListId(settings.listId);
      settings.listId = listSelect.value;
      saveSettings();
      resetDeleteArm();
      updateDeleteState();
      if (wasWs && !isMMWsListId(settings.listId)) {
        wsClose();
        wsWord = null;
        wsPhase = 'recall';
        wsState = 'idle';
        wsLastError = '';
        updateWsStatus();
      }
      restoreQueue();
      render();
      apply();
      if (isMMListId(settings.listId)) ensureDict();
      if (isMMWsListId(settings.listId) && wsState !== 'ready' && !wsConnectPromise) wsStart(true);
    });

    panel.querySelector('.mp-folder').addEventListener('click', chooseFolder);
    panel.querySelector('.mp-import').addEventListener('click', () => fileInput.click());
    panel.querySelector('.mp-remote').addEventListener('click', updateRemoteList);
    deleteBtn.addEventListener('click', deleteCurrentList);
    fileInput.addEventListener('change', () => {
      const files = [...fileInput.files];
      fileInput.value = '';
      if (files.length) importFiles(files);
    });

    panel.querySelector('.mp-reset').addEventListener('click', () => {
      savedPos = null;
      gmSet(KEY_POS, null);
      root.style.left = 'auto';
      root.style.top = 'auto';
      root.style.right = '24px';
      root.style.bottom = '24px';
    });

    panel.style.display = 'none';
    document.documentElement.appendChild(panel);
  }

  function openPanel() {
    ensurePanel();
    syncPanel();
    panel.style.display = 'block';
    apply();
  }

  document.addEventListener('mousemove', (e) => {
    if (!settings.revealNear) return;
    const rect = root.getBoundingClientRect();
    const dx = Math.max(rect.left - 4 - e.clientX, 0, e.clientX - (rect.right + 4));
    const dy = Math.max(rect.top - e.clientY, 0, e.clientY - (rect.bottom + HIT_EXTRA));
    const near = Math.sqrt(dx * dx + dy * dy) < 90;
    if (near !== nearCursor) {
      nearCursor = near;
      apply();
    }
  }, { passive: true });

  window.addEventListener('keydown', (e) => {
    if (!e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'w' || e.key === 'W') {
      e.preventDefault();
      if (e.shiftKey) openPanel();
      else toggleHidden();
    }
  }, true);

  window.addEventListener('keydown', (e) => {
    if (!isMMWsListId(settings.listId)) return;
    if (!rootHover && !root.matches(':hover')) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) return;
    if (wsPhase === 'recall' && (e.key === ' ' || e.key === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter')) {
      e.preventDefault();
      e.stopPropagation();
      wsReveal();
      return;
    }
    if (wsPhase !== 'reveal') return;
    const k = e.key.toLowerCase();
    const mapped = k === 'z' ? '1' : (k === 'x' ? '2' : (k === 'c' ? '3' : (e.key >= '1' && e.key <= '3' ? e.key : '')));
    if (mapped) {
      e.preventDefault();
      e.stopPropagation();
      wsRate(mapped);
      return;
    }
    if (e.key === 'Backspace' || e.key === 'ArrowLeft') {
      e.preventDefault();
      e.stopPropagation();
      wsPrev();
    }
  }, true);

  if (typeof GM_registerMenuCommand === 'function') {
    GM_registerMenuCommand('设置', openPanel);
    GM_registerMenuCommand('隐藏 / 显示', toggleHidden);
    GM_registerMenuCommand('连接墨墨网页端', () => wsStart(true));
  }

  document.documentElement.appendChild(root);
  restoreQueue();
  render();
  apply();
  place();
  loadFolderOnStart();
  if (mm.token && isMMListId(settings.listId)) ensureDict();
  if (isMMWsListId(settings.listId)) {
    if (!mm.wsToken) {
      const cookieToken = readWebToken();
      if (cookieToken) {
        mm.wsToken = cookieToken;
        gmSet(KEY_MM, mm);
      }
    }
    if (mm.wsToken) wsStart();
  }
  maybeAutoSync();
})();
