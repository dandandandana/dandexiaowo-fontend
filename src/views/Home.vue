<template>
  <div class="home-container">
    <!-- 页面头部：导航栏 -->
    <el-header class="home-header">
      <div class="header-left">志丹的小窝 - 个人中心</div>
      <div class="header-right">
        <!-- 下拉菜单：用户信息 + 退出登录 -->
        <el-dropdown>
          <span class="user-info">
             <el-avatar class="user-avatar">
              <img :src="userStore.showAvatar" alt="用户头像" />
            </el-avatar>
            <!-- 显示用户名（从 Pinia 获取） -->
            {{ userStore.showName }}
          </span>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item @click="goToProfile">编辑资料</el-dropdown-item>
              <el-dropdown-item @click="handleLogout">退出登录</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </el-header>
    
    <!-- 页面主体：用户信息展示和数据统计 -->
    <el-main class="home-main">
      <el-card class="user-card">
        <h3>个人信息</h3>
        <el-descriptions :column="1" border>
          <el-descriptions-item label="用户ID">{{ userStore.userInfo.userId }}</el-descriptions-item>
          <el-descriptions-item label="邮箱">{{ userStore.userInfo.email }}</el-descriptions-item>
          <el-descriptions-item label="昵称">{{ userStore.userInfo.nickname || '未设置' }}</el-descriptions-item>
          <el-descriptions-item label="个人简介">{{ userStore.userInfo.bio || '未填写' }}</el-descriptions-item>
          <el-descriptions-item label="最后登录时间">{{ formatDate(lastLoginTime) }}</el-descriptions-item>
        </el-descriptions>
      </el-card>
      <div class="stats-grid">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-label">账号状态</div>
            <div class="stat-value">正常</div>
          </div>
        </el-card>
        
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-label">注册时间</div>
            <div class="stat-value">{{ formatDate(registerTime) }}</div>
          </div>
        </el-card>
        
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-label">登录次数</div>
            <div class="stat-value">{{ loginCount }}</div>
          </div>
        </el-card>
      </div>
      
      <el-card class="user-card">
        <h3>个人信息</h3>
        <!-- 描述列表：展示用户详情 -->
        <el-descriptions :column="1" border>
          <el-descriptions-item label="用户ID">{{ userStore.userInfo.userId }}</el-descriptions-item>
          <el-descriptions-item label="邮箱">{{ userStore.userInfo.email }}</el-descriptions-item>
          <el-descriptions-item label="昵称">{{ userStore.userInfo.nickname || '未设置' }}</el-descriptions-item>
          <el-descriptions-item label="最后登录时间">{{ formatDate(lastLoginTime) }}</el-descriptions-item>
          <el-descriptions-item label="性别">{{ userStore.userInfo.gender || '未设置' }}</el-descriptions-item>
          <el-descriptions-item label="生日">{{ userStore.userInfo.birthday || '未设置' }}</el-descriptions-item>
          <el-descriptions-item label="个人签名">{{ userStore.userInfo.signature || '未填写' }}</el-descriptions-item>
          <el-descriptions-item label="邮箱状态">
          <span :class="userStore.userInfo.emailVerified === 1 ? 'verified' : 'unverified'">
           {{ userStore.userInfo.emailVerified === 1 ? '已验证' : '未验证' }}
  </span>
</el-descriptions-item>
<el-descriptions-item label="注册时间">{{ formatDate(userStore.userInfo.createTime) }}</el-descriptions-item>
        </el-descriptions>
      </el-card>
      
      <el-card class="activity-card">
        <h3>最近活动</h3>
        <el-timeline>
          <el-timeline-item
            v-for="(activity, index) in recentActivities"
            :key="index"
            :timestamp="formatDate(activity.time)"
          >
            {{ activity.content }}
          </el-timeline-item>
        </el-timeline>
      </el-card>
    </el-main>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '../store/modules/user'
import { ElMessage } from 'element-plus'
// import { User } from '@element-plus/icons-vue'

const router = useRouter()
const userStore = useUserStore()

// 模拟数据
const registerTime = ref(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)) // 30天前
const lastLoginTime = ref(new Date())
const loginCount = ref(15)
const recentActivities = ref([
  { time: new Date(), content: '登录系统' },
  { time: new Date(Date.now() - 2 * 60 * 60 * 1000), content: '更新了个人资料' },
  { time: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), content: '登录系统' },
  { time: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), content: '修改了密码' }
])

// 格式化日期
const formatDate = (date) => {
  if (!(date instanceof Date)) {
    date = new Date(date)
  }
  return date.toLocaleString()
}

// 页面加载时校验登录状态
onMounted(() => {
  if (!userStore.isLogin) {
    router.push('/login')
  }
})

// 跳转到个人资料页
const goToProfile = () => {
  router.push('/profile')
}

// 退出登录
const handleLogout = async () => {
  await userStore.logout()
  ElMessage.success('退出登录成功！')
  router.push('/login')
}
</script>

<style scoped>
.home-container {
  height: 100vh;
  display: flex;
  flex-direction: column;
}
.home-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 20px;
  background-color: #1989fa;
  color: white;
  height: 60px;
}
.header-left {
  font-size: 18px;
  font-weight: bold;
}
.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}
.user-avatar {
  background-color: white;
  color: #1989fa;
}
.home-main {
  flex: 1;
  padding: 20px;
  background-color: #f5f5f5;
  overflow-y: auto;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 20px;
  margin-bottom: 20px;
}

.stat-card {
  height: 100%;
}

.stat-content {
  padding: 15px;
  text-align: center;
}

.stat-label {
  color: #666;
  font-size: 14px;
  margin-bottom: 10px;
}

.stat-value {
  font-size: 24px;
  font-weight: bold;
  color: #1989fa;
}

.user-card {
  margin-bottom: 20px;
}

.activity-card {
  margin-top: 20px;
}

/* 响应式调整 */
@media (max-width: 768px) {
  .stats-grid {
    grid-template-columns: 1fr;
  }
}
/* 添加邮箱状态样式 */
.verified {
  color: #10b981;
}
.unverified {
  color: #f59e0b;
}
</style>