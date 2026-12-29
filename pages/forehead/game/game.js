const app = getApp();
const account = require('../../../utils/account.js');
const engine = require('../../../utils/forehead-engine.js');
const { CARDS, QUESTIONS, getCardById } = require('../../../utils/catalog.js');

const MATCH_KEY = 'forehead_match_v1';

function buildPrompt(m) {
  const activeP = m.players[m.activeSeat];
  if (m.activeSeat === 0) {
    if (m.phase === 'idle') {
      return {
        tone: 'my',
        title: '轮到你了 · 先问一个「是 / 否」问题',
        sub: '每回合只能问 1 个；也可以直接锁定答案',
        badge: '', badgeClass: '', question: '', dots: false,
        hasSuggest: false, suggestCount: 0
      };
    }
    if (m.phase === 'answering') {
      return {
        tone: 'my',
        title: '其他人正在回答…',
        sub: m.question ? m.question.text : '',
        badge: '', badgeClass: '', question: '', dots: true,
        hasSuggest: false, suggestCount: 0
      };
    }
    if (m.phase === 'answered') {
      return {
        tone: 'answered',
        title: m.question ? m.question.text : '',
        sub: '亮黄边的卡和回答冲突，可以一键翻掉',
        badge: m.answer ? '是' : '否',
        badgeClass: m.answer ? 'yes' : 'no',
        question: '', dots: false,
        hasSuggest: m.suggested.length > 0,
        suggestCount: m.suggested.length
      };
    }
    if (m.phase === 'verbal') {
      return {
        tone: 'answered',
        title: '按大家的回答，自己翻掉不可能的卡',
        sub: '点任意卡片翻掉或恢复；锁答案前可以随便改',
        badge: '口头', badgeClass: 'yes', question: '', dots: false,
        hasSuggest: false, suggestCount: 0
      };
    }
  }
  if (m.phase === 'ai') {
    if (m.aiStage === 'acting') {
      return {
        tone: 'ai',
        title: activeP.short + ' 排除了 5 张 · 还剩 ' + activeP.reduced + ' 张',
        sub: '还没猜，轮次马上传回给你',
        badge: '', badgeClass: '', question: '', dots: false,
        hasSuggest: false, suggestCount: 0
      };
    }
    return {
      tone: 'ai',
      title: activeP.short + ' 正在想下一个问题…',
      sub: '稍等一下',
      badge: '', badgeClass: '', question: '', dots: true,
      hasSuggest: false, suggestCount: 0
    };
  }
  return {
    tone: 'ai', title: '等待中…', sub: '',
    badge: '', badgeClass: '', question: '', dots: true,
    hasSuggest: false, suggestCount: 0
  };
}

function buildBoardTip(m) {
  const remaining = engine.remainingCount(m);
  const activeP = m.players[m.activeSeat];
  if (m.phase === 'answered') return '亮黄边 = 与回答冲突的候选，点一下也能单独排除';
  if (m.phase === 'verbal') return '按口头回答手动点卡翻面，再点一次恢复';
  if (m.phase === 'answering') return '先听大家回答，稍后会自动标出可排除的卡';
  if (m.activeSeat !== 0) return '等 ' + activeP.short + ' 行动时，你可以先观察自己的候选';
  return '点卡片翻掉不可能项，' + remaining + ' 张候选里只有一张属于你';
}

Page({
  data: {
    questions: QUESTIONS,
    round: 1,
    totalRounds: 5,
    scoreStrip: [],
    opponents: [],
    cards: [],
    remaining: 24,
    boardTip: '',
    prompt: { tone: 'my', title: '', sub: '', badge: '', badgeClass: '', question: '', dots: false, hasSuggest: false, suggestCount: 0 },
    actionMode: 'idle',
    waitingName: '',
    sheet: '',
    guessCards: [],
    selectedGuess: '',
    guessError: '',
    dialog: '',
    dialogCard: { emoji: '', name: '' },
    dialogGain: 0,
    dialogBonus: 0,
    dialogRemaining: 0,
    dialogGuessedName: ''
  },

  onLoad() {
    const user = account.getSession();
    if (!user) {
      wx.reLaunch({ url: '/pages/login/login' });
      return;
    }
    app.refreshSession();
    let match = null;
    try {
      match = wx.getStorageSync(MATCH_KEY);
    } catch (e) {
      match = null;
    }
    if (!match || !match.players || !match.players.length) {
      wx.showToast({ title: '没有进行中的对局', icon: 'none' });
      setTimeout(function () {
        wx.redirectTo({ url: '/pages/forehead/home/home' });
      }, 600);
      return;
    }
    this._match = match;
    this._alive = true;
    if (match.phase === 'result' || match.phase === 'final') {
      wx.redirectTo({ url: '/pages/forehead/result/result' });
      return;
    }
    this.renderView();
    this.maybeRunAI();
  },

  onUnload() {
    this._alive = false;
    this.clearTimer();
  },

  clearTimer() {
    if (this._timer) {
      clearTimeout(this._timer);
      this._timer = null;
    }
  },

  schedule(fn, ms) {
    this.clearTimer();
    this._timer = setTimeout(() => {
      this._timer = null;
      if (this._alive) fn();
    }, ms);
  },

  saveMatch() {
    try {
      wx.setStorageSync(MATCH_KEY, this._match);
    } catch (e) {
      // ignore storage failure
    }
  },

  renderView() {
    const m = this._match;
    if (!m) return;

    const scoreStrip = m.players.map(function (p) {
      return {
        seat: p.seat,
        name: p.isMe ? '你' : p.short,
        avatarId: p.avatarId,
        score: p.score,
        crowns: p.crowns,
        active: p.seat === m.activeSeat
      };
    });

    const opponents = m.players.slice(1).map(function (p) {
      const card = getCardById(p.cardId) || { emoji: '?', name: '?' };
      return {
        seat: p.seat,
        short: p.short,
        avatarId: p.avatarId,
        emoji: card.emoji,
        cardName: card.name,
        active: p.seat === m.activeSeat
      };
    });

    const cards = CARDS.map(function (c) {
      const out = m.eliminated.indexOf(c.id) >= 0;
      return {
        id: c.id,
        name: c.name,
        emoji: c.emoji,
        out: out,
        suggested: !out && m.suggested.indexOf(c.id) >= 0
      };
    });

    let actionMode = 'waiting';
    if (m.activeSeat === 0) {
      if (m.phase === 'idle') actionMode = 'idle';
      else if (m.phase === 'answering') actionMode = 'answering';
      else if (m.phase === 'answered' || m.phase === 'verbal') actionMode = 'decide';
    }
    const activeP = m.players[m.activeSeat];

    this.setData({
      round: m.round,
      totalRounds: m.totalRounds,
      scoreStrip: scoreStrip,
      opponents: opponents,
      cards: cards,
      remaining: engine.remainingCount(m),
      boardTip: buildBoardTip(m),
      prompt: buildPrompt(m),
      actionMode: actionMode,
      waitingName: activeP ? activeP.short : ''
    });
  },

  maybeRunAI() {
    if (!this._alive || !this._match || this._match.phase !== 'ai') return;
    const m = this._match;
    if (m.aiStage === 'thinking') {
      this.renderView();
      this.schedule(() => {
        engine.aiStep(m);
        this.saveMatch();
        this.renderView();
        this.schedule(() => this.resolveAI(), 850);
      }, 900);
    } else if (m.aiStage === 'acting') {
      this.schedule(() => this.resolveAI(), 850);
    }
  },

  resolveAI() {
    const m = this._match;
    if (!m || m.phase !== 'ai') return;
    const result = engine.aiResolve(m);
    this.saveMatch();
    this.renderView();
    if (result.ended) {
      this.goResult();
      return;
    }
    this.maybeRunAI();
  },

  goResult() {
    this.clearTimer();
    wx.redirectTo({ url: '/pages/forehead/result/result' });
  },

  goBack() {
    if (this.data.dialog) return;
    const self = this;
    wx.showModal({
      title: '退出本局？',
      content: '当前对局进度会清空，回到玩法大厅；账号仍保持登录。',
      confirmText: '退出',
      confirmColor: '#ff6b5e',
      success(res) {
        if (res.confirm) {
          self.clearTimer();
          try { wx.removeStorageSync(MATCH_KEY); } catch (e) {}
          wx.reLaunch({ url: '/pages/hub/hub' });
        }
      }
    });
  },

  openAsk() {
    if (!this._match || this._match.activeSeat !== 0 || this._match.phase !== 'idle') return;
    this.setData({ sheet: 'ask' });
  },

  openRules() {
    if (this.data.dialog) return;
    this.setData({ sheet: 'rules' });
  },

  closeSheet() {
    this.setData({ sheet: '', guessError: '' });
  },

  onPickQuestion(e) {
    const key = e.currentTarget.dataset.key;
    const m = this._match;
    if (!m) return;

    if (key === 'verbal') {
      if (!engine.askVerbal(m)) return;
      this.saveMatch();
      this.setData({ sheet: '' });
      this.renderView();
      return;
    }

    if (!engine.askQuestion(m, key)) return;
    this.saveMatch();
    this.setData({ sheet: '' });
    this.renderView();
    this.schedule(() => {
      engine.resolveAnswer(m);
      this.saveMatch();
      this.renderView();
    }, 1150);
  },

  onApplySuggest() {
    const m = this._match;
    if (!m) return;
    const count = engine.applySuggest(m);
    if (count > 0) {
      this.saveMatch();
      this.renderView();
      wx.showToast({ title: '已排除 ' + count + ' 张', icon: 'none' });
    }
  },

  onTapCard(e) {
    const m = this._match;
    if (!m || this.data.sheet || this.data.dialog) return;
    const id = e.currentTarget.dataset.id;
    if (!engine.toggleEliminated(m, id)) return;
    this.saveMatch();
    this.renderView();
  },

  onEndTurn() {
    const m = this._match;
    if (!m) return;
    if (!engine.endTurn(m)) return;
    this.saveMatch();
    this.renderView();
    this.maybeRunAI();
  },

  openGuess() {
    const m = this._match;
    if (!m || !engine.canUserAct(m)) return;
    const cards = engine.remainingCards(m).map(function (c) {
      return { id: c.id, name: c.name, emoji: c.emoji, selected: false };
    });
    this.setData({ sheet: 'guess', guessCards: cards, selectedGuess: '', guessError: '' });
  },

  onSelectGuess(e) {
    const id = e.currentTarget.dataset.id;
    const cards = this.data.guessCards.map(function (c) {
      c.selected = c.id === id;
      return c;
    });
    this.setData({ guessCards: cards, selectedGuess: id, guessError: '' });
  },

  onConfirmGuess() {
    const m = this._match;
    const id = this.data.selectedGuess;
    if (!m || !id) {
      this.setData({ guessError: '先选一张卡，再锁定答案' });
      return;
    }
    const result = engine.confirmGuess(m, id);
    if (!result.ok) {
      this.setData({ guessError: result.error });
      return;
    }
    this.saveMatch();
    const card = getCardById(result.cardId) || { emoji: '?', name: '?' };

    if (result.correct) {
      this.setData({
        sheet: '',
        dialog: 'correct',
        dialogCard: card,
        dialogGain: result.gained,
        dialogBonus: result.bonus,
        dialogRemaining: result.remaining
      });
    } else {
      const guessed = getCardById(id) || { emoji: '?', name: '?' };
      this.setData({
        sheet: '',
        dialog: 'wrong',
        dialogCard: card,
        dialogGuessedName: guessed.name
      });
    }
    this.renderView();
  },

  onDialogCorrect() {
    this.setData({ dialog: '' });
    this.goResult();
  },

  onDialogWrong() {
    const m = this._match;
    if (!m) return;
    engine.finishAfterWrong(m);
    this.saveMatch();
    this.setData({ dialog: '' });
    this.goResult();
  }
});
