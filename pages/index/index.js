const app = getApp();

Page({
  data: {
    playerName: '',
    avatar: { skin: '#f0c08a', shirt: '#4a90d9', pants: '#2c3e50' },
    currentGame: 'undercover',
    games: [
      { key: 'undercover', icon: '🕵️', name: '谁是卧底', desc: '平民/卧底/白板身份，描述+投票找出卧底' },
      { key: 'coming_soon', icon: '🚧', name: '更多玩法开发中', desc: '后续将上线狼人、你画我猜等' }
    ]
  },

  onLoad() {
    const g = app.globalData;
    this.setData({
      playerName: g.playerName || '',
      avatar: g.avatar
    });
  },

  onNickInput(e) {
    this.setData({ playerName: e.detail.value });
    app.globalData.playerName = e.detail.value;
    app.savePlayerInfo();
  },

  pickGame(e) {
    const key = e.currentTarget.dataset.key;
    if (key === 'coming_soon') {
      wx.showToast({ title: '敬请期待', icon: 'none' });
      return;
    }
    this.setData({ currentGame: key });
    app.globalData.gameType = key;
  },

  goCreate() {
    this._ensureName(() => wx.navigateTo({ url: '/pages/room/room?mode=create' }));
  },
  goJoin() {
    this._ensureName(() => wx.navigateTo({ url: '/pages/room/room?mode=join' }));
  },

  _ensureName(cb) {
    if (!this.data.playerName.trim()) {
      wx.showToast({ title: '先输入昵称', icon: 'none' });
      return;
    }
    cb();
  }
});
