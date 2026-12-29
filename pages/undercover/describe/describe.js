Page({
  data: { myWord: '牛奶', desc: '' },
  onDesc(e) { this.setData({ desc: e.detail.value }); },
  submit() {
    // 本地模拟：提交后进入投票
    wx.navigateTo({ url: '/pages/undercover/vote/vote' });
  }
});
