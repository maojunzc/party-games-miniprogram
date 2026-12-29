const account = require('../../utils/account.js');

Page({
  data: {
    actor: { userId: '', role: '', roleLabel: '' },
    users: [],
    isSuper: false,
    stats: { total: 0, admins: 0, disabled: 0 }
  },

  onShow() {
    this.load();
  },

  load() {
    const session = account.getSession();
    if (!session) {
      wx.reLaunch({ url: '/pages/login/login' });
      return;
    }
    const res = account.adminListUsers(session.userId);
    if (!res.ok) {
      wx.showToast({ title: res.error || '无权访问', icon: 'none' });
      setTimeout(function () {
        wx.navigateBack({ fail: function () { wx.reLaunch({ url: '/pages/hub/hub' }); } });
      }, 700);
      return;
    }
    let admins = 0;
    let disabled = 0;
    res.users.forEach(function (u) {
      if (u.role === 'admin' || u.role === 'super_admin') admins += 1;
      if (u.status === 'disabled') disabled += 1;
    });
    this.setData({
      actor: res.actor,
      users: res.users,
      isSuper: res.actor.role === 'super_admin',
      stats: { total: res.users.length, admins: admins, disabled: disabled }
    });
  },

  goBack() {
    wx.navigateBack({
      fail() {
        wx.reLaunch({ url: '/pages/hub/hub' });
      }
    });
  },

  onToggleRole(e) {
    const userId = e.currentTarget.dataset.id;
    const name = e.currentTarget.dataset.name;
    const currentRole = e.currentTarget.dataset.role;
    const nextRole = currentRole === 'admin' ? 'user' : 'admin';
    const actionText = nextRole === 'admin' ? '设为管理员' : '撤销管理员';
    const actor = this.data.actor;
    if (!actor) return;

    wx.showModal({
      title: actionText,
      content: '确认将「' + name + '」' + actionText + '？',
      confirmText: '确认',
      confirmColor: '#ffd257',
      success: (res) => {
        if (!res.confirm) return;
        const result = account.adminAssignRole(actor.userId, userId, nextRole);
        if (!result.ok) {
          wx.showToast({ title: result.error, icon: 'none' });
          return;
        }
        wx.showToast({ title: '角色已更新', icon: 'success' });
        this.load();
      }
    });
  },

  onToggleStatus(e) {
    const userId = e.currentTarget.dataset.id;
    const name = e.currentTarget.dataset.name;
    const status = e.currentTarget.dataset.status;
    const nextStatus = status === 'disabled' ? 'active' : 'disabled';
    const actionText = nextStatus === 'disabled' ? '封禁账号' : '解除封禁';
    const actor = this.data.actor;
    if (!actor) return;

    wx.showModal({
      title: actionText,
      content: nextStatus === 'disabled'
        ? '封禁后「' + name + '」将无法登录和创建房间，确认继续？'
        : '确认解除「' + name + '」的封禁状态？',
      confirmText: '确认',
      confirmColor: nextStatus === 'disabled' ? '#ff6b5e' : '#62e6c0',
      success: (res) => {
        if (!res.confirm) return;
        const result = account.adminSetStatus(actor.userId, userId, nextStatus);
        if (!result.ok) {
          wx.showToast({ title: result.error, icon: 'none' });
          return;
        }
        wx.showToast({ title: '状态已更新', icon: 'success' });
        this.load();
      }
    });
  }
});
