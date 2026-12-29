const app = getApp();
const account = require('../../../utils/account.js');
const engine = require('../../../utils/undercover-engine.js');

const MATCH_KEY = 'undercover_match_v1';

Page({
  data: {
    winnerLabel: '',
    civilianWon: false,
    undercoverName: '',
    ejectedName: '',
    ejectedRoleLabel: '',
    ejectedIsMe: false,
    pair: { civilian: '', undercover: '' },
    summary: [],
    reveal: []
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
    if (!match || !match.players || !match.winner) {
      wx.redirectTo({ url: '/pages/undercover/home/home' });
      return;
    }
    this._match = match;

    const ejected = match.players[match.ejectedSeat];
    const undercover = match.players[match.undercoverSeat];
    const summary = engine.voteSummary(match).map(function (s) {
      const p = match.players[s.seat];
      return {
        seat: s.seat,
        name: p.isMe ? '你' : p.short,
        count: s.count,
        votersText: s.votersText,
        ejected: s.seat === match.ejectedSeat
      };
    });
    const reveal = match.players.map(function (p) {
      return {
        seat: p.seat,
        name: p.isMe ? '你' : p.short,
        avatarId: p.avatarId,
        roleLabel: p.roleLabel,
        word: p.word,
        desc: p.desc,
        isUndercover: p.role === 'undercover',
        ejected: p.seat === match.ejectedSeat
      };
    });

    this.setData({
      winnerLabel: match.winnerLabel,
      civilianWon: match.winner === 'civilian',
      undercoverName: undercover.isMe ? '你' : undercover.short,
      ejectedName: ejected.isMe ? '你' : ejected.short,
      ejectedRoleLabel: ejected.roleLabel,
      ejectedIsMe: ejected.isMe,
      pair: { civilian: match.pair.civilian, undercover: match.pair.undercover },
      summary: summary,
      reveal: reveal
    });
  },

  again() {
    wx.redirectTo({ url: '/pages/undercover/reveal/reveal?new=1' });
  },

  home() {
    try { wx.removeStorageSync(MATCH_KEY); } catch (e) {}
    wx.reLaunch({ url: '/pages/hub/hub' });
  }
});
