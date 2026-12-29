const app = getApp();
const account = require('../../../utils/account.js');
const engine = require('../../../utils/forehead-engine.js');
const { getCardById } = require('../../../utils/catalog.js');

const MATCH_KEY = 'forehead_match_v1';

function crownText(count) {
  let text = '';
  const n = Math.min(count || 0, 5);
  for (let i = 0; i < n; i += 1) text += '👑';
  return text || '—';
}

Page({
  data: {
    isFinal: false,
    round: 1,
    totalRounds: 5,
    isMeWinner: false,
    winnerName: '',
    winnerAvatarId: 0,
    roundWinnerCard: { emoji: '', name: '' },
    roundHeadline: '',
    roundSub: '',
    roundGain: 0,
    roundBase: 100,
    roundBonus: 0,
    roundRemaining: 0,
    reveal: [],
    leaderboard: [],
    champion: null,
    primaryText: '下一回合'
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
    if (!match || !match.players) {
      wx.redirectTo({ url: '/pages/forehead/home/home' });
      return;
    }
    if (match.phase !== 'result' && match.phase !== 'final') {
      wx.redirectTo({ url: '/pages/forehead/game/game' });
      return;
    }
    this._match = match;
    this.renderView();
  },

  saveMatch() {
    try {
      wx.setStorageSync(MATCH_KEY, this._match);
    } catch (e) {
      // ignore
    }
  },

  renderView() {
    const m = this._match;
    if (!m) return;

    const leaderboard = engine.sortedPlayers(m).map(function (p, idx) {
      return {
        rank: idx + 1,
        seat: p.seat,
        name: p.isMe ? '你（' + p.short + '）' : p.short,
        avatarId: p.avatarId,
        score: p.score,
        crowns: crownText(p.crowns),
        isMe: p.isMe,
        isChampion: idx === 0
      };
    });

    const isFinal = m.phase === 'final';
    const champion = isFinal ? leaderboard[0] : null;

    if (isFinal) {
      this.setData({
        isFinal: true,
        round: m.round,
        totalRounds: m.totalRounds,
        leaderboard: leaderboard,
        champion: champion
      });
      return;
    }

    const rd = m.roundData || { winnerSeat: 0, cardId: m.secretCardId, gained: 0, base: 100, bonus: 0, remaining: 24 };
    const winner = m.players[rd.winnerSeat] || m.players[0];
    const winCard = getCardById(rd.cardId) || { emoji: '?', name: '?' };
    const isMeWinner = rd.winnerSeat === 0;
    const winnerShort = isMeWinner ? '你' : winner.short;

    const reveal = m.players.map(function (p) {
      const c = getCardById(p.cardId) || { emoji: '?', name: '?' };
      let statusLabel = '未答出';
      let statusClass = 'miss';
      if (p.status === 'win') {
        statusLabel = '猜中';
        statusClass = 'win';
      } else if (p.status === 'out') {
        statusLabel = '答错出局';
        statusClass = 'out';
      }
      return {
        seat: p.seat,
        name: p.isMe ? '你' : p.short,
        avatarId: p.avatarId,
        emoji: c.emoji,
        cardName: c.name,
        isWinner: p.status === 'win',
        statusLabel: statusLabel,
        statusClass: statusClass
      };
    });

    let headline = '';
    let sub = '';
    if (isMeWinner) {
      headline = '你抢答成功 +' + rd.gained;
      sub = '你的脑门卡是「' + winCard.name + '」';
    } else {
      headline = winnerShort + ' 抢先一步';
      sub = winner.name + ' 的脑门卡是「' + winCard.name + '」';
    }

    this.setData({
      isFinal: false,
      round: m.round,
      totalRounds: m.totalRounds,
      isMeWinner: isMeWinner,
      winnerName: winnerShort,
      winnerAvatarId: winner.avatarId,
      roundWinnerCard: winCard,
      roundHeadline: headline,
      roundSub: sub,
      roundGain: rd.gained,
      roundBase: rd.base,
      roundBonus: rd.bonus,
      roundRemaining: rd.remaining,
      reveal: reveal,
      leaderboard: leaderboard,
      primaryText: m.round >= m.totalRounds ? '查看最终排名' : '第 ' + (m.round + 1) + ' 回合'
    });
  },

  onPrimary() {
    const m = this._match;
    if (!m) return;
    if (this.data.isFinal) return;

    if (m.round >= m.totalRounds) {
      engine.showFinal(m);
      this.saveMatch();
      this.renderView();
      return;
    }
    engine.nextRound(m);
    this.saveMatch();
    wx.redirectTo({ url: '/pages/forehead/game/game' });
  },

  onPlayAgain() {
    const m = this._match;
    if (!m) return;
    engine.playAgain(m);
    this.saveMatch();
    wx.redirectTo({ url: '/pages/forehead/game/game' });
  },

  goHub() {
    try { wx.removeStorageSync(MATCH_KEY); } catch (e) {}
    wx.reLaunch({ url: '/pages/hub/hub' });
  }
});
