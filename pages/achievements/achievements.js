Page({
  data: { achievements: [], stats: {} },
  onShow() {
    getApp().api.get('/achievements').then(res => {
      this.setData({ achievements: res.achievements, stats: res.stats })
    })
  }
})
