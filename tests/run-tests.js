// 本地逻辑测试：node tests/run-tests.js
// 不依赖微信开发者工具，覆盖账号权限、脑门贴贴引擎与谁是卧底引擎。

const assert = require('assert');

// ---------- wx storage mock ----------
const store = {};
global.wx = {
  getStorageSync(key) {
    return Object.prototype.hasOwnProperty.call(store, key) ? JSON.parse(JSON.stringify(store[key])) : '';
  },
  setStorageSync(key, value) {
    store[key] = JSON.parse(JSON.stringify(value));
  },
  removeStorageSync(key) {
    delete store[key];
  }
};

const account = require('../utils/account.js');
const { CARDS } = require('../utils/catalog.js');
const forehead = require('../utils/forehead-engine.js');
const undercover = require('../utils/undercover-engine.js');

let passed = 0;
function test(name, fn) {
  try {
    store.party_users_v1 = undefined;
    store.party_session_v1 = undefined;
    fn();
    passed += 1;
    console.log('PASS', name);
  } catch (err) {
    console.error('FAIL', name);
    console.error(err && err.stack ? err.stack : err);
    process.exitCode = 1;
  }
}

// ---------- account tests ----------
test('account: seeds users and logs in admin as super_admin', () => {
  const res = account.login({ nickname: '随便', phone: account.ADMIN_PHONE, avatarId: 2 });
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.user.role, 'super_admin');
  assert.strictEqual(res.user.phoneMasked, '138****0001');
  assert.strictEqual(account.getSession().userId, 'u_admin');
});

test('account: new phone creates a regular user with masked phone', () => {
  const res = account.login({ nickname: '新朋友', phone: '13912345678', avatarId: 5 });
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.user.role, 'user');
  assert.strictEqual(res.user.roleLabel, '普通用户');
  assert.strictEqual(res.user.phoneMasked, '139****5678');
  assert.strictEqual(res.user.nickname, '新朋友');
  assert.strictEqual(res.user.avatarId, 5);
});

test('account: validates nickname, phone and agreement data', () => {
  assert.strictEqual(account.login({ nickname: '', phone: '13800005621' }).ok, false);
  assert.strictEqual(account.login({ nickname: '阿满', phone: '12345' }).ok, false);
  assert.strictEqual(account.login({ nickname: '阿满', phone: '13800005621' }).ok, true);
});

test('account: profile update persists nickname and avatar', () => {
  const login = account.login({ nickname: '阿满', phone: '13900001111', avatarId: 1 });
  assert.strictEqual(login.ok, true);
  const updated = account.updateProfile(login.user.userId, { nickname: '改名了', avatarId: 4, avatarUrl: 'wxfile://avatar.png' });
  assert.strictEqual(updated.ok, true);
  assert.strictEqual(updated.user.nickname, '改名了');
  assert.strictEqual(updated.user.avatarId, 4);
  assert.strictEqual(account.getSession().nickname, '改名了');
  assert.strictEqual(account.updateProfile(login.user.userId, { nickname: '' }).ok, false);
});

test('account: permissions differ by role', () => {
  const userRows = account.permissionsFor('user');
  const adminRows = account.permissionsFor('admin');
  const superRows = account.permissionsFor('super_admin');
  assert.ok(userRows.some(r => !r.allowed));
  assert.ok(adminRows.some(r => r.label.indexOf('后台查询用户') >= 0 && r.allowed));
  assert.ok(!adminRows.some(r => r.label.indexOf('授予 / 撤销管理员') >= 0));
  assert.ok(superRows.some(r => r.label.indexOf('授予 / 撤销管理员') >= 0 && r.allowed));
});

test('account: admin APIs enforce role boundaries', () => {
  const userLogin = account.login({ nickname: '阿满', phone: account.DEMO_PHONE });
  assert.strictEqual(account.adminListUsers(userLogin.user.userId).ok, false);

  const superLogin = account.login({ nickname: '管理员', phone: account.ADMIN_PHONE });
  const superId = superLogin.user.userId;

  const list = account.adminListUsers(superId);
  assert.strictEqual(list.ok, true);
  assert.ok(list.users.length >= 4);

  const targetId = userLogin.user.userId;
  const promote = account.adminAssignRole(superId, targetId, 'admin');
  assert.strictEqual(promote.ok, true);
  assert.strictEqual(promote.roleLabel, '管理员');

  // 管理员不能继续分配角色
  const adminLogin = account.login({ nickname: '阿满', phone: account.DEMO_PHONE });
  assert.strictEqual(adminLogin.user.role, 'admin');
  assert.strictEqual(account.adminAssignRole(adminLogin.user.userId, 'u_man2', 'admin').ok, false);

  // 超级管理员不能修改自己或其他超级管理员
  assert.strictEqual(account.adminAssignRole(superId, superId, 'user').ok, false);
  assert.strictEqual(account.adminAssignRole(superId, 'u_admin', 'user').ok, false);

  // 管理员只能封禁普通用户
  assert.strictEqual(account.adminSetStatus(adminLogin.user.userId, 'u_che', 'disabled').ok, true);
  assert.strictEqual(account.adminSetStatus(adminLogin.user.userId, 'u_admin', 'disabled').ok, false);
  assert.strictEqual(account.login({ nickname: '阿澈', phone: '13800005623' }).ok, false);

  // 超管可以恢复
  assert.strictEqual(account.adminSetStatus(superId, 'u_che', 'active').ok, true);
  assert.strictEqual(account.adminAssignRole(superId, targetId, 'user').ok, true);
});

test('account: logout clears session', () => {
  account.login({ nickname: '阿满', phone: account.DEMO_PHONE });
  assert.ok(account.getSession());
  account.logout();
  assert.strictEqual(account.getSession(), null);
});

// ---------- forehead engine tests ----------
function buildMatch(players, totalRounds) {
  return forehead.createMatch({
    roomId: '482913',
    totalRounds: totalRounds || 5,
    players: players || [
      { id: 'me', name: '阿满（你）', short: '阿满', avatarId: 0, isMe: true },
      { id: 'b1', name: '小满', short: '小满', avatarId: 1 },
      { id: 'b2', name: '阿澈', short: '阿澈', avatarId: 2 },
      { id: 'b3', name: '可可', short: '可可', avatarId: 5 }
    ]
  });
}

test('forehead: creates 4-player match with unique cards and me first', () => {
  const m = buildMatch();
  assert.strictEqual(m.players.length, 4);
  assert.strictEqual(m.phase, 'idle');
  assert.strictEqual(m.activeSeat, 0);
  assert.strictEqual(m.totalRounds, 5);
  const ids = m.players.map(p => p.cardId);
  assert.strictEqual(new Set(ids).size, 4);
  assert.ok(CARDS.some(c => c.id === m.secretCardId));
  assert.strictEqual(forehead.remainingCount(m), 24);
});

test('forehead: asking a template question marks conflicting cards and applySuggest removes them', () => {
  const m = buildMatch();
  assert.strictEqual(forehead.askQuestion(m, 'animal'), true);
  assert.strictEqual(m.phase, 'answering');
  assert.strictEqual(forehead.resolveAnswer(m), true);
  const secret = CARDS.find(c => c.id === m.secretCardId);
  const expected = CARDS.filter(c => !!c.attr.animal !== Boolean(secret.attr.animal)).map(c => c.id);
  assert.deepStrictEqual(m.suggested.slice().sort(), expected.slice().sort());
  const before = forehead.remainingCount(m);
  const removed = forehead.applySuggest(m);
  assert.strictEqual(removed, expected.length);
  assert.strictEqual(forehead.remainingCount(m), before - expected.length);
  assert.strictEqual(m.phase, 'answered');
});

test('forehead: manual elimination and restore work; cannot act when not your turn', () => {
  const m = buildMatch();
  const someId = m.secretCardId === 'panda' ? 'strawberry' : 'panda';
  assert.strictEqual(forehead.toggleEliminated(m, someId), true);
  assert.ok(m.eliminated.indexOf(someId) >= 0);
  assert.strictEqual(forehead.toggleEliminated(m, someId), true);
  assert.strictEqual(m.eliminated.indexOf(someId), -1);
  assert.strictEqual(forehead.askQuestion(m, 'animal'), true);
  assert.strictEqual(forehead.askQuestion(m, 'edible'), false);
  assert.strictEqual(forehead.confirmGuess(m, m.secretCardId).ok, false);
});

test('forehead: correct guess scores 100 + (24 - remaining) * 5 and ends round', () => {
  const m = buildMatch();
  assert.strictEqual(forehead.askQuestion(m, 'animal'), true);
  forehead.resolveAnswer(m);
  forehead.applySuggest(m);
  const remaining = forehead.remainingCount(m);
  const res = forehead.confirmGuess(m, m.secretCardId);
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.correct, true);
  assert.strictEqual(m.phase, 'result');
  assert.strictEqual(res.gained, 100 + (24 - remaining) * 5);
  const me = m.players[0];
  assert.strictEqual(me.score, res.gained);
  assert.strictEqual(me.crowns, 1);
  assert.strictEqual(me.status, 'win');
  assert.strictEqual(m.roundData.winnerSeat, 0);
  assert.strictEqual(m.roundData.remaining, remaining);
});

test('forehead: full-elimination guess yields 215', () => {
  const m = buildMatch();
  CARDS.forEach(c => { if (c.id !== m.secretCardId) m.eliminated.push(c.id); });
  assert.strictEqual(forehead.remainingCount(m), 1);
  const res = forehead.confirmGuess(m, m.secretCardId);
  assert.strictEqual(res.gained, 215);
  assert.strictEqual(res.bonus, 115);
});

test('forehead: wrong guess marks me out and bot wins after dialog', () => {
  const m = buildMatch();
  const wrongId = CARDS.find(c => c.id !== m.secretCardId).id;
  const res = forehead.confirmGuess(m, wrongId);
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.correct, false);
  assert.strictEqual(m.phase, 'wrong');
  assert.strictEqual(m.players[0].status, 'out');
  assert.strictEqual(forehead.finishAfterWrong(m).phase, 'result');
  assert.notStrictEqual(m.roundData.winnerSeat, 0);
  assert.strictEqual(m.roundData.winnerSeat !== null, true);
  assert.ok(m.roundData.gained >= 100);
  assert.strictEqual(m.players[m.roundData.winnerSeat].status, 'win');
  assert.strictEqual(m.players[0].score, 0);
});

test('forehead: endTurn hands turn to first bot; AI step + resolve passes back to user', () => {
  const m = buildMatch();
  forehead.askQuestion(m, 'animal');
  forehead.resolveAnswer(m);
  forehead.applySuggest(m);
  assert.strictEqual(forehead.endTurn(m), true);
  assert.strictEqual(m.phase, 'ai');
  assert.strictEqual(m.activeSeat, 1);
  assert.strictEqual(m.aiStage, 'thinking');
  assert.strictEqual(forehead.aiStep(m), true);
  assert.strictEqual(m.aiStage, 'acting');
  assert.strictEqual(m.players[1].reduced, 19);
  const res = forehead.aiResolve(m);
  assert.strictEqual(res.ended, false);
  assert.strictEqual(m.activeSeat, 2);
  assert.strictEqual(m.phase, 'ai');
  // run remaining bots until back to user
  let guard = 0;
  while (m.phase === 'ai' && guard < 20) {
    forehead.aiStep(m);
    const r = forehead.aiResolve(m);
    if (r.ended) break;
    guard += 1;
  }
  assert.ok(guard < 20);
  assert.strictEqual(m.phase, 'idle');
  assert.strictEqual(m.activeSeat, 0);
});

test('forehead: AI eventually wins if user keeps passing', () => {
  const m = buildMatch();
  let guard = 0;
  let ended = false;
  while (!ended && guard < 30) {
    if (m.phase === 'idle') {
      forehead.askQuestion(m, 'animal');
      forehead.resolveAnswer(m);
      forehead.applySuggest(m);
      forehead.endTurn(m);
    } else if (m.phase === 'ai') {
      forehead.aiStep(m);
      const r = forehead.aiResolve(m);
      if (r.ended) ended = true;
    }
    guard += 1;
  }
  assert.strictEqual(ended, true);
  assert.strictEqual(m.phase, 'result');
  assert.notStrictEqual(m.roundData.winnerSeat, 0);
});

test('forehead: round rotation, final phase, and playAgain', () => {
  const m = buildMatch();
  // round 1 user wins
  forehead.confirmGuess(m, m.secretCardId);
  assert.strictEqual(m.phase, 'result');

  // round 2 starts with seat 1 (AI)
  assert.strictEqual(forehead.nextRound(m), true);
  assert.strictEqual(m.round, 2);
  assert.strictEqual(m.activeSeat, 1);
  assert.strictEqual(m.phase, 'ai');

  // finish round 2: user keeps passing turns until AI guesses correctly
  let guard = 0;
  while (m.phase !== 'result' && guard < 60) {
    if (m.phase === 'ai') {
      forehead.aiStep(m);
      forehead.aiResolve(m);
    } else if (m.phase === 'idle') {
      forehead.askQuestion(m, 'animal');
      forehead.resolveAnswer(m);
      forehead.applySuggest(m);
      forehead.endTurn(m);
    }
    guard += 1;
  }
  assert.strictEqual(m.phase, 'result');

  // simulate to round 5 then final
  while (m.round < 5) {
    forehead.nextRound(m);
    if (m.phase === 'ai') {
      let done = false;
      let g = 0;
      while (!done && g < 30) {
        if (m.phase === 'ai') {
          forehead.aiStep(m);
          const r = forehead.aiResolve(m);
          if (r.ended) done = true;
        } else if (m.phase === 'idle') {
          forehead.confirmGuess(m, m.secretCardId);
          done = true;
        }
        g += 1;
      }
    } else {
      forehead.confirmGuess(m, m.secretCardId);
    }
  }
  assert.strictEqual(m.round, 5);
  assert.strictEqual(m.phase, 'result');
  assert.strictEqual(forehead.nextRound(m), false);
  assert.strictEqual(m.phase, 'final');
  forehead.playAgain(m);
  assert.strictEqual(m.round, 1);
  assert.strictEqual(m.phase, 'idle');
  assert.ok(m.players.every(p => p.score === 0 && p.crowns === 0));
  assert.strictEqual(forehead.nextRound(m), true);
});

// ---------- undercover engine tests ----------
const ucPlayers = [
  { id: 'me', name: '阿满（你）', short: '阿满', avatarId: 0, isMe: true },
  { id: 'b1', name: '小满', short: '小满', avatarId: 1 },
  { id: 'b2', name: '阿澈', short: '阿澈', avatarId: 2 },
  { id: 'b3', name: '可可', short: '可可', avatarId: 5 }
];

test('undercover: assigns exactly one undercover and correct words', () => {
  for (let i = 0; i < 30; i += 1) {
    const m = undercover.createMatch(ucPlayers);
    assert.strictEqual(m.players.length, 4);
    assert.strictEqual(m.players.filter(p => p.role === 'undercover').length, 1);
    assert.strictEqual(m.players[m.undercoverSeat].role, 'undercover');
    m.players.forEach(p => {
      assert.strictEqual(p.word, p.role === 'undercover' ? m.pair.undercover : m.pair.civilian);
    });
    assert.strictEqual(m.undercoverSeat >= 0 && m.undercoverSeat < 4, true);
  }
});

test('undercover: description rejects direct word and fills bot clues', () => {
  const m = undercover.createMatch(ucPlayers);
  const bad = undercover.submitDescription(m, '我的词是' + m.players[0].word);
  assert.strictEqual(bad.ok, false);
  const res = undercover.submitDescription(m, '和早餐有关，很常见');
  assert.strictEqual(res.ok, true);
  assert.strictEqual(m.players[0].desc, '和早餐有关，很常见');
  assert.ok(m.players.slice(1).every(p => p.desc.length > 0));
});

test('undercover: vote tallies sum to 4 and result follows ejected role', () => {
  for (let i = 0; i < 30; i += 1) {
    const m = undercover.createMatch(ucPlayers);
    undercover.submitDescription(m, '这是描述');
    const target = i % 3 === 0 ? (m.undercoverSeat === 0 ? 1 : m.undercoverSeat) : 1;
    const res = undercover.submitVote(m, target);
    assert.strictEqual(res.ok, true);
    const total = m.votes.reduce((sum, v) => sum + v.count, 0);
    assert.strictEqual(total, 4);
    assert.ok(m.ejectedSeat !== null && m.ejectedSeat >= 0 && m.ejectedSeat < 4);
    const ejected = m.players[m.ejectedSeat];
    assert.strictEqual(m.winner, ejected.role === 'undercover' ? 'civilian' : 'undercover');
    const summary = undercover.voteSummary(m);
    assert.strictEqual(summary.length, 4);
    assert.strictEqual(summary.reduce((sum, s) => sum + s.count, 0), 4);
  }
});

console.log('\n' + passed + ' tests passed.');
if (process.exitCode) process.exit(process.exitCode);
