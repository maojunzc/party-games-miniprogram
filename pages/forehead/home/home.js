const app = getApp();
const account = require('../../../utils/account.js');
const { DEMO_ROOM_CODE } = require('../../../utils/forehead-setup.js');

Page({
  data: {
    user: null,
    showJoin: false,
    codeInput: '',
    joinError: '',
    showRules: false,
    demoCode: DEMO_ROOM_CODE
  },

  onLoad() {
    this.refreshUser();
  },

  onShow() {
    this.refreshUser();
  },

  refreshUser() {
    const user = account.getSession();
    if (!user) {
      wx.reLaunch({ url: '/pages/login/login' });
      return;
    }
    app.refreshSession();
    this.setData({ user: user });
  },

  goBack() {
    wx.navigateBack({
      fail() {
        wx.reLaunch({ url: '/pages/hub/hub' });
      }
    });
  },

  onCreate() {
    wx.navigateTo({ url: '/pages/forehead/room/room?mode=create' });
  },

  openJoin() {
    this.setData({ showJoin: true, joinError: '', codeInput: '' });
  },

  closeJoin() {
    this.setData({ showJoin: false, joinError: '' });
  },

  onCodeInput(e) {
    const code = String(e.detail.value || '').replace(/\D/g, '').slice(0, 6);
    this.setData({ codeInput: code, joinError: '' });
  },

  fillDemoCode() {
    this.setData({ codeInput: DEMO_ROOM_CODE, joinError: '' });
  },

  confirmJoin() {
    if (this.data.codeInput.length !== 6) {
      this.setData({ joinError: '请输入 6 位房间号' });
      return;
    }
    wx.navigateTo({ url: '/pages/forehead/room/room?mode=join&code=' + this.data.codeInput });
  },

  openRules() {
    this.setData({ showRules: true });
  },

  closeRules() {
    this.setData({ showRules: false });
  }
});
