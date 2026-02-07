<template>
  <view class="auth-container">
    <!-- Back Button -->
    <view class="nav-back-minimal" @click="goBack">
      <text class="back-icon">&lt;</text>
    </view>
    <view class="auth-card">
      <view class="title-area">
        <text class="title">重置密码</text>
        <text class="subtitle">PASSWORD RESET</text>
      </view>

      <view class="form-area">
        <!-- Email -->
        <view class="input-group">
          <text class="label">邮箱</text>
          <input class="input" type="text" v-model="email" placeholder="输入已注册邮箱" />
        </view>

        <!-- Email Verification Code -->
        <view class="input-group">
          <text class="label">邮箱验证码</text>
          <view class="code-row">
            <input class="input code-input" type="text" v-model="code" placeholder="请输入验证码" />
            <view class="send-code-btn" @click="sendCode" :class="{ disabled: countdown > 0 }">
                <text class="send-code-text">{{ countdown > 0 ? `${countdown}秒` : '发送验证码' }}</text>
            </view>
          </view>
        </view>

        <!-- New Password -->
        <view class="input-group">
          <text class="label">新密码</text>
          <input class="input" type="password" v-model="newPassword" placeholder="输入新密码" />
        </view>

        <!-- Confirm Password -->
        <view class="input-group">
          <text class="label">确认密码</text>
          <input class="input" type="password" v-model="confirmPassword" placeholder="再次输入新密码" />
        </view>

        <!-- Submit Button -->
        <view class="submit-btn" @click="onReset">
          <text class="btn-text">重置密码</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import request from '@/common/request.js';

export default {
  data() {
    return {
      email: '',
      code: '',
      newPassword: '',
      confirmPassword: '',
      resetCodeId: '',
      countdown: 0
    };
  },
  methods: {
    goBack() {
      uni.navigateBack();
    },
    
    async sendCode() {
      if (this.countdown > 0) return;
      
      if (!this.email) {
        uni.showToast({ title: '请先输入邮箱', icon: 'none' });
        return;
      }
      
      try {
        uni.showLoading({ title: '发送中...' });
        
        const res = await request({
          url: '/auth/send_reset_code',
          method: 'POST',
          data: { email: this.email }
        });
        
        uni.hideLoading();
        
        if (res && res.data) {
          this.resetCodeId = res.data.reset_code_id;
          uni.showToast({ title: '验证码已发送', icon: 'success' });
          
          // 启动60秒倒计时
          this.countdown = 60;
          const timer = setInterval(() => {
            this.countdown--;
            if (this.countdown <= 0) {
              clearInterval(timer);
            }
          }, 1000);
        }
      } catch (e) {
        uni.hideLoading();
        console.error('Send reset code failed', e);
        uni.showToast({ title: e.msg || '发送失败', icon: 'none' });
      }
    },
    
    async onReset() {
      if (!this.email || !this.code || !this.newPassword || !this.confirmPassword) {
        uni.showToast({ title: '请填写完整信息', icon: 'none' });
        return;
      }
      
      if (this.newPassword !== this.confirmPassword) {
        uni.showToast({ title: '两次密码不一致', icon: 'none' });
        return;
      }
      
      if (this.newPassword.length < 4) {
        uni.showToast({ title: '密码至少4位', icon: 'none' });
        return;
      }
      
      try {
        uni.showLoading({ title: '重置中...' });
        
        const res = await request({
          url: '/auth/reset_password',
          method: 'POST',
          data: {
            email: this.email,
            reset_code_id: this.resetCodeId,
            code: this.code,
            new_password: this.newPassword
          }
        });
        
        uni.hideLoading();
        
        if (res) {
          uni.showToast({ 
            title: '密码重置成功', 
            icon: 'success',
            duration: 2000
          });
          
          setTimeout(() => {
            uni.navigateBack();
          }, 2000);
        }
      } catch (e) {
        uni.hideLoading();
        console.error('Reset password failed', e);
        uni.showToast({ title: e.msg || '重置失败', icon: 'none' });
      }
    }
  }
};
</script>

<style lang="scss" scoped>
// 完全复制auth.vue的样式
.auth-container {
  min-height: 100vh;
  background: #f8fafc;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.auth-card {
  width: 100%;
  max-width: 400px;
  background: #ffffff;
  border-radius: 24px;
  padding: 30px;
  box-shadow: 0 10px 40px rgba(0,0,0,0.08);
}

.title-area {
  margin-bottom: 30px;
  text-align: center;
  .title {
    font-size: 24px;
    font-weight: 900;
    color: #333;
    display: block;
    margin-bottom: 5px;
  }
  .subtitle {
    font-size: 12px;
    color: #999;
    letter-spacing: 1px;
    font-family: 'Courier New', monospace;
  }
}

.nav-back-minimal {
  position: absolute;
  top: 20px;
  left: 20px;
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  .back-icon {
    font-size: 24px;
    font-family: 'Courier New', monospace;
    color: #333;
    font-weight: 900;
  }
}

.form-area {
  // Container for form elements
}

.input-group {
  margin-bottom: 20px;
  .label {
    font-size: 12px;
    font-weight: bold;
    color: #333;
    opacity: 0.5;
    margin-bottom: 8px;
    display: block;
    letter-spacing: 1px;
  }
  .input {
    width: 100%;
    height: 50px;
    background: #f1f5f9;
    border-radius: 12px;
    padding: 0 15px;
    font-size: 16px;
    font-weight: bold;
    color: #333;
    box-sizing: border-box;
  }
}

.code-row {
  display: flex;
  gap: 10px;
  align-items: center;
}
.code-input {
  flex: 1;
}
.send-code-btn {
    width: 120px;
    height: 50px;
    background: #4f46e5;
    color: #fff;
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
    transition: all 0.2s;
    
    &:active {
      transform: scale(0.98);
    }
    
    &.disabled {
      background: #a0aec0;
      cursor: not-allowed;
      opacity: 0.6;
    }
    
    .send-code-text {
      font-size: 13px;
      font-weight: bold;
      white-space: nowrap;
    }
}

.submit-btn {
  background: #4f46e5;
  padding: 14px;
  border-radius: 16px;
  text-align: center;
  margin-top: 10px;
  box-shadow: 0 4px 14px rgba(79, 70, 229, 0.3);
  cursor: pointer;
  transition: all 0.2s;
  
  &:active {
    transform: scale(0.98);
  }
  
  .btn-text {
    font-size: 18px;
    color: #fff;
    font-weight: bold;
  }
}
</style>
