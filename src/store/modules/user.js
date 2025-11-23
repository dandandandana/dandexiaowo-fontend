// src/store/modules/user.js
import { defineStore } from 'pinia'
import { updateUserInfo, userLogin, userLogout } from '../../service/api'

// 定义用户状态 Store（id: 'user' 是唯一标识，不能重复）
export const useUserStore = defineStore('user', {
  // 1. 状态：存储需要共享的属性
  state: () => ({
    token: '', // JWT Token
    userInfo: { // 用户信息（和后端 LoginResponse 一致）
      userId: '',
      email: '',
      nickname: '',
      avatar: '', // 新增：头像URL
      gender: '',       // 新增
      birthday: '',     // 新增
      signature: '',    // 新增
      emailVerified: 0, // 新增：0-未验证 1-已验证
      createTime: ''
      
    },
    isLogin: false // 是否登录（方便组件快速判断）
  }),

  // 2. 持久化配置：自动存储到 localStorage，页面刷新不丢失
  persist: {
    enabled: true, // 开启持久化
    strategies: [
      {
        key: 'dan_user_state', // 存储到 localStorage 的 key
        storage: localStorage, // 存储位置（localStorage 永久，sessionStorage 会话级）
        paths: ['token', 'userInfo', 'isLogin'] // 只持久化这 3 个属性
      }
    ]
  },

  // 3. 计算属性（基于 state 派生，类似组件的 computed）
  getters: {
    // 示例：显示用户名（没有昵称则显示邮箱前缀）
    showName: (state) => {
      return state.userInfo.nickname || state.userInfo.email.split('@')[0]
    },
    showAvatar: (state) => {
      return state.userInfo.avatar || 'https://picsum.photos/200/200' // 默认头像
    }
  },

  // 4. 方法（修改状态，支持异步，类似组件的 methods）
  actions: {
    // 登录：存储用户信息到状态
    login(data) {
      this.token = data.token // 存 Token
      this.userInfo = {
        userId: data.userId || '',
    email: data.email || '',
    nickname: data.nickname || '',
    avatar: data.avatar || '',
    gender: data.gender || '',       // 新增
    birthday: data.birthday || '',   // 新增
    signature: data.signature || '', // 新增
    emailVerified: data.emailVerified || 0,
    createTime: data.createTime || ''
      } 
      this.isLogin = true // 标记为已登录

    },
    updateUserInfo(data) {
       this.userInfo = { ...this.userInfo, ...data }
    },
    // 退出登录：清除状态 + 调用后端接口
    async logout() {
      try {
        await userLogout() // 调用后端退出接口（删除 Redis 中的 Token）
      } catch (error) {
        console.error('退出失败', error)
      } finally {
        this.$reset() // 重置状态（恢复到初始值）
      }
    },

    // 清除状态（Token 过期时用）
    clearState() {
      this.$reset()
    }
  }
})