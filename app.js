const api = require('./utils/api')

App({
  globalData: {
    user: null,
    character: null,
    token: null
  },
  api,

  onLaunch() {
    const token = wx.getStorageSync('token')
    if (token) {
      this.globalData.token = token
      this.fetchMe().then(() => {
        wx.redirectTo({ url: '/pages/map/map' })
      })
    } else {
      this.login().then(() => {
        wx.redirectTo({ url: '/pages/map/map' })
      })
    }
  },

  login() {
    return this.api.post('/auth/login', {
      code: 'demo_user',
      nickname: '小仙女'
    }).then(res => {
      this.globalData.token = res.token
      this.globalData.user = res.user
      wx.setStorageSync('token', res.token)
      return this.fetchMe()
    }).catch(err => {
      console.error('登录失败', err)
    })
  },

  fetchMe() {
    return this.api.get('/auth/me').then(res => {
      this.globalData.user = res.user
      this.globalData.character = res.character
      return res
    })
  }
})
