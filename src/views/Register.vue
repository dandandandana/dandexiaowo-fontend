<template>
  <div class="register-container">
    <el-card class="register-card" shadow="hover">
      <h2 class="register-title">志丹的小窝 - 注册</h2>
      
      <!-- 注册表单：labelWidth 驼峰命名，适配 Element Plus -->
      <el-form 
        :model="registerForm" 
        :rules="registerRules" 
        ref="registerFormRef" 
        labelWidth="80px"
        size="medium"
      >
        <!-- 邮箱输入框 -->
        <el-form-item label="邮箱" prop="email">
          <el-input 
            v-model="registerForm.email" 
            placeholder="请输入注册邮箱" 
            prefix="📧"
            clearable
            @blur="validateEmail"
          ></el-input>
        </el-form-item>

        <!-- 昵称输入框（可选） -->
        <el-form-item label="昵称" prop="nickname">
          <el-input 
            v-model="registerForm.nickname" 
            placeholder="请输入昵称（可选，默认邮箱前缀）" 
            prefix="👤"
            clearable
          ></el-input>
        </el-form-item>

        <!-- 密码输入框 -->
        <el-form-item label="密码" prop="password">
          <el-input 
            v-model="registerForm.password" 
            :type="showPassword ? 'text' : 'password'" 
            placeholder="请输入密码（6-20位）" 
            prefix="🔒"
            clearable
          >
            <template #suffix>
              <el-icon @click="showPassword = !showPassword" class="password-icon">
                <EyeIcon v-if="showPassword" />
                <EyeOffIcon v-else />
              </el-icon>
            </template>
          </el-input>
        </el-form-item>

        <!-- 验证码输入框 + 发送按钮 -->
        <el-form-item label="验证码" prop="code">
          <el-row :gutter="10">
            <el-col :span="14">
              <el-input 
                v-model="registerForm.code" 
                placeholder="请输入6位验证码" 
                prefix="📩"
                clearable
                maxlength="6"
                show-word-limit
              ></el-input>
            </el-col>
            <el-col :span="10">
              <el-button 
                type="text" 
                @click="sendCode" 
                :disabled="countdown > 0 || !registerForm.email"
                class="code-btn"
                :class="{ disabled: countdown > 0 }"
              >
                {{ countdown > 0 ? `${countdown}秒后重新发送` : '获取验证码' }}
              </el-button>
            </el-col>
          </el-row>
        </el-form-item>

        <!-- 注册按钮 + 登录跳转 -->
        <el-form-item class="form-actions">
          <el-button 
            type="primary" 
            @click="handleRegister" 
            class="register-btn"
            :loading="loading"
            :disabled="loading"
          >
            <el-icon v-if="loading" class="loading-icon"><Loading /></el-icon>
            注册
          </el-button>
          
          <el-link type="primary" @click="goToLogin" class="login-link">
            已有账号？去登录
          </el-link>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { onUnmounted } from 'vue'
// 1. 导入核心依赖（全 ES 模块，兼容 Vite）
import { ref, unref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'

import { sendRegisterCode, userRegister } from '../service/api' // 注册相关接口

// 2. 初始化核心实例
const router = useRouter()
const registerFormRef = ref(null) // 表单引用
const loading = ref(false) // 注册按钮加载状态
const countdown = ref(0) // 验证码倒计时（60秒）
const showPassword = ref(false) // 密码显示/隐藏开关
let codeTimer = null // 验证码倒计时定时器（避免内存泄漏）

// 3. 注册表单数据（与后端 RegisterRequest 字段完全对齐）
const registerForm = ref({
  email: '', // 注册邮箱（必填）
  nickname: '', // 昵称（可选）
  password: '', // 密码（必填）
  code: '' // 验证码（必填）
})

// 4. 表单校验规则（与后端校验逻辑完全一致）
const registerRules = ref({
  email: [
    { required: true, message: '邮箱不能为空', trigger: 'blur' },
    { type: 'email', message: '请输入正确的邮箱格式（如：xxx@xxx.com）', trigger: 'blur' },
    { max: 50, message: '邮箱长度不能超过50位', trigger: 'blur' }
  ],
  nickname: [
    { max: 20, message: '昵称长度不能超过20位', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '密码不能为空', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度必须为6-20位', trigger: 'blur' },
    { pattern: /^[\w@#$%^&*()_+-=]{6,20}$/, message: '密码仅支持字母、数字和特殊字符（@#$%^&*等）', trigger: 'blur' }
  ],
  code: [
    { required: true, message: '验证码不能为空', trigger: 'blur' },
    { min: 6, max: 6, message: '验证码必须为6位', trigger: 'blur' },
    { pattern: /^\d{6}$/, message: '验证码仅支持数字', trigger: 'blur' }
  ]
})

// 5. 辅助方法：单独校验邮箱格式（优化用户体验）
const validateEmail = () => {
  const email = unref(registerForm).email
  if (email && !/^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+$/.test(email)) {
    ElMessage.warning('请输入正确的邮箱格式（如：xxx@xxx.com）')
  }
}

// 6. 核心方法：发送注册验证码
const sendCode = async () => {
  const email = unref(registerForm).email

  // 前置校验：邮箱格式
  if (!email) {
    ElMessage.warning('请先输入邮箱')
    return
  }
  if (!/^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+$/.test(email)) {
    ElMessage.warning('请输入正确的邮箱格式')
    return
  }

  try {
    // 调用发送验证码接口（后端异步处理，延长超时容错）
    await sendRegisterCode(email)
    
    // 提示用户（即使超时，也可能已发送）
    ElMessage.success('验证码已发送至邮箱，请注意查收（若未收到请检查垃圾邮件）')
    
    // 启动60秒倒计时（防止频繁发送）
    countdown.value = 60
    codeTimer = setInterval(() => {
      countdown.value--
      if (countdown.value <= 0) {
        clearInterval(codeTimer) // 倒计时结束，清除定时器
        codeTimer = null
      }
    }, 1000)

  } catch (error) {
    console.error('发送验证码异常：', error)
    // 关键优化：区分超时和真实失败
    if (error.message.includes('timeout')) {
      ElMessage.warning('验证码发送可能已成功，请查收邮箱（网络延迟导致前端超时）')
      // 超时也启动倒计时，避免重复发送
      countdown.value = 60
      codeTimer = setInterval(() => {
        countdown.value--
        if (countdown.value <= 0) {
          clearInterval(codeTimer)
          codeTimer = null
        }
      }, 1000)
    } else if (error.message.includes('Failed to fetch')) {
      ElMessage.error('无法连接后端，请检查网络或服务器状态')
    } else {
      ElMessage.error(error.message || '发送验证码失败，请重试')
    }
  }
}

// 7. 核心方法：处理注册逻辑
const handleRegister = async () => {
  // 防止重复点击
  if (unref(loading)) return

  try {
    // 步骤1：表单校验（严格模式）
    await unref(registerFormRef).validate()
    console.log('✅ 表单校验通过，注册参数：', unref(registerForm))

    // 步骤2：开启加载状态
    loading.value = true

    // 步骤3：调用注册接口
    await userRegister(unref(registerForm))
    console.log('✅ 注册成功')

    // 步骤4：提示并跳转登录页
    ElMessage.success('注册成功！即将跳转到登录页 🎉')
    setTimeout(() => {
      router.push('/login').catch(err => {
        console.error('跳转登录页失败：', err)
        ElMessage.error('跳转登录页失败，请手动前往登录')
      })
    }, 1500)

  } catch (error) {
    console.error('❌ 注册失败详情：', error)
    // 错误分类提示
    if (error.name === 'ValidateError') {
      ElMessage.warning('请按要求填写表单信息')
    } else if (error.message.includes('验证码错误')) {
      ElMessage.error('验证码错误，请重新输入')
    } else if (error.message.includes('邮箱已注册')) {
      ElMessage.error('该邮箱已注册，请直接登录或更换邮箱')
    } else if (error.message.includes('Failed to fetch')) {
      ElMessage.error('无法连接后端，请检查网络或服务器状态')
    } else {
      ElMessage.error(error.message || '注册失败，请重试')
    }
  } finally {
    // 步骤5：关闭加载状态
    loading.value = false
  }
}

// 8. 辅助方法：跳转到登录页
const goToLogin = () => {
  router.push('/login').catch(err => {
    console.error('跳转登录页失败：', err)
    ElMessage.error('跳转登录页失败，请刷新页面重试')
  })
}

// 9. 生命周期钩子：组件卸载时清除定时器（避免内存泄漏）
onUnmounted(() => {
  if (codeTimer) {
    clearInterval(codeTimer)
  }
})
</script>

<style scoped>
/* 注册容器：全屏居中 + 响应式适配 */
.register-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background-color: #f5f7fa;
  padding: 20px;
  box-sizing: border-box;
}

/* 注册卡片：阴影 + 圆角 + 间距 */
.register-card {
  width: 100%;
  max-width: 420px;
  padding: 30px 25px;
  border-radius: 12px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  transition: box-shadow 0.3s ease;
  box-sizing: border-box;
}

.register-card:hover {
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.12);
}

/* 注册标题：居中 + 颜色 + 间距 */
.register-title {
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

/* 注册按钮：宽度 + 样式 */
.register-btn {
  width: 100%;
  height: 44px;
  font-size: 16px;
  margin-bottom: 12px;
}

/* 登录链接：居中 + 样式 */
.login-link {
  display: block;
  text-align: center;
  font-size: 14px;
  color: #1989fa;
  transition: color 0.2s ease;
  text-decoration: none;
}

.login-link:hover {
  color: #0d6efd;
  text-decoration: underline;
}

/* 验证码按钮：样式优化 */
.code-btn {
  color: #1989fa;
  font-size: 14px;
  width: 100%;
  justify-content: center;
}

.code-btn.disabled {
  color: #c0c4cc;
  cursor: not-allowed;
}

/* 小屏幕适配（手机端） */
@media (max-width: 480px) {
  .register-card {
    padding: 20px 15px;
  }
  
  .register-title {
    font-size: 18px;
    margin-bottom: 20px;
  }
  
  .el-form {
    labelWidth: 70px;
  }
  
  .register-btn {
    height: 40px;
    font-size: 15px;
  }
  
  .code-btn {
    font-size: 13px;
  }
}
</style>