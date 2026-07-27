const BASE = 'http://127.0.0.1:3000/api/v1'

function request(method, path, data) {
  const app = getApp()
  const token = app.globalData.token || wx.getStorageSync('token')
  return new Promise((resolve, reject) => {
    wx.request({
      url: BASE + path,
      method,
      data,
      header: {
        'Content-Type': 'application/json',
        'Authorization': token ? `Bearer ${token}` : ''
      },
      success(res) {
        if (res.statusCode === 401) {
          app.login().then(() => request(method, path, data).then(resolve).catch(reject))
          return
        }
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data)
        } else {
          reject(res.data?.error || '请求失败')
        }
      },
      fail(err) { reject(err.errMsg || '网络错误') }
    })
  })
}

module.exports = {
  get: (path, data) => request('GET', path, data),
  post: (path, data) => request('POST', path, data),
  patch: (path, data) => request('PATCH', path, data),
  BASE
}
