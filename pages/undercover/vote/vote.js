const app = getApp();
const account = require('../../../utils/account.js');
const engine = require('../../../utils/undercover-engine.js');

const MATCH_KEY = 'undercover_match_v1';

Page({
  data: {
    players: [],
    selected: 0,
    myDesc: '',
    myRoleLabel: ''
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
      wx.redirectTo({ url: '/pages/undercover/reveal/reveal?new=1' });
      return;
    }
    const me = match.players[0];
    if (!me.desc) {
      wx.redirectTo({ url: '/pages/undercover/describe/describe' });
      return;
    }
    this._match = match;
    const players = engine.getVotable(match).map(function (p) {
      return { seat: p.seat, name: p.short, avatarId: p.avatarId, desc: p.desc };
    });
    this.setData({
      players: players,
      selected: 0,
      myDesc: me.desc,
      myRoleLabel: me.roleLabel
    });
  },

  pick(e) {
    this.setData({ selected: Number(e.currentTarget.dataset.seat) });
  },

  submit() {
    const match = this._match;
    if (!match) return;
    if (!this.data.selected) {
      wx.showToast({ title: '先选一位你怀疑的玩家', icon: 'none' });
      return;
    }
    const result = engine.submitVote(match, this.data.selected);
    if (!result.ok) {
      wx.showToast({ title: result.error || '投票失败', icon: 'none' });
      return;
    }
    try {
      wx.setStorageSync(MATCH_KEY, result.match);
    } catch (e) {
      // ignore
    }
    wx.redirectTo({ url: '/pages/undercover/result/result' });
  }
});
