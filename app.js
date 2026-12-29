const account = require('./utils/account.js');

App({
  globalData: {
    user: null
  },

  onLaunch() {
    this.refreshSession();
  },

  refreshSession() {
    this.globalData.user = account.getSession();
    return this.globalData.user;
  }
});
