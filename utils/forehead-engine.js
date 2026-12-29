// 「脑门贴贴」本地对局引擎
// 下列函数不依赖 wx，可在 Node 中直接测试；页面层负责计时器、弹层与持久化。

const { CARDS, getCardById, getQuestionByKey, shuffle } = require('./catalog.js');

const CARD_TOTAL = CARDS.length;

function makePlayers(players) {
  return (players || []).map(function (p, idx) {
    return {
      seat: idx,
      id: p.id || ('p_' + idx),
      name: p.name || ('玩家' + (idx + 1)),
      short: p.short || p.name || ('玩家' + (idx + 1)),
      avatarId: p.avatarId || 0,
      isMe: !!p.isMe,
      score: 0,
      crowns: 0,
      cardId: null,
      status: '',
      reduced: CARD_TOTAL
    };
  });
}

function startRound(state) {
  const deck = shuffle(CARDS).slice(0, state.players.length);
  state.players.forEach(function (p, idx) {
    p.cardId = deck[idx].id;
    p.status = '';
    p.reduced = CARD_TOTAL;
  });
  const me = state.players[0];
  state.secretCardId = me ? me.cardId : null;
  state.eliminated = [];
  state.suggested = [];
  state.question = null;
  state.answer = null;
  state.aiStage = '';
  state.roundData = null;

  const firstSeat = (state.round - 1) % state.players.length;
  state.activeSeat = firstSeat;
  if (firstSeat === 0) {
    state.phase = 'idle';
  } else {
    state.phase = 'ai';
    state.aiStage = 'thinking';
  }
  return state;
}

function createMatch(options) {
  const opts = options || {};
  const state = {
    roomId: opts.roomId || '482913',
    totalRounds: opts.totalRounds || 5,
    round: 1,
    phase: 'idle',
    activeSeat: 0,
    players: makePlayers(opts.players),
    secretCardId: null,
    eliminated: [],
    suggested: [],
    question: null,
    answer: null,
    aiStage: '',
    roundData: null
  };
  return startRound(state);
}

function meOf(state) {
  return state.players[0];
}

function myCard(state) {
  return getCardById(state.secretCardId);
}

function remainingCount(state) {
  return CARD_TOTAL - state.eliminated.length;
}

function remainingCards(state) {
  return CARDS.filter(function (c) {
    return state.eliminated.indexOf(c.id) === -1;
  });
}

function nextAliveAfter(state, seat) {
  const n = state.players.length;
  for (let step = 1; step <= n; step += 1) {
    const idx = (seat + step) % n;
    if (state.players[idx].status !== 'out') return idx;
  }
  return seat;
}

function canUserAct(state) {
  return state.activeSeat === 0 && (state.phase === 'idle' || state.phase === 'answered' || state.phase === 'verbal');
}

function askQuestion(state, key) {
  if (state.activeSeat !== 0 || state.phase !== 'idle') return false;
  const q = getQuestionByKey(key);
  if (!q) return false;
  state.question = { key: q.id, icon: q.icon, text: q.text, hint: q.hint, attr: q.attr };
  state.answer = null;
  state.suggested = [];
  state.phase = 'answering';
  return true;
}

function askVerbal(state) {
  if (state.activeSeat !== 0 || state.phase !== 'idle') return false;
  state.question = { key: 'verbal', icon: '💬', text: '口头自由提问', hint: '按回答手动翻牌', attr: null };
  state.answer = null;
  state.suggested = [];
  state.phase = 'verbal';
  return true;
}

function resolveAnswer(state) {
  if (state.phase !== 'answering' || !state.question || !state.question.attr) return false;
  const card = myCard(state);
  if (!card) return false;
  const ans = !!card.attr[state.question.attr];
  state.answer = ans;
  state.suggested = CARDS.filter(function (c) {
    return state.eliminated.indexOf(c.id) === -1 && !!c.attr[state.question.attr] !== ans;
  }).map(function (c) { return c.id; });
  state.phase = 'answered';
  return true;
}

function applySuggest(state) {
  if (!canUserAct(state) || state.suggested.length === 0) return 0;
  let count = 0;
  state.suggested.forEach(function (id) {
    if (state.eliminated.indexOf(id) === -1) {
      state.eliminated.push(id);
      count += 1;
    }
  });
  state.suggested = [];
  return count;
}

function toggleEliminated(state, cardId) {
  if (!canUserAct(state)) return false;
  const pos = state.eliminated.indexOf(cardId);
  if (pos >= 0) state.eliminated.splice(pos, 1);
  else state.eliminated.push(cardId);
  state.suggested = state.suggested.filter(function (id) { return id !== cardId; });
  return true;
}

function markRoundWin(state, winnerSeat, remaining, guessedId) {
  const win = state.players[winnerSeat];
  const safeRemaining = Math.max(1, Math.min(CARD_TOTAL, remaining));
  const gained = 100 + (CARD_TOTAL - safeRemaining) * 5;
  win.score += gained;
  win.crowns += 1;
  win.status = 'win';
  win.reduced = safeRemaining;

  state.players.forEach(function (p) {
    if (p.seat !== winnerSeat && p.status !== 'out') p.status = 'miss';
  });

  state.roundData = {
    winnerSeat: winnerSeat,
    cardId: win.cardId,
    guessedId: guessedId || null,
    gained: gained,
    base: 100,
    bonus: gained - 100,
    remaining: safeRemaining,
    myGuess: winnerSeat === 0
  };
  state.phase = 'result';
  state.aiStage = '';
  return state;
}

function confirmGuess(state, cardId) {
  if (!canUserAct(state)) return { ok: false, error: '现在不能锁定答案' };
  if (state.eliminated.indexOf(cardId) >= 0) return { ok: false, error: '这张卡已经被你排除了' };
  const correct = cardId === state.secretCardId;

  if (correct) {
    const remaining = remainingCount(state);
    markRoundWin(state, 0, remaining, cardId);
    const rd = state.roundData;
    return { ok: true, correct: true, gained: rd.gained, bonus: rd.bonus, remaining: rd.remaining, cardId: state.secretCardId };
  }

  meOf(state).status = 'out';
  state.roundData = {
    winnerSeat: null,
    cardId: state.secretCardId,
    guessedId: cardId,
    gained: 0,
    base: 0,
    bonus: 0,
    remaining: remainingCount(state),
    myGuess: false
  };
  state.phase = 'wrong';
  return { ok: true, correct: false, guessedId: cardId, cardId: state.secretCardId };
}

function finishAfterWrong(state) {
  if (state.phase !== 'wrong') return state;
  const wrongData = state.roundData || { guessedId: null };
  let winnerSeat = nextAliveAfter(state, 0);
  if (winnerSeat === 0) winnerSeat = 1;
  // 选择排除进度最多的一位未出局脚本玩家，作为抢先猜中的人
  for (let i = 1; i < state.players.length; i += 1) {
    const p = state.players[i];
    if (p.status !== 'out' && p.reduced < state.players[winnerSeat].reduced) winnerSeat = i;
  }
  const win = state.players[winnerSeat];
  const remaining = Math.max(1, Math.min(win.reduced, 7));
  return markRoundWin(state, winnerSeat, remaining, wrongData.guessedId);
}

function endTurn(state) {
  if (state.activeSeat !== 0 || (state.phase !== 'answered' && state.phase !== 'verbal')) return false;
  state.question = null;
  state.answer = null;
  state.suggested = [];
  const next = nextAliveAfter(state, 0);
  if (next === 0) {
    state.activeSeat = 0;
    state.phase = 'idle';
    state.aiStage = '';
  } else {
    state.activeSeat = next;
    state.phase = 'ai';
    state.aiStage = 'thinking';
  }
  return true;
}

function aiStep(state) {
  if (state.phase !== 'ai' || state.aiStage !== 'thinking') return false;
  const bot = state.players[state.activeSeat];
  if (!bot || bot.isMe) return false;
  bot.reduced = Math.max(1, bot.reduced - 5);
  state.aiStage = 'acting';
  return true;
}

function aiResolve(state) {
  if (state.phase !== 'ai' || state.aiStage !== 'acting') return { ended: false };
  const bot = state.players[state.activeSeat];
  if (!bot) return { ended: false };

  if (bot.reduced <= 9) {
    markRoundWin(state, bot.seat, bot.reduced, null);
    return { ended: true, winnerSeat: bot.seat };
  }

  const next = nextAliveAfter(state, bot.seat);
  if (next === 0 || next === bot.seat) {
    state.activeSeat = 0;
    state.phase = 'idle';
    state.aiStage = '';
  } else {
    state.activeSeat = next;
    state.phase = 'ai';
    state.aiStage = 'thinking';
  }
  return { ended: false, nextSeat: state.activeSeat };
}

function nextRound(state) {
  if (state.round >= state.totalRounds) {
    state.phase = 'final';
    return false;
  }
  state.round += 1;
  startRound(state);
  return true;
}

function showFinal(state) {
  state.phase = 'final';
  return state;
}

function playAgain(state) {
  state.round = 1;
  state.players.forEach(function (p) {
    p.score = 0;
    p.crowns = 0;
    p.status = '';
    p.reduced = CARD_TOTAL;
  });
  startRound(state);
  return state;
}

function sortedPlayers(state) {
  return state.players.slice().sort(function (a, b) {
    return b.score - a.score || b.crowns - a.crowns || a.seat - b.seat;
  });
}

function statusLabel(p) {
  if (p.status === 'win') return '猜中';
  if (p.status === 'out') return '答错出局';
  return '未答出';
}

module.exports = {
  CARD_TOTAL,
  createMatch,
  startRound,
  meOf,
  myCard,
  remainingCount,
  remainingCards,
  nextAliveAfter,
  canUserAct,
  askQuestion,
  askVerbal,
  resolveAnswer,
  applySuggest,
  toggleEliminated,
  confirmGuess,
  finishAfterWrong,
  endTurn,
  aiStep,
  aiResolve,
  nextRound,
  showFinal,
  playAgain,
  sortedPlayers,
  statusLabel
};
