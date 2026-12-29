const app = getApp();
const account = require('../../utils/account.js');
const { AVATARS, normalizePhone } = require('../../utils/catalog.js');

Page({
  data: {
    avatars: AVATARS,
    avatarId: 0,
    nickname: '阿满',
    phone: '13800005621',
    agreed: true,
    error: '',
    showRules: false,
    showAgreement: false,
    adminPhone: account.ADMIN_PHONE
  },

  onLoad() {
    const user = account.getSession();
    if (user) {
      app.refreshSession();
      wx.reLaunch({ url: '/pages/hub/hub' });
    }
  },

  onPickAvatar(e) {
    this.setData({ avatarId: Number(e.currentTarget.dataset.id), error: '' });
  },

  onNickInput(e) {
    this.setData({ nickname: e.detail.value, error: '' });
  },

  onPhoneInput(e) {
    this.setData({ phone: normalizePhone(e.detail.value), error: '' });
  },

  onFillPhone() {
    this.setData({ phone: account.DEMO_PHONE, error: '' });
  },

  toggleAgree() {
    this.setData({ agreed: !this.data.agreed, error: '' });
  },

  openRules() {
    this.setData({ showRules: true });
  },

  closeRules() {
    this.setData({ showRules: false });
  },

  openAgreement() {
    this.setData({ showAgreement: true });
  },

  closeAgreement() {
    this.setData({ showAgreement: false });
  },

  onLogin() {
    if (!this.data.agreed) {
      this.setData({ error: '请先勾选同意用户协议与隐私政策' });
      return;
    }
    const result = account.login({
      nickname: this.data.nickname,
      phone: this.data.phone,
      avatarId: this.data.avatarId
    });
    if (!result.ok) {
      this.setData({ error: result.error });
      return;
    }
    app.refreshSession();
    wx.reLaunch({ url: '/pages/hub/hub' });
  }
});
