// 页面级冒烟测试：用最小 wx / Page 运行时跑通主要页面方法
// 运行：node tests/page-smoke.js

const assert = require('assert');
const path = require('path');

const storage = {};
const routes = [];
let modalConfirm = true;

global.wx = {
  getStorageSync(key) {
    return Object.prototype.hasOwnProperty.call(storage, key) ? JSON.parse(JSON.stringify(storage[key])) : '';
  },
  setStorageSync(key, value) {
    storage[key] = JSON.parse(JSON.stringify(value));
  },
  removeStorageSync(key) {
    delete storage[key];
  },
  reLaunch(o) { routes.push({ type: 'reLaunch', url: o.url }); },
  navigateTo(o) { routes.push({ type: 'navigateTo', url: o.url }); },
  redirectTo(o) { routes.push({ type: 'redirectTo', url: o.url }); },
  navigateBack(o) { routes.push({ type: 'navigateBack' }); if (o && o.fail) o.fail({}); },
  showToast(o) { routes.push({ type: 'toast', title: o.title }); },
  showModal(o) { if (o && o.success) o.success({ confirm: modalConfirm, cancel: !modalConfirm }); },
  setClipboardData(o) { if (o && o.success) o.success({}); },
  vibrateShort() {}
};

let appInstance = null;
global.App = function (cfg) {
  appInstance = cfg;
  appInstance.globalData = appInstance.globalData || {};
};
global.getApp = function () { return appInstance; };
require(path.resolve('app.js'));
appInstance.onLaunch();

let lastCaptured = null;
global.Page = function (cfg) { lastCaptured = cfg; };
global.Component = function () {};

function instantiate(pg, extra) {
  delete require.cache[require.resolve(path.resolve(pg + '.js'))];
  lastCaptured = null;
  require(path.resolve(pg + '.js'));
  assert.ok(lastCaptured, 'Page() not called in ' + pg);
  const inst = Object.create(lastCaptured);
  inst.data = JSON.parse(JSON.stringify(lastCaptured.data || {}));
  inst.setData = function (patch, cb) {
    Object.keys(patch || {}).forEach((k) => { this.data[k] = patch[k]; });
    if (cb) cb();
  };
  inst.__route = pg;
  Object.assign(inst, extra || {});
  return inst;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
function ok(name, fn) {
  try {
    fn();
    passed += 1;
    console.log('PASS', name);
  } catch (e) {
    console.error('FAIL', name, '\n', e && e.stack ? e.stack : e);
    process.exitCode = 1;
  }
}

(async function main() {
  const account = require('../utils/account.js');
  account.resetDemoData();
  routes.length = 0;

  // ---------- login ----------
  const login = instantiate('pages/login/login');
  login.onLoad();
  login.onPickAvatar({ currentTarget: { dataset: { id: 3 } } });
  login.onNickInput({ detail: { value: '阿满' } });
  login.onPhoneInput({ detail: { value: '13800005621' } });
  login.onLogin();
  assert.strictEqual(routes.pop().url, '/pages/hub/hub');
  assert.ok(account.getSession());
  assert.strictEqual(account.getSession().role, 'user');
  ok('page login -> regular user hub', () => {});

  // ---------- hub ----------
  const hub = instantiate('pages/hub/hub');
  hub.onShow();
  assert.strictEqual(hub.data.user.nickname, '阿满');
  routes.length = 0;
  hub.goGame({ currentTarget: { dataset: { key: 'forehead' } } });
  assert.strictEqual(routes.pop().url, '/pages/forehead/home/home');
  hub.goGame({ currentTarget: { dataset: { key: 'undercover' } } });
  assert.strictEqual(routes.pop().url, '/pages/undercover/home/home');
  ok('page hub opens both games', () => {});

  // ---------- account edit ----------
  const accountPage = instantiate('pages/account/account');
  accountPage.onShow();
  accountPage.onPickAvatar({ currentTarget: { dataset: { id: 4 } } });
  accountPage.onNickInput({ detail: { value: '阿满同学' } });
  accountPage.onSave();
  assert.strictEqual(account.getSession().nickname, '阿满同学');
  assert.strictEqual(account.getSession().avatarId, 4);
  ok('page account saves profile', () => {});

  // ---------- admin gating & role management ----------
  const blockedAdmin = instantiate('pages/admin/admin');
  blockedAdmin.onShow(); // regular user -> toast + navigateBack
  assert.ok(routes.some(r => r.type === 'toast'));

  account.logout();
  account.login({ nickname: '管理员', phone: account.ADMIN_PHONE, avatarId: 2 });
  const adminPage = instantiate('pages/admin/admin');
  adminPage.onShow();
  assert.strictEqual(adminPage.data.isSuper, true);
  const target = adminPage.data.users.find(u => u.nickname === '阿满同学');
  assert.ok(target);
  assert.strictEqual(target.role, 'user');
  modalConfirm = true;
  adminPage.onToggleRole({ currentTarget: { dataset: { id: target.userId, name: target.nickname, role: 'user' } } });
  const updated = account.adminListUsers(account.getSession().userId).users.find(u => u.userId === target.userId);
  assert.strictEqual(updated.role, 'admin');
  ok('page admin promotes user to admin', () => {});

  // back to regular user for game flow
  account.logout();
  account.login({ nickname: '阿满', phone: account.DEMO_PHONE, avatarId: 4 });

  // ---------- forehead home -> room -> game -> result ----------
  const fhHome = instantiate('pages/forehead/home/home');
  fhHome.onLoad();
  fhHome.openJoin();
  fhHome.fillDemoCode();
  routes.length = 0;
  fhHome.confirmJoin();
  assert.strictEqual(routes.pop().url, '/pages/forehead/room/room?mode=join&code=482913');
  ok('page forehead home joins demo room', () => {});

  const fhRoom = instantiate('pages/forehead/room/room');
  fhRoom.onLoad({ mode: 'create' });
  assert.strictEqual(fhRoom.data.players.length, 4);
  assert.strictEqual(fhRoom.data.isHost, true);
  fhRoom.toggleRounds();
  assert.strictEqual(fhRoom.data.totalRounds, 3);
  fhRoom.toggleRounds();
  routes.length = 0;
  fhRoom.startGame();
  assert.strictEqual(routes.pop().url, '/pages/forehead/game/game');
  const match = wx.getStorageSync('forehead_match_v1');
  assert.ok(match && match.players.length === 4);

  const game = instantiate('pages/forehead/game/game');
  game._alive = true;
  game.onLoad();
  assert.strictEqual(game.data.cards.length, 24);
  assert.strictEqual(game.data.remaining, 24);
  assert.strictEqual(game.data.actionMode, 'idle');

  game.openAsk();
  assert.strictEqual(game.data.sheet, 'ask');
  game.onPickQuestion({ currentTarget: { dataset: { key: 'animal' } } });
  assert.strictEqual(game.data.sheet, '');
  await sleep(1280);
  assert.strictEqual(game.data.prompt.tone, 'answered');
  assert.ok(game.data.cards.some(c => c.suggested));
  const before = game.data.remaining;
  game.onApplySuggest();
  assert.ok(game.data.remaining < before);
  assert.strictEqual(game.data.prompt.hasSuggest, false);

  game.openGuess();
  assert.ok(game.data.guessCards.length > 0);
  // 选中真正的脑门卡以保证走通答对分支
  const afterAsk = wx.getStorageSync('forehead_match_v1');
  game.onSelectGuess({ currentTarget: { dataset: { id: afterAsk.secretCardId } } });
  game.onConfirmGuess();
  assert.strictEqual(game.data.dialog, 'correct');
  routes.length = 0;
  game.onDialogCorrect();
  assert.strictEqual(routes.pop().url, '/pages/forehead/result/result');
  const resultMatch = wx.getStorageSync('forehead_match_v1');
  assert.strictEqual(resultMatch.phase, 'result');
  assert.strictEqual(resultMatch.players[0].crowns, 1);

  const resultPage = instantiate('pages/forehead/result/result');
  resultPage.onLoad();
  assert.strictEqual(resultPage.data.isFinal, false);
  assert.strictEqual(resultPage.data.reveal.length, 4);
  assert.ok(resultPage.data.roundGain > 100);
  routes.length = 0;
  resultPage.onPrimary(); // round 2 starts with AI first
  assert.strictEqual(routes.pop().url, '/pages/forehead/game/game');
  const round2 = wx.getStorageSync('forehead_match_v1');
  assert.strictEqual(round2.round, 2);
  assert.strictEqual(round2.phase, 'ai');
  ok('page forehead full round and next round', () => {});

  // wrong-guess dialog branch on a fresh match
  const engine = require('../utils/forehead-engine.js');
  const { buildPlayers } = require('../utils/forehead-setup.js');
  wx.setStorageSync('forehead_match_v1', engine.createMatch({
    roomId: '482913',
    players: buildPlayers(account.getSession()),
    totalRounds: 5
  }));
  const gameWrong = instantiate('pages/forehead/game/game');
  gameWrong._alive = true;
  gameWrong.onLoad();
  const wrongCard = require('../utils/catalog.js').CARDS.find(c => c.id !== wx.getStorageSync('forehead_match_v1').secretCardId);
  gameWrong.openGuess();
  gameWrong.onSelectGuess({ currentTarget: { dataset: { id: wrongCard.id } } });
  gameWrong.onConfirmGuess();
  assert.strictEqual(gameWrong.data.dialog, 'wrong');
  routes.length = 0;
  gameWrong.onDialogWrong();
  assert.strictEqual(routes.pop().url, '/pages/forehead/result/result');
  assert.strictEqual(wx.getStorageSync('forehead_match_v1').phase, 'result');
  ok('page forehead wrong guess branch', () => {});

  // ---------- undercover: home -> room -> reveal -> describe -> vote -> result ----------
  const ucHome = instantiate('pages/undercover/home/home');
  ucHome.onLoad();
  routes.length = 0;
  ucHome.onCreate();
  assert.strictEqual(routes.pop().url, '/pages/room/room?mode=create');
  const ucRoom = instantiate('pages/room/room');
  ucRoom.onLoad({ mode: 'create' });
  assert.strictEqual(ucRoom.data.players.length, 4);
  routes.length = 0;
  ucRoom.startGame();
  assert.strictEqual(routes.pop().url, '/pages/undercover/reveal/reveal?new=1');

  const reveal = instantiate('pages/undercover/reveal/reveal');
  reveal.onLoad();
  assert.strictEqual(reveal.data.revealed, false);
  reveal.toggleReveal();
  assert.strictEqual(reveal.data.revealed, true);
  assert.ok(reveal.data.roleText === '平民' || reveal.data.roleText === '卧底');
  routes.length = 0;
  reveal.goDescribe();
  assert.strictEqual(routes.pop().url, '/pages/undercover/describe/describe');

  const describe = instantiate('pages/undercover/describe/describe');
  describe.onLoad();
  assert.ok(describe.data.myWord);
  describe.onDesc({ detail: { value: '这是第一句描述' } });
  routes.length = 0;
  describe.submit();
  assert.strictEqual(routes.pop().url, '/pages/undercover/vote/vote');

  const vote = instantiate('pages/undercover/vote/vote');
  vote.onLoad();
  assert.strictEqual(vote.data.players.length, 3);
  vote.pick({ currentTarget: { dataset: { seat: 1 } } });
  assert.strictEqual(vote.data.selected, 1);
  routes.length = 0;
  vote.submit();
  assert.strictEqual(routes.pop().url, '/pages/undercover/result/result');

  const ucResult = instantiate('pages/undercover/result/result');
  ucResult.onLoad();
  assert.ok(ucResult.data.winnerLabel === '平民胜利' || ucResult.data.winnerLabel === '卧底胜利');
  assert.strictEqual(ucResult.data.reveal.length, 4);
  assert.strictEqual(ucResult.data.summary.length, 4);
  routes.length = 0;
  ucResult.home();
  assert.strictEqual(routes.pop().url, '/pages/hub/hub');
  ok('page undercover full flow', () => {});

  // non-admin cannot reach admin
  ok('ui handlers loaded on every page', () => {
    const pages = require('../app.json').pages;
    for (const pg of pages) {
      const inst = instantiate(pg);
      assert.ok(inst);
    }
  });

  console.log('\n' + passed + ' page smoke checks passed.');
  if (process.exitCode) process.exit(process.exitCode);
})();
