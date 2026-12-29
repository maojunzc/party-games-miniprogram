const app = getApp();

Page({
  data: {
    mode: 'create',      // create | join
    roomId: '',
    codeInput: '',
    players: [],
    canStart: false
  },

  onLoad(query) {
    this.setData({ mode: query.mode || 'create' });
    this._me = {
      id: app.globalData.playerId,
      name: app.globalData.playerName,
      skin: app.globalData.avatar.skin,
      shirt: app.globalData.avatar.shirt,
      pants: app.globalData.avatar.pants,
      isHost: false
    };
  },

  // === 本地模拟：后续替换为云函数 ===
  createRoom() {
    const roomId = String(Math.floor(100000 + Math.random() * 900000));
    this._me.isHost = true;
    this.setData({ roomId, players: [this._me] });
    app.globalData.roomId = roomId;
    wx.showToast({ title: '房间已创建', icon: 'none' });
  },

  onCode(e) { this.setData({ codeInput: e.detail.value }); },

  joinRoom() {
    if (this.data.codeInput.length !== 6) {
      wx.showToast({ title: '房间号为6位', icon: 'none' });
      return;
    }
    // 模拟加入（真实环境走云函数订阅/推送）
    this.setData({ roomId: this.data.codeInput, players: [this._me] });
    app.globalData.roomId = this.data.codeInput;
  },

  startGame() {
    if (this.data.players.length < 3) return;
    wx.navigateTo({ url: '/pages/undercover/reveal/reveal' });
  }
});
