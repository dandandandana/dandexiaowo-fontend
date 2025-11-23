<template>
  <div class="profile-container">
    <el-header class="profile-header">
      <div class="header-left">志丹的小窝 - 个人资料</div>
      <div class="header-right">
        <el-dropdown>
          <span class="user-info">
            <el-avatar class="user-avatar">
              <!-- 头像显示：优先显示用户头像，无则显示默认图标 -->
              <img 
             :src="getAvatarUrl" 
              alt="用户头像" 
               style="width: 200px; height: 200px; border: 1px solid #ccc; display: block;"
               onerror="console.log('图片加载失败：', this.src)" 
        />
              <template #icon>
                <User />
              </template>
            </el-avatar>
            {{ userStore.showName }}
          </span>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item @click="goToHome">首页</el-dropdown-item>
              <el-dropdown-item @click="handleLogout">退出登录</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </el-header>
    
    <el-main class="profile-main">
      <el-card class="profile-card">
        <h3>编辑个人资料</h3>
        
        <!-- 新增：头像上传区域 -->
        <div class="avatar-upload-section">
          <el-avatar :size="120" class="current-avatar">
            <img 
              :src="getAvatarUrl" 
              alt="当前头像" 
              style="width: 100%; height: 100%; object-fit: cover"
            />
          </el-avatar>
          
          <el-upload
            class="avatar-uploader"
            action="#"
            :http-request="handleAvatarUpload"
            :show-file-list="false"
            :before-upload="beforeAvatarUpload"
            :disabled="isUploading"
          >
            <el-button size="small" type="primary" :loading="isUploading">
              {{ isUploading ? '上传中...' : '更换头像' }}
            </el-button>
          </el-upload>
          <p class="avatar-hint">支持JPG、PNG格式，大小不超过2MB</p>
        </div>

        <el-form 
          :model="profileForm" 
          :rules="profileRules" 
          ref="profileFormRef" 
          labelWidth="100px"
          size="default" 
          class="profile-form"
        >
          <el-form-item label="用户ID" prop="userId">
            <el-input v-model="profileForm.userId" readonly disabled></el-input>
          </el-form-item>
          
          <el-form-item label="邮箱" prop="email">
            <el-input v-model="profileForm.email" readonly disabled></el-input>
          </el-form-item>
          
          <el-form-item label="昵称" prop="nickname">
            <el-input v-model="profileForm.nickname" placeholder="请输入昵称"></el-input>
          </el-form-item>

          <!-- 在表单中添加新字段 -->
<el-form-item label="性别" prop="gender">
  <el-radio-group v-model="profileForm.gender">
    <el-radio label="男">男</el-radio>
    <el-radio label="女">女</el-radio>
    <el-radio label="保密">保密</el-radio>
  </el-radio-group>
</el-form-item>

<el-form-item label="生日" prop="birthday">
  <el-date-picker
    v-model="profileForm.birthday"
    type="date"
    placeholder="选择生日"
    format="YYYY-MM-DD"
    value-format="YYYY-MM-DD"
  ></el-date-picker>
</el-form-item>

<el-form-item label="个人签名" prop="signature">
  <el-input
    v-model="profileForm.signature"
    type="textarea"
    placeholder="请输入个人签名"
    :rows="3"
  ></el-input>
</el-form-item>

<!-- 邮箱验证状态和操作 -->
<el-form-item label="邮箱状态">
  <div class="email-verification">
    <span :class="emailVerified ? 'verified' : 'unverified'">
      {{ emailVerified ? '已验证' : '未验证' }}
    </span>
          <el-button 
            size="small" 
          type="primary" 
         @click="handleSendVerifyEmail"
          :disabled="emailVerified"
           >
          {{ emailVerified ? '已验证' : '发送验证邮件' }}
         </el-button>
         </div>
          </el-form-item>
          
          <el-form-item>
            <el-button type="primary" @click="handleSave">保存修改</el-button>
            <el-button @click="handleCancel">取消</el-button>
          </el-form-item>
        </el-form>
      </el-card>
    </el-main>
  </div>
</template>

<script setup>
import { ref, unref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '../store/modules/user'
import { ElMessage } from 'element-plus'
import { User } from '@element-plus/icons-vue' // 引入用户图标
import { uploadAvatar, updateUserInfo ,updateProfileFull,sendVerifyEmail,verifyEmail} from '../service/api' // 引入真实API

const router = useRouter()
const userStore = useUserStore()
const profileFormRef = ref(null)
const isUploading = ref(false) // 上传状态控制

// 表单数据：删除 bio 字段（后端无该字段）
const profileForm = ref({
  userId: '',
  email: '',
  nickname: '',
  gender: '',       // 新增
  birthday: '',     // 新增
  signature: ''     // 新增
})

// 表单规则：删除 bio 校验规则（后端无该字段）
const profileRules = ref({
  nickname: [
    { required: true, message: '昵称不能为空', trigger: 'blur' },
    { max: 20, message: '昵称长度不能超过20位', trigger: 'blur' }
  ],
    gender: [
    { type: 'string', message: '请选择性别', trigger: 'change' }
  ],
  signature: [
    { max: 200, message: '签名长度不能超过200位', trigger: 'blur' }
  ]
})

// 计算属性：处理头像URL（拼接后端域名，无头像时用默认图）
const getAvatarUrl = computed(() => {
  const avatarRelativePath = userStore.userInfo.avatar; // 后端返回的路径：/upload/avatars/xxx.jpg
  const baseUrl = import.meta.env.VITE_API_BASE_URL;

  // 情况1：如果后端返回的是完整路径（比如 http://xxx/xxx.jpg），直接返回
  if (avatarRelativePath && (avatarRelativePath.startsWith('http://') || avatarRelativePath.startsWith('https://'))) {
    return avatarRelativePath + '?t=' + Date.now(); // 加时间戳防缓存
  }

  // 情况2：后端返回的是相对路径（比如 /upload/avatars/xxx.jpg，你的情况就是这个）
  if (avatarRelativePath) {
    // 拼接规则：baseUrl（无斜杠结尾） + 相对路径（带斜杠开头）
    // 示例：http://localhost:7080 + /upload/avatars/xxx.jpg → 正确URL
    return `${baseUrl}${avatarRelativePath}?t=${Date.now()}`;
  }

  // 默认头像（无头像时显示）
  return 'https://picsum.photos/200/200';
});

// 初始化表单数据
onMounted(() => {
  if (!userStore.isLogin) {
    router.push('/login')
    return
  }
  
  // 从Pinia加载完整用户信息：删除 bio 字段
  profileForm.value = {
    userId: userStore.userInfo.userId || '',
    email: userStore.userInfo.email || '',
    nickname: userStore.userInfo.nickname || ''
  }
})

// 头像上传前校验
const beforeAvatarUpload = (file) => {
  const isJpgOrPng = file.type === 'image/jpeg' || file.type === 'image/png'
  const isLt2M = file.size / 1024 / 1024 < 2

  if (!isJpgOrPng) {
    ElMessage.error('只能上传JPG/PNG格式的图片')
  }
  if (!isLt2M) {
    ElMessage.error('图片大小不能超过2MB')
  }
  return isJpgOrPng && isLt2M
}

// 处理头像上传（对接后端接口）
const handleAvatarUpload = async (params) => {
  const file = params.file
  const formData = new FormData()
  formData.append('file', file) // 后端接口参数名：file（与后端保持一致）

  try {
    isUploading.value = true
    const res = await uploadAvatar(formData) // 调用头像上传API
    ElMessage.success('头像上传成功')
    // 修正：调用正确的方法名 updateUserInfo（原 updateInfo 不存在）
    userStore.updateUserInfo({ avatar: res.data.avatar })
  } catch (error) {
    ElMessage.error('头像上传失败：' + (error.message || '网络错误'))
    console.error('头像上传失败:', error)
  } finally {
    isUploading.value = false
  }
}

// 保存修改（对接后端更新接口）
const handleSave = async () => {
  try {
    await unref(profileFormRef).validate()
    
    // 调用完整资料更新接口
    const res = await updateProfileFull({
      userId: profileForm.value.userId,
      nickname: profileForm.value.nickname,
      gender: profileForm.value.gender,
      birthday: profileForm.value.birthday,
      signature: profileForm.value.signature
    })
    
    // 更新本地存储
    userStore.updateUserInfo({
      nickname: profileForm.value.nickname,
      gender: profileForm.value.gender,
      birthday: profileForm.value.birthday,
      signature: profileForm.value.signature
    })
    
    ElMessage.success('个人资料更新成功')
    router.push('/home')
  } catch (error) {
    console.error('保存失败:', error)
    ElMessage.error('保存失败，请检查输入信息或网络状态')
  }
}

// 取消修改
const handleCancel = () => {
  router.push('/home')
}

// 返回首页
const goToHome = () => {
  router.push('/home')
}
const emailVerified = computed(() => userStore.userInfo.emailVerified === 1)
const handleSendVerifyEmail = async () => {
  try {
    await sendVerifyEmail()
    ElMessage.success('验证邮件已发送，请查收')
  } catch (error) {
    ElMessage.error('发送失败：' + (error.message || '网络错误'))
  }
}
onMounted(() => {
  if (!userStore.isLogin) {
    router.push('/login')
    return
  }
  
  profileForm.value = {
    userId: userStore.userInfo.userId || '',
    email: userStore.userInfo.email || '',
    nickname: userStore.userInfo.nickname || '',
    gender: userStore.userInfo.gender || '',
    birthday: userStore.userInfo.birthday || '',
    signature: userStore.userInfo.signature || ''
  }
})
// 退出登录
const handleLogout = async () => {
  await userStore.logout()
  ElMessage.success('退出登录成功！')
  router.push('/login')
}
</script>

<style scoped>
.profile-container {
  height: 100vh;
  display: flex;
  flex-direction: column;
}

.profile-header {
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

.profile-main {
  flex: 1;
  padding: 20px;
  background-color: #f5f5f5;
}

.profile-card {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
}

/* 新增：头像上传区域样式 */
.avatar-upload-section {
  display: flex;
  align-items: center;
  gap: 25px;
  margin-bottom: 30px;
  padding: 20px;
  border: 1px dashed #e0e0e0;
  border-radius: 8px;
  background-color: #fff;
}

.current-avatar {
  border: 2px solid #1989fa;
  transition: all 0.3s ease;
}

.current-avatar:hover {
  box-shadow: 0 0 10px rgba(25, 137, 250, 0.5);
}

.avatar-uploader {
  display: flex;
  align-items: center;
}

.avatar-hint {
  margin-top: 10px;
  color: #888;
  font-size: 12px;
  line-height: 1.5;
}

.profile-form {
  margin-top: 20px;
}

/* 适配表单按钮间距 */
.el-form-item__content {
  display: flex;
  gap: 15px;
}
</style>