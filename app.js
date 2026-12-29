App({
  globalData: {
    userInfo: null,
    roomId: null,
    playerId: null,
    playerName: '',
    gameType: 'undercover',
    players: [],
    // 像素人全局配置
    avatar: {
      skin: '#f0c08a',
      shirt: '#4a90d9',
      pants: '#2c3e50',
      hat: null
    }
  },

  onLaunch() {
    // 读取本地缓存的玩家信息
    const cached = wx.getStorageSync('playerInfo');
    if (cached) {
      this.globalData.playerId = cached.playerId;
      this.globalData.playerName = cached.playerName;
      this.globalData.avatar = { ...this.globalData.avatar, ...(cached.avatar || {}) };
    } else {
      // 首次进入，生成随机游客 ID
      this.globalData.playerId = 'p_' + Math.random().toString(36).slice(2, 10);
    }
  },

  savePlayerInfo() {
    wx.setStorageSync('playerInfo', {
      playerId: this.globalData.playerId,
      playerName: this.globalData.playerName,
      avatar: this.globalData.avatar
    });
  }
});
