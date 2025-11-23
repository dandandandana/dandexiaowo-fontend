// src/service/api.js
import request from './request'

// 1. 发送注册验证码（GET 请求，参数：email）
export const sendRegisterCode = (email) => {
  return request({
    url: '/auth/send-register-code', // 后端接口路径
    method: 'GET',
    params: { email } // 拼接在 URL 上的参数
  })
}

// 2. 用户注册（POST 请求，参数：email、password、nickname、code）
export const userRegister = (data) => {
  return request({
    url: '/auth/register',
    method: 'POST',
    data // 放在请求体的 JSON 数据
  })
}

// 3. 用户登录（POST 请求，参数：email、password）
export const userLogin = (data) => {
  return request({
    url: '/auth/login',
    method: 'POST',
    data
  })
}

// 4. 用户退出（POST 请求，需要 Token）
export const userLogout = () => {
  return request({
    url: '/auth/logout',
    method: 'POST'
  })
}
export const uploadAvatar = (formData) => {
  return request({
    url: '/auth/avatar',
    method: 'POST',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data' // 表单数据格式
    }
  })
}


export const updateUserInfo = (data) => {
  return request({
    url: '/auth/profile',
    method: 'PUT',
    data
  })
}
// src/service/api.js 中添加
export const updatePassword = (data) => {
  return request({
    url: '/user/password',
    method: 'PUT',
    data
  })
}
export const getCurrentUserInfo = () => {
  return request({
    url: '/user/info',
    method: 'GET'
  })
}
export const updateProfileFull = (data) => {
  return request({
    url: '/user/profile/full',
    method: 'PUT',
    data
  })
}
export const verifyEmail = (email, code) => {
  return request({
    url: '/user/email/verify',
    method: 'POST',
    params: { email, code }
  })
}

export const getProfile = () => {
  return request({
    url: '/auth/profile',
    method: 'GET'
  })
}
export const sendVerifyEmail = () => {
  return request({
    url: '/user/email/send-verify', // 与API文档的接口URL完全一致
    method: 'GET'
  });
};