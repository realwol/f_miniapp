Page({
  data: { categories: [] },
  onShow() {
    getApp().api.get('/learning/categories').then(res => {
      this.setData({ categories: res.categories })
    })
  },
  openCourse(e) {
    if (!e.currentTarget.dataset.unlocked) {
      wx.showToast({ title: '课程未解锁', icon: 'none' }); return
    }
    wx.navigateTo({ url: `/pages/learning-detail/learning-detail?id=${e.currentTarget.dataset.id}` })
  },
  goSkill(e) {
    wx.navigateTo({ url: `/pages/skill-detail/skill-detail?id=${e.currentTarget.dataset.id}` })
  }
})
