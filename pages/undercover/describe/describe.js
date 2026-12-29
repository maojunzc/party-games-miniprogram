const app = getApp();
const account = require('../../../utils/account.js');
const engine = require('../../../utils/undercover-engine.js');

const MATCH_KEY = 'undercover_match_v1';

Page({
  data: {
    myWord: '',
    roleLabel: '',
    desc: '',
    error: ''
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
    this._match = match;
    const me = match.players[0];
    this.setData({ myWord: me.word, roleLabel: me.roleLabel, desc: '', error: '' });
  },

  goHome() {
    wx.navigateBack({
      fail() {
        wx.reLaunch({ url: '/pages/hub/hub' });
      }
    });
  },

  onDesc(e) {
    this.setData({ desc: e.detail.value, error: '' });
  },

  submit() {
    const match = this._match;
    if (!match) return;
    const result = engine.submitDescription(match, this.data.desc);
    if (!result.ok) {
      this.setData({ error: result.error });
      return;
    }
    try {
      wx.setStorageSync(MATCH_KEY, result.match);
    } catch (e) {
      // ignore
    }
    wx.redirectTo({ url: '/pages/undercover/vote/vote' });
  }
});
