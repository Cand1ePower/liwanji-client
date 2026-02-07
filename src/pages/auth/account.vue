<template>
  <view class="account-page" :class="themeMode">
    
    <view class="bg-layer">
      <view v-if="themeMode === 'AVIATION'" class="grid-overlay"></view>
      <view v-if="themeMode === 'FANTASY'" class="parchment-texture"></view>
    </view>

    <!-- Back Button -->
    <view class="nav-back-minimal" @click="goBack" :class="themeMode === 'AVIATION' ? 'avi-min' : 'fan-min'">
      <text class="back-icon">&lt;</text>
    </view>

    <view class="header-section">
      <view class="glass-panel id-header" :class="cardClass">
        <view class="deco-corner top-left"></view>
        <view class="deco-corner bottom-right"></view>
        
        <view class="avatar-area">
          <view class="avatar-ring" :class="bgAccent"></view>
          <text class="avatar-icon">{{ themeMode === 'AVIATION' ? '👨‍✈️' : '🧙‍♂️' }}</text>
        </view>
        
        <view class="identity-info">
          <text class="user-nickname">{{ isDataReady ? nickname : '加载中...' }}</text>
          <text class="user-uid eng-deco">UID: {{ isDataReady ? userId : '---' }}</text>
          <text class="user-email">{{ isDataReady ? (email || 'NO EMAIL LINKED') : '---' }}</text>
        </view>
        
        <view class="status-tag">
          <text class="tag-txt">ACTIVE</text>
        </view>
      </view>
    </view>

    <view class="form-section">
      <view class="section-title-group">
        <text class="sec-title">基础档案</text>
        <text class="sec-sub eng-deco">BASIC ATTRIBUTES</text>
      </view>

      <view class="glass-panel form-group" :class="cardClass">
        <view class="form-row border-bottom">
          <view class="row-label">
            <text class="label-cn">性别</text>
            <text class="label-en eng-deco">GENDER</text>
          </view>
          <picker mode="selector" :range="genderOptions" :value="genderIndex >= 0 ? genderIndex : 0" @change="onGenderChange" class="row-value">
            <view class="picker-inner">
              <text class="val-text" :class="textAccent">{{ gender !== '-' ? gender : '未设置' }}</text>
              <text class="arrow">></text>
            </view>
          </picker>
        </view>

        <view class="form-row border-bottom">
          <view class="row-label">
            <text class="label-cn">年龄</text>
            <text class="label-en eng-deco">AGE</text>
          </view>
          <input 
            class="input-val" 
            :class="textAccent"
            type="number" 
            v-model="age" 
            @blur="saveProfile" 
            placeholder="-" 
            placeholder-class="ph-style"
          />
        </view>

        <view class="form-row">
          <view class="row-label">
            <text class="label-cn">MBTI</text>
            <text class="label-en eng-deco">PERSONALITY</text>
          </view>
          <picker mode="selector" :range="mbtiOptions" :value="mbtiIndex >= 0 ? mbtiIndex : 0" @change="onMBTIChange" class="row-value">
            <view class="picker-inner">
              <text class="val-text" :class="textAccent">{{ mbti !== '-' ? mbti : '未校准' }}</text>
              <text class="arrow">></text>
            </view>
          </picker>
        </view>
      </view>
    </view>

    <view class="form-section">
      <view class="section-title-group">
        <text class="sec-title">安全覆写</text>
        <text class="sec-sub eng-deco">SECURITY OVERRIDE</text>
      </view>

      <view class="glass-panel menu-group" :class="cardClass">
        <view class="menu-item border-bottom" @click="onEditNickname">
          <view class="menu-left">
            <text class="item-icon">✎</text>
            <text class="item-name">修改代号</text>
          </view>
          <text class="arrow">></text>
        </view>
        <view class="menu-item" @click="onEditPassword">
          <view class="menu-left">
            <text class="item-icon">🔑</text>
            <text class="item-name">重置密钥</text>
          </view>
          <text class="arrow">></text>
        </view>
      </view>
    </view>

    <view class="footer-action">
      <view class="eject-btn" @click="onLogout">
        <view class="stripe-pattern"></view>
        <text class="btn-main">{{ themeMode === 'AVIATION' ? '紧急弹射' : '断开连接' }}</text>
        <text class="btn-sub eng-deco">{{ themeMode === 'AVIATION' ? 'EJECT SESSION' : 'SEVER LINK' }}</text>
      </view>
    </view>

  </view>
</template>

<script>
import DB from '@/common/db.js';
import request from '@/common/request.js';

export default {
  data() {
    return {
      themeMode: 'AVIATION',
      userId: '',
      email: '',
      nickname: '',
      gender: '',
      age: '',
      mbti: '',
      genderOptions: ['男', '女', '其他', '保密'],
      mbtiOptions: ['INTJ', 'INTP', 'ENTJ', 'ENTP', 'INFJ', 'INFP', 'ENFJ', 'ENFP', 'ISTJ', 'ISFJ', 'ESTJ', 'ESFJ', 'ISTP', 'ISFP', 'ESTP', 'ESFP'],
      genderIndex: -1,
      mbtiIndex: -1,
      isDataReady: false  // 数据加载完成标志
    };
  },
  computed: {
    // 样式映射
    cardClass() { return this.themeMode === 'AVIATION' ? 'mod-avi' : 'mod-fan'; },
    textAccent() { return this.themeMode === 'AVIATION' ? 'tx-blue' : 'tx-gold'; },
    bgAccent() { return this.themeMode === 'AVIATION' ? 'bg-blue' : 'bg-gold'; }
  },
  onShow() {
    // 仅更新主题，不加载数据
    this.themeMode = uni.getStorageSync('theme_mode') || 'AVIATION';
  },
  onReady() {
    // 页面渲染完成后再加载数据，确保动画流畅
    setTimeout(() => {
      this.refreshData();
      this.isDataReady = true;
    }, 100);
  },
  methods: {
    goBack() {
      uni.navigateBack();
    },
    refreshData() {
        this.userId = uni.getStorageSync('sage_user_id') || 'Unknown';
        this.email = uni.getStorageSync('sage_user_email') || '';
        this.nickname = uni.getStorageSync('sage_user_nickname') || 'Pilot';
        this.loadProfile();
    },
    loadProfile() {
      const profile = uni.getStorageSync('user_profile') || {};
      this.gender = profile.gender || '-';
      this.age = profile.age || '';
      this.mbti = profile.mbti || '-';
      
      this.genderIndex = this.genderOptions.indexOf(this.gender);
      this.mbtiIndex = this.mbtiOptions.indexOf(this.mbti);
    },
    saveProfile() {
      const profile = {
        gender: this.gender,
        age: this.age,
        mbti: this.mbti
      };
      uni.setStorageSync('user_profile', { ...uni.getStorageSync('user_profile'), ...profile });
      this.syncToServer();
    },
    async syncToServer() {
      if (!this.userId || this.userId === 'Unknown') return;
      try {
        const payload = {
          nickname: this.nickname,
          gender: this.gender,
          age: this.age ? parseInt(this.age) : 0,
          mbti: this.mbti
        };
        await request({ 
            url: '/user/update', 
            method: 'POST', 
            header: {
                'Authorization': `Bearer ${this.userId}`
            },
            data: payload 
        });
      } catch (e) { console.error('Sync Failed', e); }
    },
    onGenderChange(e) {
      this.genderIndex = e.detail.value;
      this.gender = this.genderOptions[this.genderIndex];
      this.saveProfile();
    },
    onMBTIChange(e) {
      this.mbtiIndex = e.detail.value;
      this.mbti = this.mbtiOptions[this.mbtiIndex];
      this.saveProfile();
    },
    onEditNickname() {
      uni.showModal({
        title: '重设代号',
        editable: true,
        placeholderText: this.nickname,
        success: (res) => {
          if (res.confirm && res.content) {
            this.nickname = res.content;
            uni.setStorageSync('sage_user_nickname', this.nickname);
            this.syncToServer();
            uni.showToast({ title: 'UPDATED', icon: 'none' });
          }
        }
      });
    },
    onEditPassword() {
      uni.showToast({ title: 'ACCESS DENIED (WIP)', icon: 'none' });
    },
    onLogout() {
      uni.showModal({
        title: '确认脱离?',
        content: '本地缓存将被清除，连接将中断。',
        confirmText: '断开',
        confirmColor: '#ef4444',
        cancelText: '取消',
        success: async (res) => {
          if (res.confirm) {
            await DB.resetUserAndData();
            uni.showToast({ title: 'DISCONNECTED', icon: 'none' });
            setTimeout(() => {
               this.refreshData();
               uni.$emit('user_login_changed');
               uni.reLaunch({ url: '/pages/index/index?tab=profile' });
            }, 500);
          }
        }
      });
    }
  }
};
</script>

<style scoped>
/* ================== 
   1. 全局布局 
   ================== */
.account-page { 
  padding: 40px 24rpx; 
  min-height: 100vh; 
  position: relative; overflow: hidden; 
}

/* Back Button */
.nav-back-minimal {
  position: absolute; top: 50px; left: 20px; z-index: 100;
  width: 40px; height: 40px;
  display: flex; align-items: center; justify-content: center;
}
.nav-back-minimal:active { opacity: 0.7; transform: scale(0.9); }
.back-icon { font-size: 40px; font-weight: 300; line-height: 1; font-family: monospace; }
.avi-min { color: #334155; }
.fan-min { color: #e2e8f0; }

/* 背景 (复用) */
.bg-layer { position: absolute; inset: 0; z-index: -1; pointer-events: none; }
.AVIATION { background-color: #f8fafc; color: #334155; }
.AVIATION .grid-overlay {
  background-image: linear-gradient(rgba(128,128,128,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(128,128,128,0.05) 1px, transparent 1px);
  background-size: 30px 30px;
}
.FANTASY { background-color: #0f0518; color: #e2e8f0; }
.FANTASY .parchment-texture {
  background: repeating-linear-gradient(45deg, rgba(251, 191, 36, 0.03) 0px, rgba(251, 191, 36, 0.03) 1px, transparent 1px, transparent 8px);
  opacity: 0.6;
}

/* 装饰性英文 */
.eng-deco {
  font-family: 'DIN Alternate', monospace;
  font-size: 10px; opacity: 0.25; letter-spacing: 1px;
}

/* 颜色系统 */
.tx-blue { color: #4f46e5; }
.tx-gold { color: #fbbf24; }
.bg-blue { background: #4f46e5; box-shadow: 0 0 15rpx rgba(79, 70, 229, 0.4); }
.bg-gold { background: #fbbf24; box-shadow: 0 0 15rpx rgba(251, 191, 36, 0.4); }

/* 玻璃面板 */
.glass-panel { border-radius: 24rpx; position: relative; overflow: hidden; margin-bottom: 30rpx; }
.mod-avi { background: rgba(255, 255, 255, 0.8); border: 1px solid #fff; box-shadow: 0 8rpx 30rpx rgba(148, 163, 184, 0.1); }
.mod-fan { background: rgba(30, 41, 59, 0.6); border: 1px solid rgba(255, 255, 255, 0.08); box-shadow: 0 8rpx 30rpx rgba(0, 0, 0, 0.3); }

/* 装饰角标 */
.deco-corner { position: absolute; width: 16rpx; height: 16rpx; border-color: currentColor; opacity: 0.3; }
.top-left { top: 12rpx; left: 12rpx; border-top: 3px solid; border-left: 3px solid; }
.bottom-right { bottom: 12rpx; right: 12rpx; border-bottom: 3px solid; border-right: 3px solid; }

/* ================== 
   2. 头部身份卡 
   ================== */
.header-section { margin-bottom: 40rpx; }
.id-header { 
  display: flex; flex-direction: column; align-items: center; 
  padding: 40rpx; text-align: center;
}

.avatar-area { position: relative; margin-bottom: 20rpx; }
.avatar-ring { 
  width: 120rpx; height: 120rpx; border-radius: 50%; opacity: 0.15;
  position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);
  animation: pulse 3s infinite;
}
.avatar-icon { font-size: 80rpx; position: relative; z-index: 2; }

.identity-info { display: flex; flex-direction: column; align-items: center; }
.user-nickname { font-size: 40rpx; font-weight: 900; margin-bottom: 4rpx; }
.user-uid { font-family: monospace; font-size: 14rpx; opacity: 0.5; margin-bottom: 8rpx; }
.user-email { font-size: 14rpx; opacity: 0.4; }

.status-tag { 
  position: absolute; top: 20rpx; right: 20rpx; 
  background: rgba(16, 185, 129, 0.1); padding: 4rpx 12rpx; border-radius: 8rpx;
}
.tag-txt { font-size: 12rpx; color: #10b981; font-weight: 900; letter-spacing: 1px; }

/* ================== 
   3. 表单区域 
   ================== */
.form-section { margin-bottom: 40rpx; }
.section-title-group { margin-bottom: 16rpx; padding-left: 10rpx; }
.sec-title { font-size: 24rpx; font-weight: 900; opacity: 0.7; display: block; }
.sec-sub { display: block; margin-top: 2rpx; }

.form-group { padding: 0 32rpx; }
.form-row { 
  display: flex; justify-content: space-between; align-items: center; 
  height: 110rpx;
}
.border-bottom { border-bottom: 1px solid rgba(128,128,128,0.1); }

.row-label { display: flex; flex-direction: column;; }
.label-cn { font-size: 26rpx; font-weight: 700; }
.label-en { margin-top: 2rpx; }

/* 交互值 */
.row-value { flex: 1; display: flex; justify-content: flex-end; }
.picker-inner { display: flex; align-items: center; justify-content: flex-end; width: 100%; }
.input-val { text-align: right; font-size: 28rpx; font-weight: 900; width: 100%; }
.ph-style { font-weight: normal; opacity: 0.3; }

.val-text { font-size: 28rpx; font-weight: 900; margin-right: 12rpx; }
.arrow { font-size: 24rpx; opacity: 0.2; font-weight: 900; }

/* ================== 
   4. 菜单与操作 
   ================== */
.menu-group { padding: 0 32rpx; }
.menu-item { 
  display: flex; justify-content: space-between; align-items: center; 
  height: 110rpx;
}
.menu-left { display: flex; align-items: center; }
.item-icon { font-size: 32rpx; margin-right: 16rpx; opacity: 0.7; }
.item-name { font-size: 26rpx; font-weight: 700; }

/* 底部弹射按钮 */
.footer-action { margin-top: 60rpx; padding: 0 20rpx; }
.eject-btn { 
  height: 100rpx; border-radius: 20rpx; 
  background: #fee2e2; border: 1px solid #fecaca;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  position: relative; overflow: hidden;
}
.eject-btn:active { transform: scale(0.98); background: #fecaca; }

/* 警示条纹 */
.stripe-pattern {
  position: absolute; top: 0; left: 0; right: 0; height: 6rpx;
  background: repeating-linear-gradient(45deg, #ef4444, #ef4444 10px, #fee2e2 10px, #fee2e2 20px);
  opacity: 0.5;
}

.btn-main { color: #ef4444; font-size: 28rpx; font-weight: 900; letter-spacing: 2px; }
.btn-sub { color: #ef4444; margin-top: 4rpx; opacity: 0.5; }

@keyframes pulse { 0% { transform: translate(-50%, -50%) scale(1); opacity: 0.1; } 50% { transform: translate(-50%, -50%) scale(1.2); opacity: 0.2; } 100% { transform: translate(-50%, -50%) scale(1); opacity: 0.1; } }
</style>