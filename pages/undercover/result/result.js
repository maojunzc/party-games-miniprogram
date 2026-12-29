Page({
  again() { wx.redirectTo({ url: '/pages/undercover/reveal/reveal' }); },
  home() { wx.reLaunch({ url: '/pages/index/index' }); }
});
