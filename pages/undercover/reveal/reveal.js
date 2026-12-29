const app = getApp();
const account = require('../../../utils/account.js');
const engine = require('../../../utils/undercover-engine.js');
const { buildPlayers } = require('../../../utils/forehead-setup.js');

const MATCH_KEY = 'undercover_match_v1';

Page({
  data: {
    revealed: false,
    roleText: '',
    myWord: '',
    roleTip: ''
  },

  onLoad() {
    const user = account.getSession();
    if (!user) {
      wx.reLaunch({ url: '/pages/login/login' });
      return;
    }
    app.refreshSession();
    const match = engine.createMatch(buildPlayers(user));
    try {
      wx.setStorageSync(MATCH_KEY, match);
    } catch (e) {
      // ignore
    }
    this._match = match;
    const me = match.players[0];
    this.setData({
      revealed: false,
      roleText: me.roleLabel,
      myWord: me.word,
      roleTip: me.role === 'undercover'
        ? '你是卧底，隐藏身份并尽量猜出平民词'
        : '你是平民，用描述帮大家找出卧底'
    });
  },

  goBack() {
    wx.navigateBack({
      fail() {
        wx.reLaunch({ url: '/pages/undercover/home/home' });
      }
    });
  },

  toggleReveal() {
    if (this.data.revealed) return;
    try {
      wx.vibrateShort({ type: 'medium' });
    } catch (e) {
      // ignore unsupported devices
    }
    this.setData({ revealed: true });
  },

  goDescribe() {
    wx.redirectTo({ url: '/pages/undercover/describe/describe' });
  }
});
