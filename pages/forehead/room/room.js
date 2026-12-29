const app = getApp();
const account = require('../../../utils/account.js');
const { CARDS } = require('../../../utils/catalog.js');
const { buildPlayers, DEMO_ROOM_CODE } = require('../../../utils/forehead-setup.js');
const engine = require('../../../utils/forehead-engine.js');

const MATCH_KEY = 'forehead_match_v1';

Page({
  data: {
    mode: 'create',
    roomId: DEMO_ROOM_CODE,
    players: [],
    totalRounds: 5,
    cards: CARDS,
    showPack: false,
    isHost: true
  },

  onLoad(query) {
    const user = account.getSession();
    if (!user) {
      wx.reLaunch({ url: '/pages/login/login' });
      return;
    }
    app.refreshSession();
    const mode = query && query.mode === 'join' ? 'join' : 'create';
    const roomId = mode === 'join' && query.code ? query.code : DEMO_ROOM_CODE;
    const players = this.buildPlayersView(user, mode);
    this.setData({
      mode: mode,
      roomId: roomId,
      players: players,
      isHost: mode === 'create'
    });
  },

  buildPlayersView(user, mode) {
    const list = buildPlayers(user);
    return list.map(function (p, idx) {
      let isHost = false;
      if (mode === 'create') isHost = idx === 0;
      else isHost = idx === 1;
      let status = '已准备 ✓';
      if (idx === 0) status = mode === 'create' ? '你 · 房主' : '你 · 已准备';
      if (isHost && idx !== 0) status = '房主 · 已准备';
      return {
        id: p.id,
        name: p.name,
        short: p.short,
        avatarId: p.avatarId,
        isMe: idx === 0,
        isHost: isHost,
        status: status
      };
    });
  },

  goBack() {
    wx.navigateBack({
      fail() {
        wx.reLaunch({ url: '/pages/forehead/home/home' });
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

  openPack() {
    this.setData({ showPack: true });
  },

  closePack() {
    this.setData({ showPack: false });
  },

  toggleRounds() {
    this.setData({ totalRounds: this.data.totalRounds === 5 ? 3 : 5 });
  },

  startGame() {
    const user = account.getSession();
    if (!user) {
      wx.reLaunch({ url: '/pages/login/login' });
      return;
    }
    const match = engine.createMatch({
      roomId: this.data.roomId,
      players: buildPlayers(user),
      totalRounds: this.data.totalRounds
    });
    wx.setStorageSync(MATCH_KEY, match);
    wx.redirectTo({ url: '/pages/forehead/game/game' });
  }
});
