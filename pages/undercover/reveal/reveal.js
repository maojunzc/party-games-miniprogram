const app = getApp();

// 词语库（真实环境由云函数按房间随机配对下发）
const WORD_POOL = [
  { civilian: '牛奶', undercover: '酸奶' },
  { civilian: '老虎', undercover: '狮子' },
  { civilian: '篮球', undercover: '排球' },
  { civilian: '咖啡', undercover: '可乐' },
  { civilian: '微信', undercover: 'QQ' }
];

Page({
  data: {
    revealed: false,
    roleText: '',
    myWord: ''
  },

  onLoad() {
    // 模拟身份分配：当前玩家为平民（本地单人预览）
    const pair = WORD_POOL[0];
    this._pair = pair;
    this.setData({ roleText: '平民', myWord: pair.civilian });
  },

  toggleReveal() {
    wx.vibrateShort({ type: 'medium' });
    this.setData({ revealed: true });
  },

  goDescribe() {
    wx.navigateTo({ url: '/pages/undercover/describe/describe' });
  }
});
