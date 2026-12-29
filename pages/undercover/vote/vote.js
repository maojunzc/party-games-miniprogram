Page({
  data: {
    selected: '',
    players: [
      { id: '1', name: '阿猫', desc: '白色的饮品', skin: '#f0c08a', shirt: '#e94560', pants: '#2c3e50' },
      { id: '2', name: '阿狗', desc: '早上常喝', skin: '#d9a066', shirt: '#4a90d9', pants: '#34495e' },
      { id: '3', name: '阿黄', desc: '甜甜的凉的', skin: '#f0c08a', shirt: '#f1c40f', pants: '#2c3e50' }
    ]
  },
  pick(e) { this.setData({ selected: e.currentTarget.dataset.id }); },
  submit() {
    wx.navigateTo({ url: '/pages/undercover/result/result' });
  }
});
