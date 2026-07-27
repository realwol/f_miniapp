Page({
  data: { chapters: [] },
  onShow() {
    getApp().api.get('/story/chapters').then(res => {
      this.setData({ chapters: res.chapters })
    })
  },
  openEpisode(e) {
    if (!e.currentTarget.dataset.unlocked) {
      wx.showToast({ title: '剧情未解锁', icon: 'none' }); return
    }
    wx.navigateTo({ url: `/pages/story-detail/story-detail?id=${e.currentTarget.dataset.id}` })
  }
})
