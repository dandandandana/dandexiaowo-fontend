<template>
  <!-- 登录容器：全屏居中，响应式适配 -->
  <div class="login-container">
    <el-card class="login-card" shadow="hover">
      <h2 class="login-title">志丹的小窝 - 登录</h2>
      
      <!-- 登录表单：labelWidth 驼峰命名，适配 Element Plus -->
      <el-form 
        :model="loginForm" 
        :rules="loginRules" 
        ref="loginFormRef" 
        labelWidth="80px"
        size="medium"
      >
        <!-- 邮箱输入框：清空按钮 + 交互优化 -->
        <el-form-item label="邮箱" prop="email">
          <el-input 
            v-model="loginForm.email" 
            placeholder="请输入注册邮箱" 
            prefix="📧"
            clearable
            @clear="handleInputClear"
          ></el-input>
        </el-form-item>

        <!-- 密码输入框：显示/隐藏切换 + 清空按钮 -->
        <el-form-item label="密码" prop="password">
          <el-input 
            v-model="loginForm.password" 
            :type="showPassword ? 'text' : 'password'" 
            placeholder="请输入密码（6-20位）" 
            prefix="🔒"
            clearable
            @clear="handleInputClear"
          >
            <template #suffix>
              <el-icon @click="showPassword = !showPassword" class="password-icon">
                <Eye v-if="showPassword" />
                <EyeOff v-else />
              </el-icon>
            </template>
          </el-input>
        </el-form-item>

        <!-- 登录按钮 + 注册跳转 -->
        <el-form-item class="form-actions">
          <el-button 
            type="primary" 
            @click="handleLogin" 
            class="login-btn"
            :loading="loading"
            :disabled="loading"
          >
            <el-icon v-if="loading" class="loading-icon"><Loading /></el-icon>
            登录
          </el-button>
          
          <el-link type="primary" @click="goToRegister" class="register-link">
            还没有账号？去注册
          </el-link>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
// 1. 导入核心依赖（全 ES 模块导入，兼容 Vite）
import { ref, unref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'

import { useUserStore } from '../store/modules/user' // Pinia 状态管理
import { userLogin } from '../service/api' // 登录接口

// 2. 初始化核心实例
const router = useRouter()
const userStore = useUserStore()
const loginFormRef = ref(null) // 表单引用

// 3. 表单状态管理
const loginForm = ref({
  email: '', // 与后端 LoginRequest 字段一致
  password: '' // 与后端 LoginRequest 字段一致
})
const showPassword = ref(false) // 密码显示/隐藏开关
const loading = ref(false) // 登录按钮加载状态（防重复点击）

// 4. 表单校验规则（与后端校验逻辑完全对齐）
const loginRules = ref({
  email: [
    { required: true, message: '邮箱不能为空', trigger: 'blur' },
    { type: 'email', message: '请输入正确的邮箱格式（如：xxx@xxx.com）', trigger: 'blur' },
    { max: 50, message: '邮箱长度不能超过50位', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '密码不能为空', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度必须为6-20位', trigger: 'blur' },
    { pattern: /^[\w@#$%^&*()_+-=]{6,20}$/, message: '密码仅支持字母、数字和特殊字符（@#$%^&*等）', trigger: 'blur' }
  ]
})

// 5. 辅助方法：清空输入框时清除校验状态
const handleInputClear = () => {
  loginFormRef.value?.clearValidate() // 清除表单校验提示
}

// 6. 跳转注册页（容错处理）
const goToRegister = () => {
  try {
    router.push('/register').catch(err => {
      console.error('跳转注册页失败：', err)
      ElMessage.error('跳转注册页失败，请刷新页面重试')
    })
  } catch (error) {
    console.error('跳转注册页异常：', error)
    ElMessage.error('页面跳转异常，请联系管理员')
  }
}

// 7. 核心登录逻辑（完整流程：校验 → 请求 → 处理响应 → 跳转）
const handleLogin = async () => {
  // 防止重复点击（加载中禁止再次点击）
  if (unref(loading)) return

  try {
    // 步骤1：表单校验（严格模式，不通过则抛出错误）
    await unref(loginFormRef).validate()
    console.log('✅ 表单校验通过，请求参数：', unref(loginForm))

    // 步骤2：开启加载状态
    loading.value = true

    // 步骤3：调用登录接口（传递与后端一致的参数）
    const res = await userLogin(unref(loginForm))
    console.log('✅ 接口请求成功，后端返回：', res)

    // 步骤4：校验后端返回格式（防止格式异常）
    if (!res || res.code === undefined) {
      throw new Error('后端返回数据格式异常（缺少 code 字段）')
    }

    // 步骤5：业务逻辑判断（按后端 code 处理）
    if (res.code === 200 && res.data) {
      // 登录成功：存储用户状态到 Pinia（与后端返回 data 字段对齐）
      userStore.login({
        token: res.data.token || '',
        userId: res.data.userId || '',
        email: res.data.email || '',
        nickname: res.data.nickname || ''
      })

      // 提示用户并延迟跳转（提升体验）
      ElMessage.success('登录成功！即将跳转到首页 🎉')
      setTimeout(() => {
        router.push('/home').catch(err => {
          console.error('跳转首页失败：', err)
          ElMessage.error('跳转首页失败，请手动刷新')
        })
      }, 800)
    } else {
      // 后端业务错误（如账号密码错误、未注册等）
      throw new Error(res.message || '登录失败，请检查账号密码')
    }

  } catch (error) {
    // 错误处理：细分错误类型，精准提示
    console.error('❌ 登录失败详情：', error)
    if (error.name === 'ValidateError') {
      ElMessage.warning('请按要求填写表单信息')
    } else if (error.message.includes('Failed to fetch')) {
      ElMessage.error('无法连接后端服务，请检查：\n1. 后端是否启动\n2. 服务器端口是否开放\n3. 网络是否通畅')
    } else if (error.message.includes('timeout')) {
      ElMessage.error('接口请求超时，请检查网络或后端响应速度')
    } else {
      ElMessage.error(error.message || '登录失败，请重试')
    }
  } finally {
    // 步骤6：无论成功失败，关闭加载状态
    loading.value = false
  }
}
</script>

<style scoped>
/* 登录容器：全屏居中 + 响应式 padding */
.login-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background-color: #f5f7fa;
  padding: 20px;
  box-sizing: border-box;
}

/* 登录卡片：阴影 + 圆角 + 响应式宽度 */
.login-card {
  width: 100%;
  max-width: 420px;
  padding: 30px 25px;
  border-radius: 12px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  transition: box-shadow 0.3s ease;
  box-sizing: border-box;
}

.login-card:hover {
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.12);
}

/* 登录标题：居中 + 颜色 + 间距 */
.login-title {
  text-align: center;
  margin-bottom: 25px;
  color: #1989fa;
  font-size: 20px;
  font-weight: 600;
  margin-top: 0;
}

/* 密码图标：交互样式 */
.password-icon {
  cursor: pointer;
  color: #909399;
  font-size: 16px;
  transition: color 0.2s ease;
}

.password-icon:hover {
  color: #1989fa;
}

/* 加载图标：旋转动画 */
.loading-icon {
  margin-right: 6px;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

/* 表单操作区：间距优化 */
.form-actions {
  margin-top: 10px;
}

/* 登录按钮：宽度 + 高度 + 字体大小 */
.login-btn {
  width: 100%;
  height: 44px;
  font-size: 16px;
  margin-bottom: 12px;
}

/* 注册链接：居中 + 颜色 + 交互 */
.register-link {
  display: block;
  text-align: center;
  font-size: 14px;
  color: #1989fa;
  transition: color 0.2s ease;
  text-decoration: none;
}

.register-link:hover {
  color: #0d6efd;
  text-decoration: underline;
}

/* 小屏幕适配（手机端） */
@media (max-width: 480px) {
  .login-card {
    padding: 20px 15px;
  }
  
  .login-title {
    font-size: 18px;
    margin-bottom: 20px;
  }
  
  .el-form {
    labelWidth: 70px;
  }
  
  .login-btn {
    height: 40px;
    font-size: 15px;
  }
}
</style>