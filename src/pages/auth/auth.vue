<template>
  <view class="auth-container">
    <!-- Back Button -->
    <view class="nav-back-minimal" @click="goBack">
      <text class="back-icon">&lt;</text>
    </view>
    <view class="auth-card">
      <view class="title-area">
        <text class="title">{{ isLogin ? '欢迎回来' : '加入舰队' }}</text>
        <text class="subtitle">{{ isLogin ? '登录以继续' : '创建账号' }}</text>
      </view>

      <view class="form-area">
        <!-- Email -->
        <view class="input-group">
          <text class="label">邮箱</text>
          <input class="input" type="text" v-model="email" placeholder="pilot@example.com" />
        </view>

        <!-- Username (Register Only) -->
        <view class="input-group" v-if="!isLogin">
          <text class="label">用户名</text>
          <input class="input" type="text" v-model="username" placeholder="输入用户名" />
        </view>

        <!-- Password -->
        <view class="input-group">
          <text class="label">密码</text>
          <input class="input" type="password" v-model="password" placeholder="••••••••" />
        </view>

        <!-- Email Verification Code (Register Only) -->
        <view class="input-group" v-if="!isLogin">
          <text class="label">邮箱验证码</text>
          <view class="code-row">
            <input class="input code-input" type="text" v-model="captchaAnswer" placeholder="请输入验证码" />
            <view class="send-code-btn" @click="sendCode" :class="{ disabled: countdown > 0 }">
                <text class="send-code-text">{{ countdown > 0 ? `${countdown}秒` : '发送验证码' }}</text>
            </view>
          </view>
        </view>


        <!-- Submit Button -->
        <view class="submit-btn" @click="onSubmit">
          <text class="btn-text">{{ isLogin ? '登录' : '注册' }}</text>
        </view>

        <!-- Forgot Password Link (Login Only) -->
        <view class="forgot-password-link" v-if="isLogin" @click="goToResetPassword">
          <text class="forgot-text">忘记密码？</text>
        </view>

        <!-- Toggle Mode -->
        <view class="toggle-row" @click="toggleMode">
          <text class="toggle-text">
            {{ isLogin ? "还没有账号? 注册 " : "已有账号? 登录" }}
          </text>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import request from '@/common/request.js';
import DB from '@/common/db.js';

export default {
  data() {
    return {
      isLogin: true, // true=Login, false=Register
      email: '',
      username: '',  // 用户名
      password: '',
      captchaAnswer: '',
      captchaId: '',
      countdown: 0  // 倒计时秒数
    };
  },
  onLoad() {
    // 如果用户已离线编辑过用户名，预填充
    const savedNickname = uni.getStorageSync('user_nickname');
    if (savedNickname && !savedNickname.startsWith('Pilot_')) {
      // 如果昵称不是默认的 Pilot_ 开头，说明用户自定义过
      this.username = savedNickname;
    }
  },
  methods: {
    goBack() {
      const pages = getCurrentPages();
      if (pages.length > 1) {
        uni.navigateBack();
      } else {
        uni.reLaunch({ url: '/pages/index/index' });
      }
    },
    toggleMode() {
      this.isLogin = !this.isLogin;
      this.password = '';
      this.captchaAnswer = '';
      this.captchaId = '';
    },

    goToResetPassword() {
      uni.navigateTo({ url: '/pages/auth/reset-password' });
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
          url: '/auth/send_code',
          method: 'POST',
          data: { email: this.email },
          silent: true // 禁止request.js自动弹出Toast，完全由这里控制
        });
        
        uni.hideLoading();
        
        if (res && res.data) {
          this.captchaId = res.data.captcha_id;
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
        console.error('Send code failed', e);
        
        // 优先显示后端返回的错误信息
        // 注意：request.js reject的是 Error 对象，信息在 message 属性中
        const errorMsg = e.message || e.msg || e.errMsg || '发送失败，请重试';
        
        // 如果是邮箱已注册的错误，使用模态框提示，确保用户看得到
        if (errorMsg.includes('已注册') || errorMsg.includes('重复')) {
            uni.showModal({
                title: '提示',
                content: errorMsg,
                showCancel: false,
                confirmText: '去登录',
                success: (res) => {
                    if (res.confirm) {
                        this.toggleMode(); // 切换到登录模式
                    }
                }
            });
        } else {
            uni.showToast({ title: errorMsg, icon: 'none', duration: 3000 });
        }
      }
    },

    async onSubmit() {
      if (!this.email || !this.password) {
        uni.showToast({ title: 'Missing fields', icon: 'none' });
        return;
      }

      if (!this.isLogin && !this.captchaAnswer) {
        uni.showToast({ title: 'Enter Captcha', icon: 'none' });
        return;
      }

      try {
        const url = this.isLogin ? '/auth/login' : '/auth/register';
        const payload = {
            email: this.email,
            password: this.password
        };
        
        if (!this.isLogin) {
            payload.captcha_id = this.captchaId;
            payload.answer = this.captchaAnswer;
            // 如果用户填写了用户名，则发送；否则后端会使用默认生成的昵称
            if (this.username) {
              payload.nickname = this.username;
            }
        }

        const res = await request({
          url: url,
          method: 'POST',
          data: payload
        });
        
        console.log('Login Response:', res);

        // 注册或登录成功处理
        if (res) {
             // 注册或登录成功处理
             const data = res.data || {};
             const innerData = data.data || {};
             
             const token = data.token || res.token || data.access_token || innerData.token;
             const userId = data.user_id || res.user_id || innerData.user_id;

             // Allow login if Token exists OR UserID exists (relaxed mode)
             if (token || userId) {
                 // 登录成功
                 if (token) uni.setStorageSync('auth_token', token);
                 if (userId) uni.setStorageSync('sage_user_id', userId);
                 
                 const email = data.email || innerData.email || this.email;
                 if (email) uni.setStorageSync('sage_user_email', email);

                 const nickname = data.nickname || innerData.nickname;
                 if (nickname) uni.setStorageSync('sage_user_nickname', nickname);


                 uni.showToast({ title: 'Welcome', icon: 'success' });
                 
                 // 区分：注册 vs 登录
                 if (!this.isLogin) {
                      // ====== 注册场景 ======
                      // 将本地游客记录 (user_id=0) 绑定到新账号
                      console.log('Register: Claiming guest logs...');
                      await DB.claimGuestLogs(userId);
                      
                      // 触发上传，将刚绑定的记录同步到云端
                      setTimeout(() => {
                           DB.syncData();
                      }, 1000);
                 } else {
                      // ====== 登录场景 ======
                      // DO NOT claim guest logs. Keep them separate.
                      // 只拉取云端数据
                      try {
                         console.log('Login: Pulling user logs...');
                         const deviceId = DB.getOrCreateDeviceId();
                         
                         // Fetch Logs API
                         const logsRes = await request({
                             url: '/log/list',
                             method: 'GET',
                             data: { user_id: userId, device_id: deviceId }
                         });
                         
                         if (logsRes && logsRes.data && Array.isArray(logsRes.data)) {
                             console.log(`Login: Found ${logsRes.data.length} logs, saving...`);
                             
                             for (const log of logsRes.data) {
                                 // Fix Start Time logic as before
                                 let rawTime = log.start_time || log.startTime || log.created_at || log.createdAt;
                                 let finalTime = 0;
                                 if (typeof rawTime === 'number') {
                                     finalTime = rawTime;
                                 } else if (typeof rawTime === 'string') {
                                     const safeStr = rawTime.replace(/-/g, '/');
                                     finalTime = new Date(safeStr).getTime();
                                 }
                                 if (!finalTime || isNaN(finalTime) || finalTime < 1577836800000) {
                                     finalTime = Date.now(); 
                                 }
    
                                 await DB.saveLog({
                                     id: log.uuid,
                                     ...log,
                                     startTime: finalTime
                                 });
                                 await DB._markSynced(log.uuid);
                             }
                         }
                      } catch (syncErr) {
                          console.error('Login Pull Failed', syncErr);
                      }
                 }
                 
                 // 通用：跳转回主页
                 setTimeout(() => uni.reLaunch({ url: '/pages/index/index' }), 300);
             } else if (!this.isLogin) {
                 // 注册成功但没有 Token (自动登录逻辑)
                 uni.showToast({ title: 'Registered! Logging in...', icon: 'none' });
                 await this.autoLogin();
             } else {
                 uni.showToast({ title: 'Login failed: No user info', icon: 'none' });
             }
        }

      } catch (e) {
        console.error('Auth failed', e);
        // Refresh Captcha on error
        if (!this.isLogin) this.loadCaptcha();
      }
    },
    
    async autoLogin() {
        try {
            console.log('AutoLogin: Starting...');
            const res = await request({
                url: '/auth/login',
                method: 'POST',
                data: { email: this.email, password: this.password }
            });
            console.log('AutoLogin: Response RAW', JSON.stringify(res));
            
            // Normalize data structure
            const data = res.data || res; 
            const innerData = data.data || {};
            
            // Support 'token', 'access_token', or nested 'data.token'
            const token = data.token || res.token || data.access_token || innerData.token;
            // Fallback: If no token but we have user_id and code=0 (or code is missing which implies success from request.js)
            const userId = data.user_id || res.user_id || innerData.user_id;
            
            // Check code on 'res' (the full response), not 'data' (which might be the inner object)
            // also allow if userId exists and we are here (since request.js handles error codes)
            const isSuccess = (res.code === 0 || res.code === '0' || typeof res.code === 'undefined');

            if (token || (userId && isSuccess)) {
                 console.log(`AutoLogin: Success (Token: ${!!token}, UserID: ${userId})`);
                 
                 if (token) uni.setStorageSync('auth_token', token);
                 if (userId) uni.setStorageSync('sage_user_id', userId);
                 
                 if (email) uni.setStorageSync('sage_user_email', email);
                 
                 const nickname = data.nickname || innerData.nickname;
                 if (nickname) uni.setStorageSync('sage_user_nickname', nickname);

                 uni.showToast({ title: 'Login Success', icon: 'success' });
                 
                 setTimeout(() => {
                     console.log('AutoLogin: Navigating to index...');
                     uni.reLaunch({
                        url: '/pages/index/index',
                        fail: (err) => console.error('Nav failed', err)
                     });
                 }, 300);
            } else {
                console.warn('AutoLogin: No token/user_id inside:', JSON.stringify(res));
                uni.showModal({
                    title: 'Login Debug',
                    content: 'Login failed. Missing token/user_id.\nResponse:\n' + JSON.stringify(res).substring(0, 400),
                    showCancel: false
                });
                throw new Error('No token/user_id returned');
            }
        } catch(e) {
            console.error('AutoLogin Failed', e);
            uni.showToast({ title: 'Login failed manually', icon: 'none' });
            this.toggleMode(); // Switch to login mode
        }
    }
  }
};
</script>

<style lang="scss" scoped>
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
    font-size: 14px;
    color: #999;
  }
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
    box-sizing: border-box; /* Fix input width overflow */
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
  height: 55px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 30px;
  box-shadow: 0 4px 15px rgba(79, 70, 229, 0.3);
  
  &:active {
    transform: scale(0.98);
  }

  .btn-text {
    color: #fff;
    font-size: 16px;
    font-weight: 900;
    letter-spacing: 1px;
  }
}

.forgot-password-link {
  margin-top: 20px;
  text-align: center;
  padding: 10px;
  cursor: pointer;
  
  .forgot-text {
    font-size: 14px;
    color: #4f46e5;
    text-decoration: underline;
    font-weight: 500;
  }
}

.toggle-row {
  margin-top: 20px;
  text-align: center;
  padding: 10px;
  .toggle-text {
    font-size: 13px;
    color: #666;
    font-weight: 500;
  }
}

.nav-back-minimal {
  position: absolute; top: 50px; left: 20px; z-index: 100;
  width: 40px; height: 40px;
  display: flex; align-items: center; justify-content: center;
}
.nav-back-minimal:active { opacity: 0.7; transform: scale(0.9); }
.back-icon { font-size: 40px; font-weight: 300; line-height: 1; font-family: monospace; color: #333; }
</style>
