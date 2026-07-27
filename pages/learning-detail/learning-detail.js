Page({
  data: { course: null, started: false },
  onLoad(opt) {
    this.courseId = opt.id
    getApp().api.get('/learning/categories').then(res => {
      let course = null
      res.categories.forEach(c => c.courses.forEach(co => { if (co.id == opt.id) course = co }))
      this.setData({ course, started: course?.progress?.status === 'in_progress' })
    })
  },
  start() {
    getApp().api.post(`/learning/courses/${this.courseId}/start`).then(() => {
      this.setData({ started: true })
      wx.showToast({ title: '开始学习', icon: 'success' })
    })
  },
  complete() {
    getApp().api.post(`/learning/courses/${this.courseId}/complete`).then(res => {
      wx.showModal({ title: '学习完成!', content: `+${res.rewards.exp}经验 +${res.rewards.coins}金币`, showCancel: false,
        success: () => wx.navigateBack() })
    })
  }
})
