// src/service/request.js
import axios from 'axios'
import { ElMessage } from 'element-plus' // Element Plus 提示组件
import { useUserStore } from '../store/modules/user'

// 创建 Axios 实例（配置后端基础地址）
const service = axios.create({
  baseURL: 'http://localhost:7080/api', // 后端接口基础路径（本地测试）
  timeout: 5000 // 请求超时时间（5秒）
})

// 请求拦截器：所有请求发送前执行（自动携带 Token）
service.interceptors.request.use(
  (config) => {
    const userStore = useUserStore()
    if (userStore.token) {
      // 关键：格式为 Bearer + 空格 + Token
      config.headers['Authorization'] = `Bearer ${userStore.token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// 响应拦截器：所有请求返回后执行（统一处理结果）
service.interceptors.response.use(
  (response) => {
    const res = response.data // 后端返回的 JSON 数据
    // 后端成功码是 200，其他都是失败（和后端 Result 类一致）
    if (res.code !== 200) {
      ElMessage.error(res.message || '请求失败') // 自动提示错误信息
      return Promise.reject(res) // 抛出错误，让组件捕获
    }
    return res // 成功则返回数据，组件直接用
  },
  (error) => {
    // Token 过期（后端返回 401），自动跳转到登录页
    if (error.response?.status === 401) {
      
      const userStore = useUserStore()
      userStore.clearState() // 清除无效状态
      ElMessage.error('Token 已过期，请重新登录')
      window.location.href = '/login' // 强制跳转
    } else {
      ElMessage.error('网络错误或服务器异常')
    }
    return Promise.reject(error)
  }
)

export default service