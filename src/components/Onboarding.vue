<template>
    <view class="onboard-container" :class="mode" @touchmove.stop.prevent>
      
      <view class="progress-bar-fixed">
        <view class="progress-track">
          <view class="progress-fill" :style="{ width: ((step + 1) / steps.length) * 100 + '%' }"></view>
        </view>
      </view>
  
      <view class="content-area full-screen">
        
        <view v-if="step === 0" class="step-wrapper center-aligned">
          <view class="hero-icon" :class="mode">
            <text class="emoji">{{ mode === 'AVIATION' ? '🛫' : '✨' }}</text>
          </view>
          <text class="hero-title">{{ mode === 'AVIATION' ? '准备起飞' : '开启旅程' }}</text>
          <text class="hero-desc">{{ mode === 'AVIATION' ? '只需几步，建立你的飞行档案' : '只需几步，定制你的专属世界' }}</text>
        </view>
  
        <view v-else-if="step === 1" class="step-wrapper">
          <text class="step-title">身份识别</text>
          <text class="step-subtitle">完善你的基础档案</text>
          
          <view class="form-group">
            <text class="label-text">代号 / 昵称</text>
            <input 
              class="modern-input" 
              :class="mode" 
              v-model="profile.username" 
              placeholder="怎么称呼你？"
              placeholder-class="modern-placeholder"
              :adjust-position="true"
            />
          </view>
  
          <view class="form-group" style="margin-top: 30px;">
             <text class="label-text">年龄 (选填)</text>
             <input 
               class="modern-input" 
               :class="mode" 
               type="number"
               v-model="profile.age" 
               placeholder="输入年龄"
               placeholder-class="modern-placeholder"
             />
           </view>
  
          <view class="form-group" style="margin-top: 40px;">
            <text class="label-text">性别 (保密可不选)</text>
            <view class="gender-select-row">
              <view 
                v-for="(g, idx) in genderOptions" 
                :key="idx"
                class="gender-chip" 
                :class="[mode, { active: genderIndex === idx }]"
                @click="onGenderSelect(idx)"
              >
                {{ g }}
              </view>
            </view>
          </view>
        </view>
  
        <view v-else-if="step === 2" class="step-wrapper">
          <text class="step-title">人格矩阵</text>
          <text class="step-subtitle">选择你的 MBTI 类型 (选填)</text>
  
          <view class="mbti-grid">
            <view 
              v-for="(m, index) in mbtiOptions.slice(0, 16)" 
              :key="index"
              class="mbti-cell"
              :class="[{ active: mbtiIndex === index }]"
              :style="{ backgroundColor: mbtiColors[index] }"
              @click="onMBTISelect(index)"
            >
              <text class="mbti-text">{{ m }}</text>
            </view>
          </view>
        </view>
  
        <view v-else-if="step === 3" class="step-wrapper">
          <text class="step-title">创建账号</text>
          <text class="step-subtitle">邮箱验证以保护你的档案</text>
          
          <view class="form-group" style="margin-top: 30px;">
            <text class="label-text">邮箱</text>
            <input 
              class="modern-input" 
              :class="mode" 
              v-model="account.email" 
              placeholder="name@example.com"
              placeholder-class="modern-placeholder"
            />
          </view>
          
          <view class="form-group">
            <text class="label-text">密码</text>
            <input 
              class="modern-input" 
              :class="mode" 
              type="password"
              v-model="account.password" 
              placeholder="••••••••"
              placeholder-class="modern-placeholder"
            />
          </view>

          <view class="form-group">
            <text class="label-text">邮箱验证码</text>
            <view class="code-row">
                <input 
                  class="modern-input code-input" 
                  :class="mode" 
                  v-model="account.captchaAnswer" 
                  placeholder="请输入验证码"
                  placeholder-class="modern-placeholder"
                />
                <view class="send-code-btn" @tap="sendCode" :class="{ disabled: countdown > 0 }">
                    <text class="send-code-text">{{ countdown > 0 ? `${countdown}秒` : '发送验证码' }}</text>
                </view>
            </view>
          </view>
        </view>
  
        <view v-else class="step-wrapper center-aligned">
          <view class="success-icon" :class="mode">
            <text>✓</text>
          </view>
          <text class="hero-title">{{ mode === 'AVIATION' ? '一切就绪' : '准备完成' }}</text>
          <text class="hero-desc">{{ mode === 'AVIATION' ? '祝你飞行愉快' : '愿你旅途精彩' }}</text>
        </view>
  
      </view>
  
      <view class="floating-footer">
        
        <view class="footer-left">
          <view class="btn-icon-back" @click="prev" v-if="step > 0 && step < steps.length - 1">
            <text class="arrow-icon">←</text>
          </view>
          <view class="btn-text-skip" @click="skip" v-if="step === 1 || step === 2">
            跳过
          </view>
        </view>
  
        <view class="btn-next-fab" :class="[mode, { disabled: !canProceed }]" @click="next">
          <text class="fab-text">{{ getBtnText() }}</text>
          <text class="fab-arrow">→</text>
        </view>
      </view>
  
    </view>
  </template>
  
<script>
import DB from '@/common/db.js';
import request from '@/common/request.js';

export default {
  props: ['mode'],
  data() {
    return {
      step: 0,
      steps: [0, 1, 2, 3, 4],
      genderOptions: ['男', '女', '其他'],
      mbtiOptions: ['INTJ','INTP','ENTJ','ENTP','INFJ','INFP','ENFJ','ENFP','ISTJ','ISFJ','ESTJ','ESFJ','ISTP','ISFP','ESTP','ESFP','未设置'],
      // 16色矩阵
      mbtiColors: [
        '#A78BFA', '#818CF8', '#60A5FA', '#34D399', 
        '#F472B6', '#FB7185', '#F87171', '#FBBF24',
        '#3B82F6', '#6366F1', '#8B5CF8', '#EC4899',
        '#10B981', '#059669', '#F59E0B', '#D97706'
      ],
      genderIndex: -1,
      mbtiIndex: -1,
      profile: { username: '', gender: '', age: '', mbti: '' },
      account: { email: '', password: '', captchaAnswer: '' },
      captchaId: '',
      countdown: 0,
      isAnimating: false
    };
  },
  computed: {
    canProceed() {
      if (this.step === 1) return this.profile.username.trim().length > 0;
      if (this.step === 3) return this.account.email && this.account.password && this.account.captchaAnswer;
      return true;
    }
  },
  watch: {
    step(newStep) {
        // Email verification code is sent manually by clicking the button
        // No automatic loading needed
    }
  },
  methods: {
    async sendCode() {
      if (this.countdown > 0) return;
      
      if (!this.account.email) {
        uni.showToast({ title: '请先输入邮箱', icon: 'none' });
        return;
      }
      
      try {
        uni.showLoading({ title: '发送中...' });
        
        const res = await request({
          url: '/auth/send_code',
          method: 'POST',
          data: { email: this.account.email },
          silent: true
        });
        
        uni.hideLoading();
        
        if (res && res.data) {
          this.captchaId = res.data.captcha_id;
          uni.showToast({ title: '验证码已发送到邮箱', icon: 'success', duration: 2000 });
          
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
        
        const errorMsg = e.message || e.msg || e.errMsg || '发送失败，请重试';
        
        if (errorMsg.includes('已注册') || errorMsg.includes('重复')) {
            uni.showModal({
                title: '提示',
                content: errorMsg + ' 请直接登录或使用其他邮箱注册。',
                showCancel: false,
                confirmText: '我知道了'
            });
        } else {
            uni.showToast({ title: errorMsg, icon: 'none', duration: 3000 });
        }
      }
    },
    getBtnText() {
      if (this.step === 0) return '开始';
      if (this.step === 3) return '注册';
      if (this.step === this.steps.length - 1) return '进入';
      return '下一步';
    },
    onGenderSelect(index) {
      this.genderIndex = index;
      this.profile.gender = this.genderOptions[index];
    },
    onMBTISelect(index) {
      // 允许反选（再次点击取消）
      if (this.mbtiIndex === index) {
          this.mbtiIndex = -1;
          this.profile.mbti = '';
      } else {
          this.mbtiIndex = index;
          this.profile.mbti = this.mbtiOptions[index];
          // uni.vibrateShort(); // Disabled - causes -1401 on H5/Android
      }
    },
    prev() {
      if (this.isAnimating) return;
      if (this.step > 0) {
        // uni.vibrateShort(); // Disabled - causes -1401 on H5/Android
        this.step--;
      }
    },
    next() {
      if (!this.canProceed) {
        // uni.vibrateShort(); // Disabled - causes -1401 on H5/Android
        return;
      }
      if (this.isAnimating) return;
      
      // Submit registration at step 3
      if (this.step === 3) {
          this.handleRegister();
          return;
      }

      if (this.step < this.steps.length - 1) {
        this.isAnimating = true;
        this.step++;
        setTimeout(() => { this.isAnimating = false; }, 600);
      } else {
        this.finish();
      }
    },
    skip() {
      this.finish();
    },
    async handleRegister() {
       if (!this.account.email || !this.account.password || !this.account.captchaAnswer) return;
       
       uni.showLoading({ title: 'Registering...' });
       try {
           // 1. Register Account
           const regRes = await request({
               url: '/auth/register',
               method: 'POST',
               data: {
                   email: this.account.email,
                   password: this.account.password,
                   captcha_id: this.captchaId,
                   answer: this.account.captchaAnswer
               }
           });
           
           if (regRes && regRes.data) {
               const { user_id, email, nickname, created_at } = regRes.data;
               
               // Critical: Save User ID immediately
               if (user_id) uni.setStorageSync('sage_user_id', user_id);
               if (created_at) uni.setStorageSync('sage_user_created_at', created_at);
               // Save server nickname
               if (nickname) uni.setStorageSync('sage_user_nickname', nickname);
               
               // Save local profile input as fallback
               uni.setStorageSync('user_profile', this.profile);
               
               // Try to auto-login to get token
               try {
                   const loginRes = await request({
                       url: '/auth/login',
                       method: 'POST',
                       data: { email: this.account.email, password: this.account.password }
                   });
                   if (loginRes && loginRes.data && loginRes.data.token) {
                       uni.setStorageSync('auth_token', loginRes.data.token);
                       uni.setStorageSync('sage_user_id', loginRes.data.user_id);
                   }
               } catch(loginErr) {
                   console.warn('Auto-login failed after register', loginErr);
               }

               // 保存注册时间
               const createdAt = regRes.data.created_at; // Use regRes.data for created_at
               if (createdAt) {
                   uni.setStorageSync('sage_user_created_at', createdAt);
               }


               // 认领游客日志 (Best effort)
               try {
                   await DB.claimGuestLogs(user_id);
               } catch(logErr) {
                   console.error('Claim logs failed:', logErr);
               }

               uni.showToast({ title: '注册成功', icon: 'success' });
               
               // Mark onboarding as done!
               uni.setStorageSync('onboard_done', true);
               
               // Close immediately after small delay
               setTimeout(() => {
                   DB.syncData();
                   this.$emit('done');
               }, 500);
           }
           
           uni.hideLoading();
       } catch (e) {
           uni.hideLoading();
           console.error('Registration Error', e);
           uni.showToast({ title: '注册异常: ' + (e.message || '未知'), icon: 'none' });
           // In case of error but we partly succeeded? No, keep open.
       }
    },
    async finish() {
      console.log('Onboarding: finish called');
      if (this.genderIndex === -1) this.profile.gender = '保密';
      if (this.mbtiIndex === -1) this.profile.mbti = '未设置';

      try {
        // 1. 保存本地配置
        uni.setStorageSync('user_profile', this.profile);
        uni.setStorageSync('user_account', this.account);
        uni.setStorageSync('onboard_done', true);
        console.log('Onboarding: local data saved');
        
        // 2. Sync Profile (If logged in)
        // 注意：后端登录接口不返回 token，用 sage_user_id 判断是否已登录
        const userId = uni.getStorageSync('sage_user_id');
        if (userId) {
             await request({
               url: '/user/update',
               method: 'POST',
               // 后端 UpdateUser 期望 Authorization: Bearer <user_id>（纯数字）
               header: { 'Authorization': `Bearer ${userId}` },
               data: {
                   gender: this.profile.gender,
                   age: this.profile.age,
                   mbti: this.profile.mbti,
                   nickname: this.profile.username
               }
             });
             // 同步本地存储的昵称
             if (this.profile.username) {
               uni.setStorageSync('sage_user_nickname', this.profile.username);
             }
             console.log('Onboarding: profile synced to server');
        } else {
          console.warn('Onboarding: no user_id, skip server profile sync');
        }

      } catch(e) {
        console.error('Onboarding Finish Error:', e);
      }
      
      this.$emit('done');
    }

  }
};
</script>

<style scoped>
/* Email Verification Code Styles */
.code-row {
    display: flex;
    align-items: center;
    gap: 12px;
}
.code-input {
    flex: 1;
}
.send-code-btn {
    padding: 12px 24px;
    background: var(--theme-color);
    color: #fff;
    border-radius: 12px;
    font-size: 14px;
    font-weight: 600;
    white-space: nowrap;
    transition: all 0.3s;
    box-shadow: 0 4px 12px rgba(37, 99, 235, 0.2);
}
.send-code-btn.disabled {
    background: #E5E7EB;
    color: #9CA3AF;
    box-shadow: none;
    cursor: not-allowed;
}
.send-code-text {
    display: block;
}
/* ... existing styles ... */
</style>
  
  <style scoped>
  /* --- 全局容器 --- */
  .onboard-container {
    position: fixed; inset: 0; z-index: 9999;
    background-color: #F9FAFB;
    color: #111827;
    display: flex; flex-direction: column;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  }
  .onboard-container.AVIATION { --theme-color: #2563EB; --bg-color: #EFF6FF; }
  .onboard-container.FANTASY { --theme-color: #7C3AED; --bg-color: #F5F3FF; }
  .onboard-container { background-color: var(--bg-color); transition: background-color 0.5s ease; }
  
  /* --- 进度条 --- */
  .progress-bar-fixed {
    position: fixed; top: 0; left: 0; width: 100%; height: 4px; z-index: 100;
  }
  .progress-track { width: 100%; height: 100%; background: rgba(0,0,0,0.05); }
  .progress-fill {
    height: 100%; background: var(--theme-color);
    border-radius: 0 2px 2px 0;
    transition: width 0.6s cubic-bezier(0.22, 1, 0.36, 1);
  }
  
  /* --- 内容区域 --- */
  .content-area {
    flex: 1; display: flex; flex-direction: column;
    padding: 100px 32px 120px;
    position: relative;
  }
  .slide-fade-enter-active, .slide-fade-leave-active {
    transition: all 0.5s cubic-bezier(0.22, 1, 0.36, 1);
    position: absolute;
    width: calc(100% - 64px); top: 100px;
  }
  .slide-fade-enter-from { opacity: 0; transform: translateY(60px); }
  .slide-fade-leave-to { opacity: 0; transform: translateY(-40px); }
  
  /* --- 通用组件 --- */
  .step-wrapper { display: flex; flex-direction: column; height: 100%; }
  .center-aligned { justify-content: center; align-items: center; text-align: center; }
  
  /* 动画队列 */
  .anim-1 { animation: fadeInUp 0.6s ease backwards; animation-delay: 0.1s; }
  .anim-2 { animation: fadeInUp 0.6s ease backwards; animation-delay: 0.2s; }
  .anim-3 { animation: fadeInUp 0.6s ease backwards; animation-delay: 0.3s; }
  .anim-4 { animation: fadeInUp 0.6s ease backwards; animation-delay: 0.4s; }
  .anim-5 { animation: fadeInUp 0.6s ease backwards; animation-delay: 0.5s; }
  @keyframes fadeInUp { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
  
  /* 文本 */
  .hero-title { font-size: 36px; font-weight: 800; margin-bottom: 16px; color: #111827; }
  .hero-desc { font-size: 18px; color: #6B7280; line-height: 1.5; max-width: 80%; }
  .step-title { font-size: 32px; font-weight: 800; color: #111827; }
  .step-subtitle { font-size: 20px; color: #6B7280; margin-top: 8px; }
  .label-text { font-size: 14px; font-weight: 600; color: #6B7280; margin-bottom: 8px; display: block; }
  .hero-icon { font-size: 64px; margin-bottom: 30px; }
  
  /* 输入框 */
  .form-group { margin-bottom: 30px; }
  .modern-input {
    width: 100%; height: 50px; font-size: 22px; font-weight: 600;
    border: none; border-bottom: 2px solid #E5E7EB;
    background: transparent; color: #111827;
    padding: 0; transition: all 0.3s; border-radius: 0;
  }
  .modern-input:focus { border-bottom-color: var(--theme-color); }
  .modern-placeholder { color: #D1D5DB; font-weight: 400; }
  
  /* 性别选择 */
  .gender-select-row { display: flex; gap: 12px; }
  .gender-chip {
    padding: 10px 24px; border-radius: 30px;
    background: #fff; color: #4B5563; font-weight: 600; font-size: 15px;
    transition: all 0.2s;
    border: 1px solid #E5E7EB;
    box-shadow: 0 2px 5px rgba(0,0,0,0.02);
  }
  .gender-chip.active {
    background: var(--theme-color); color: #fff; border-color: var(--theme-color);
    box-shadow: 0 4px 12px rgba(37, 99, 235, 0.2);
    transform: translateY(-2px);
  }
  
  /* --- MBTI 16格矩阵 (新交互) --- */
  .mbti-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 12px;
    margin-top: 30px;
  }
  .mbti-cell {
    position: relative;
    aspect-ratio: 1;
    display: flex; align-items: center; justify-content: center;
    border-radius: 16px;
    /* 默认全彩，保持原有饱和度 */
    transition: all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
    transform: scale(1);
  }
  .mbti-text {
    font-size: 13px; font-weight: 800; color: rgba(255,255,255,0.9);
    text-shadow: 0 1px 2px rgba(0,0,0,0.1);
    transition: opacity 0.3s ease; /* 文字消失动画 */
    opacity: 1;
  }
  
  /* 选中状态：
     1. 整体缩小 (scale 0.85)
     2. 颜色变亮/变浅 (brightness 1.3)
     3. 文字消失
  */
  .mbti-cell.active {
    transform: scale(0.85); /* 丝滑缩小 */
    filter: brightness(1.3); /* 颜色变亮 */
    border-radius: 20px; /* 稍微变圆一点，增加软糯感 */
  }
  
  .mbti-cell.active .mbti-text {
    opacity: 0; /* 文字消失 */
  }
  
  /* 成功图标 */
  .success-icon {
    width: 80px; height: 80px; border-radius: 50%;
    background: var(--theme-color); color: #fff;
    display: flex; align-items: center; justify-content: center;
    font-size: 40px; margin-bottom: 30px;
    box-shadow: 0 10px 30px -10px var(--theme-color);
  }
  
  /* --- 底部浮动按钮栏 --- */
  .floating-footer {
    position: fixed; bottom: 40px; left: 0; right: 0;
    display: flex; justify-content: space-between; align-items: center;
    padding: 0 32px; z-index: 100;
  }
  
  .footer-left { display: flex; align-items: center; gap: 20px; }
  .btn-icon-back {
    width: 44px; height: 44px; border-radius: 50%;
    background: #fff; color: #4B5563;
    display: flex; align-items: center; justify-content: center;
    box-shadow: 0 2px 10px rgba(0,0,0,0.05);
    font-size: 20px; font-weight: bold;
    transition: all 0.2s;
  }
  .btn-icon-back:active { transform: scale(0.9); background: #F3F4F6; }
  .btn-text-skip { font-size: 15px; color: #9CA3AF; font-weight: 600; padding: 8px 12px; }
  
  .btn-next-fab {
    display: flex; align-items: center; gap: 8px;
    padding: 14px 28px; border-radius: 40px;
    background: var(--theme-color); color: #fff;
    box-shadow: 0 10px 30px -10px var(--theme-color);
    transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  }
  .btn-next-fab:active { transform: scale(0.94); }
  .btn-next-fab.disabled { background: #E5E7EB; color: #9CA3AF; box-shadow: none; transform: none !important; }
  
  .fab-text { font-size: 18px; font-weight: 700; }
  .fab-arrow { font-size: 20px; transition: transform 0.3s; }
  .btn-next-fab:not(.disabled):active .fab-arrow { transform: translateX(4px); }
  </style>