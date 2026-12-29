const app = getApp();
const account = require('../../utils/account.js');
const { GAMES, getAvatarById } = require('../../utils/catalog.js');

function greetingForTime(date) {
  const minutes = date.getHours() * 60 + date.getMinutes();
  if (minutes < 5 * 60 + 30) return '夜深了';
  if (minutes < 9 * 60) return '早上好';
  if (minutes < 11 * 60 + 30) return '上午好';
  if (minutes < 13 * 60 + 30) return '中午好';
  if (minutes < 18 * 60) return '下午好';
  return '晚上好';
}

Page({
  data: {
    user: { userId: '', nickname: '', avatarId: 0, avatarUrl: '', role: 'user', roleLabel: '', phoneMasked: '' },
    games: GAMES,
    greeting: '你好',
    avatar: { skin: '#f3c69c', hair: '#2c1b15', shirt: '#ff6b5e', pants: '#3b2f63' },
    isAdmin: false,
    showRules: false,
    avatarError: false
  },

  onShow() {
    const user = account.getSession();
    if (!user) {
      wx.reLaunch({ url: '/pages/login/login' });
      return;
    }
    app.refreshSession();
    const av = getAvatarById(user.avatarId);
    this.setData({
      user: user,
      avatar: av,
      greeting: greetingForTime(new Date()),
      isAdmin: user.role === 'admin' || user.role === 'super_admin',
      avatarError: false
    });
  },

  onAvatarError() {
    this.setData({ avatarError: true });
  },

  goGame(e) {
    const key = e.currentTarget.dataset.key;
    let route = '';
    for (let i = 0; i < GAMES.length; i += 1) {
      if (GAMES[i].key === key) route = GAMES[i].route;
    }
    if (route) wx.navigateTo({ url: route });
  },

  goAccount() {
    wx.navigateTo({ url: '/pages/account/account' });
  },

  openMore() {
    wx.showModal({
      title: '更多玩法筹备中',
      content: '后续新玩法会复用统一账号、玩法大厅、房间与战绩体系，按模块接入。',
      showCancel: false,
      confirmText: '知道了'
    });
  },

  openRules() {
    this.setData({ showRules: true });
  },

  closeRules() {
    this.setData({ showRules: false });
  }
});
