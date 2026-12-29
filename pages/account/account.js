const app = getApp();
const account = require('../../utils/account.js');
const { AVATARS } = require('../../utils/catalog.js');

Page({
  data: {
    user: { userId: '', nickname: '', avatarId: 0, avatarUrl: '', role: 'user', roleLabel: '', phoneMasked: '' },
    avatars: AVATARS,
    editNickname: '',
    editAvatarId: 0,
    avatarUrl: '',
    permissions: [],
    isAdmin: false,
    error: '',
    avatarError: false
  },

  onShow() {
    const user = account.getSession();
    if (!user) {
      wx.reLaunch({ url: '/pages/login/login' });
      return;
    }
    this.loadUser(user);
  },

  loadUser(user) {
    this.setData({
      user: user,
      editNickname: user.nickname,
      editAvatarId: user.avatarId,
      avatarUrl: user.avatarUrl || '',
      permissions: account.permissionsFor(user.role),
      isAdmin: user.role === 'admin' || user.role === 'super_admin',
      error: '',
      avatarError: false
    });
  },

  onAvatarError() {
    this.setData({ avatarError: true });
  },

  goBack() {
    wx.navigateBack({
      fail() {
        wx.reLaunch({ url: '/pages/hub/hub' });
      }
    });
  },

  onPickAvatar(e) {
    this.setData({
      editAvatarId: Number(e.currentTarget.dataset.id),
      avatarUrl: '',
      error: ''
    });
  },

  onChooseWechatAvatar(e) {
    const url = e.detail && e.detail.avatarUrl;
    if (url) {
      this.setData({ avatarUrl: url, error: '' });
    }
  },

  onNickInput(e) {
    this.setData({ editNickname: e.detail.value, error: '' });
  },

  onSave() {
    const user = this.data.user;
    if (!user) return;
    const result = account.updateProfile(user.userId, {
      nickname: this.data.editNickname,
      avatarId: this.data.editAvatarId,
      avatarUrl: this.data.avatarUrl
    });
    if (!result.ok) {
      this.setData({ error: result.error });
      return;
    }
    app.refreshSession();
    this.loadUser(result.user);
    wx.showToast({ title: '资料已保存', icon: 'success' });
  },

  goAdmin() {
    if (!this.data.isAdmin) return;
    wx.navigateTo({ url: '/pages/admin/admin' });
  },

  onLogout() {
    wx.showModal({
      title: '退出登录？',
      content: '退出后需要重新授权手机号登录；本地资料会保留在设备上。',
      confirmText: '退出',
      confirmColor: '#ff6b5e',
      success: (res) => {
        if (res.confirm) {
          account.logout();
          app.globalData.user = null;
          wx.reLaunch({ url: '/pages/login/login' });
        }
      }
    });
  }
});
