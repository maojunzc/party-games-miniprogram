const app = getApp();
const account = require('../../utils/account.js');

const BOT_SEEDS = [
  { id: 'uc_bot_1', name: '小满', avatarId: 1 },
  { id: 'uc_bot_2', name: '阿澈', avatarId: 2 },
  { id: 'uc_bot_3', name: '可可', avatarId: 5 }
];

Page({
  data: {
    mode: 'create',
    roomId: '',
    players: [],
    isHost: true,
    showPlayers: false
  },

  onLoad(query) {
    const user = account.getSession();
    if (!user) {
      wx.reLaunch({ url: '/pages/login/login' });
      return;
    }
    app.refreshSession();

    const mode = query && query.mode === 'join' ? 'join' : 'create';
    let roomId = query && query.code ? String(query.code).slice(0, 6) : '';
    if (mode === 'create' || !roomId || roomId.length !== 6) {
      roomId = String(Math.floor(100000 + Math.random() * 900000));
    }

    const players = [{
      id: user.userId,
      name: user.nickname + '（你）',
      short: user.nickname,
      avatarId: user.avatarId,
      isMe: true,
      isHost: mode === 'create',
      status: mode === 'create' ? '你 · 房主' : '你 · 已准备'
    }].concat(BOT_SEEDS.map(function (b, idx) {
      const isHost = mode === 'join' && idx === 0;
      return {
        id: b.id,
        name: b.name,
        short: b.name,
        avatarId: b.avatarId,
        isMe: false,
        isHost: isHost,
        status: isHost ? '房主 · 已准备' : '已准备 ✓'
      };
    }));

    this.setData({
      mode: mode,
      roomId: roomId,
      players: players,
      isHost: mode === 'create'
    });
  },

  goBack() {
    wx.navigateBack({
      fail() {
        wx.reLaunch({ url: '/pages/undercover/home/home' });
      }
    });
  },

  copyCode() {
    wx.setClipboardData({
      data: this.data.roomId,
      success() {
        wx.showToast({ title: '房间号已复制', icon: 'none' });
      }
    });
  },

  startGame() {
    wx.navigateTo({ url: '/pages/undercover/reveal/reveal?new=1' });
  }
});
