Page({
  data: {
    category: {}, skill: {}, progress: {}, milestones: [],
    courses: [], recentCompletions: [], skillPercent: 0
  },

  onLoad(opt) {
    getApp().api.get(`/learning/skills/${opt.id}`).then(res => {
      const pct = res.skill.exp_to_next_level
        ? Math.round(res.skill.skill_points / res.skill.exp_to_next_level * 100) : 0
      this.setData({
        category: res.category,
        skill: res.skill,
        progress: res.progress,
        milestones: res.milestones,
        courses: res.courses,
        recentCompletions: res.recent_completions || [],
        skillPercent: pct
      })
    })
  },

  goCourse(e) {
    if (!e.currentTarget.dataset.unlocked) {
      wx.showToast({ title: '课程未解锁', icon: 'none' }); return
    }
    wx.navigateTo({ url: `/pages/learning-detail/learning-detail?id=${e.currentTarget.dataset.id}` })
  }
})
