Page({
  data: { user: {}, wallet: {}, expPercent: 0 },
  onShow() {
    const app = getApp()
    Promise.all([app.fetchMe(), app.api.get('/economy/wallet')]).then(([me, wallet]) => {
      const expPercent = me.user.exp_to_next_level
        ? Math.round(me.user.total_exp / me.user.exp_to_next_level * 100) : 0
      this.setData({ user: me.user, wallet, expPercent })
    })
  },
  goHome() { wx.redirectTo({ url: '/pages/index/index' }) }
})
