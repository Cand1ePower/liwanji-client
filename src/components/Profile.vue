<template>
  <view class="profile-page" :class="mode">
    
    <view class="header-spacer"></view>

    <view class="id-card-container clickable stagger-1" @click="checkAuth">
      <view class="glass-panel id-card" :class="cardClass">
        
        <view class="card-bg-deco"></view>
        <view class="holo-strip"></view> <view class="card-top">
          <view class="org-logo">
            <text class="logo-icon">{{ mode === 'AVIATION' ? '✈️' : '🔮' }}</text>
            <text class="logo-text">{{ mode === 'AVIATION' ? 'AVIATION' : 'VOID COUNCIL' }}</text>
          </view>
        </view>

        <view class="card-body">
          <view class="avatar-box">
            <view class="avatar-ring" :class="bgAccent"></view>
            <text class="avatar-emoji">{{ mode === 'AVIATION' ? '👨‍✈️' : '🧙‍♂️' }}</text>
          </view>
          <view class="info-box">
            <view class="name-row">
              <text class="user-name">{{ userId ? username : (mode === 'AVIATION' ? 'GUEST PILOT' : 'WANDERING SOUL') }}</text>
              <view class="verified-badge" v-if="userId">✓</view>
            </view>
            <text class="rank-id" :class="textAccent">{{ displayId }}</text>
            <text class="join-date">SERVICE DAY: {{ daysSince }}</text>
          </view>
          
          <view class="arrow-box">
            <text class="arrow-icon">></text>
          </view>
        </view>

        <view class="card-footer">
          <text class="secure-label">AUTHORIZED PERSONNEL ONLY</text>
        </view>
      </view>
    </view>

    <view class="menu-section stagger-2">
      <text class="section-header">{{ mode === 'AVIATION' ? 'SYSTEM CONTROL' : 'REALITY ANCHOR' }}</text>
      
      <view class="glass-panel menu-group" :class="cardClass">
        <view class="menu-item" @click="goToSettings">
          <view class="item-left">
            <view class="icon-box" :class="bgLight">
              <text class="item-icon">⚙️</text>
            </view>
            <view class="text-box">
              <text class="item-title">{{ mode === 'AVIATION' ? '系统设置' : '世界法则' }}</text>
              <text class="item-sub">PREFERENCES // DATA</text>
            </view>
          </view>
          <text class="arrow-right">></text>
        </view>

        <view class="divider"></view>

        <view class="menu-item" @click="checkAppUpdate">
          <view class="item-left">
            <view class="icon-box" :class="bgLight">
              <text class="item-icon">🚀</text>
            </view>
            <view class="text-box">
              <text class="item-title">{{ mode === 'AVIATION' ? '固件升级' : '星图校准' }}</text>
              <text class="item-sub">CURRENT: v{{ version || '1.0.0' }}</text>
            </view>
          </view>
          <view class="update-badge" v-if="hasUpdate">NEW</view>
          <text class="arrow-right">></text>
        </view>
      </view>
    </view>

    <view class="footer-area">
      <text class="secure-lock">🔒 END-TO-END ENCRYPTED</text>
      <text class="secure-hash">HASH: {{ version || 'UNKNOWN' }}</text>
    </view>

  </view>
</template>

<script>
import { getLocalVersion, checkUpdate } from '@/common/updater.js';

export default {
  props: ['mode'],
  data() {
    return {
      username: '',
      userId: 0,
      version: '',
      hasUpdate: false
    };
  },
  computed: {
    displayId() {
      if (this.userId) return `ID: ${String(this.userId).padStart(6, '0')}`;
      return this.mode === 'AVIATION' ? 'NO CALLSIGN' : 'UNREGISTERED';
    },
    daysSince() {
      let startDate = uni.getStorageSync('sage_user_created_at');
      if (!startDate) {
        let first = uni.getStorageSync('first_launch_time');
        if (!first) { first = Date.now(); uni.setStorageSync('first_launch_time', first); }
        startDate = first;
      }
      const diff = Date.now() - new Date(startDate).getTime();
      return Math.max(1, Math.floor(diff / (1000 * 60 * 60 * 24)) + 1);
    },
    // 样式映射
    cardClass() { return this.mode === 'AVIATION' ? 'mod-avi' : 'mod-fan'; },
    textAccent() { return this.mode === 'AVIATION' ? 'tx-blue' : 'tx-gold'; },
    bgAccent() { return this.mode === 'AVIATION' ? 'bg-blue' : 'bg-gold'; },
    bgLight() { return this.mode === 'AVIATION' ? 'bg-l-blue' : 'bg-l-gold'; }
  },
  methods: {
    checkAuth() {
      if (!this.userId) {
        uni.navigateTo({ url: '/pages/auth/auth' });
      } else {
        uni.navigateTo({ url: '/pages/auth/account' });
      }
    },
    loadUserInfo() {
      this.userId = uni.getStorageSync('sage_user_id') || 0;
      const serverName = uni.getStorageSync('sage_user_nickname');
      const userProfile = uni.getStorageSync('user_profile');
      const localName = uni.getStorageSync('user_callsign');
      this.username = serverName || (userProfile && userProfile.username) || localName || 'Pilot';
    },
    goToSettings() {
      uni.navigateTo({ url: '/pages/settings/settings' });
    },
    checkAppUpdate() {
      checkUpdate(false);
    }
  },
  mounted() {
    this.loadUserInfo();
    getLocalVersion().then(v => { this.version = v; });
    uni.$on('user_login_changed', () => { this.loadUserInfo(); });
  },
  beforeDestroy() {
    uni.$off('user_login_changed');
  }
};
</script>

<style scoped>
/* ================== 
   全局布局 
   ================== */
.profile-page { padding: 0 30rpx; }
.header-spacer { height: 100rpx; }

/* 颜色系统 */
.tx-blue { color: #4f46e5; text-shadow: 0 0 10rpx rgba(79, 70, 229, 0.3); }
.tx-gold { color: #fbbf24; text-shadow: 0 0 10rpx rgba(251, 191, 36, 0.3); }
.bg-blue { background: #4f46e5; box-shadow: 0 0 20rpx rgba(79, 70, 229, 0.4); }
.bg-gold { background: #fbbf24; box-shadow: 0 0 20rpx rgba(251, 191, 36, 0.4); }
.bg-l-blue { background: rgba(79, 70, 229, 0.1); color: #4f46e5; }
.bg-l-gold { background: rgba(251, 191, 36, 0.1); color: #fbbf24; }

/* 玻璃面板基础 */
.glass-panel {
  border-radius: 32rpx;
  position: relative; overflow: hidden;
  transition: transform 0.1s;
}
.mod-avi { 
  background: rgba(255, 255, 255, 0.85); 
  border: 1px solid #fff; 
  box-shadow: 0 12rpx 40rpx rgba(148, 163, 184, 0.15);
}
.mod-fan { 
  background: rgba(30, 41, 59, 0.7); 
  border: 1px solid rgba(255, 255, 255, 0.08); 
  box-shadow: 0 12rpx 40rpx rgba(0, 0, 0, 0.4);
}

/* ================== 
   1. 身份卡 (ID Card) 
   ================== */
.clickable:active { transform: scale(0.98); }

.id-card { 
  height: 420rpx; padding: 40rpx; 
  display: flex; flex-direction: column; justify-content: space-between;
}

/* 背景装饰 */
.card-bg-deco {
  position: absolute; top: -50%; right: -50%; width: 100%; height: 100%;
  background: radial-gradient(circle, rgba(128,128,128,0.05), transparent 70%);
  transform: rotate(45deg); pointer-events: none;
}
/* 全息条 */
.holo-strip {
  position: absolute; top: 0; bottom: 0; left: 40rpx; width: 2rpx;
  background: linear-gradient(to bottom, transparent, rgba(128,128,128,0.3), transparent);
}

/* 卡片顶部 */
.card-top { display: flex; justify-content: space-between; align-items: flex-start; z-index: 2; }
.org-logo { display: flex; align-items: center; gap: 12rpx; opacity: 0.8; }
.logo-icon { font-size: 32rpx; }
.logo-text { font-size: 20rpx; font-weight: 900; letter-spacing: 2rpx; font-family: monospace; }


/* 卡片中部 */
.card-body { display: flex; align-items: center; z-index: 2; margin-top: 14rpx;margin-left: 20rpx; }
.avatar-box { position: relative; margin-right: 30rpx; }
.avatar-ring { 
  width: 110rpx; height: 110rpx; border-radius: 50%; opacity: 0.2; 
  position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);
  animation: pulse 3s infinite;
}
.avatar-emoji { font-size: 100rpx; position: relative; z-index: 2; }

.info-box { flex: 1; }
.name-row { display: flex; align-items: center; margin-bottom: 8rpx; }
.user-name { font-size: 40rpx; font-weight: 900; letter-spacing: -1px; margin-right: 12rpx; }
.verified-badge { 
  background: #3b82f6; color: #fff; font-size: 16rpx; width: 28rpx; height: 28rpx; 
  border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold;
}
.rank-id { font-size: 24rpx; font-weight: 700; font-family: monospace; display: block; margin-bottom: 8rpx; }
.join-date { font-size: 18rpx; opacity: 0.5; font-weight: 700; letter-spacing: 1px; }

.arrow-box { opacity: 0.3; font-weight: 900; font-size: 32rpx; }

/* 卡片底部 */
.card-footer { display: flex; justify-content: space-between; align-items: flex-end; opacity: 0.4; }
.secure-code { font-family: monospace; font-size: 20rpx; letter-spacing: 1px; }
.secure-label { font-size: 14rpx; font-weight: 900; }

/* ================== 
   2. 菜单区 
   ================== */
.menu-section { margin-top: 50rpx; }
.section-header { 
  font-size: 24rpx; font-weight: 900; opacity: 0.4; letter-spacing: 2rpx; 
  margin-bottom: 20rpx; display: block; padding-left: 10rpx;
}

.menu-group { padding: 10rpx 0; }

.menu-item { 
  display: flex; justify-content: space-between; align-items: center; 
  padding: 30rpx 40rpx; transition: background 0.2s;
}
.menu-item:active { background: rgba(128,128,128,0.05); }

.item-left { display: flex; align-items: center; gap: 24rpx; }
.icon-box { 
  width: 80rpx; height: 80rpx; border-radius: 20rpx; 
  display: flex; align-items: center; justify-content: center;
}
.item-icon { font-size: 36rpx; }

.item-title { font-size: 30rpx; font-weight: 700; margin-bottom: 6rpx; display: block; }
.item-sub { font-size: 18rpx; opacity: 0.5; font-family: monospace; letter-spacing: 1px; }

.divider { height: 1px; background: rgba(128,128,128,0.1); margin: 0 40rpx; }

.arrow-right { font-size: 24rpx; opacity: 0.3; font-weight: 900; }
.update-badge { 
  background: #ef4444; color: #fff; font-size: 16rpx; padding: 4rpx 10rpx; 
  border-radius: 8rpx; font-weight: bold; margin-right: 16rpx;
}

/* ================== 
   底部 
   ================== */
.footer-area { margin-top: 80rpx; text-align: center; opacity: 0.3; padding-bottom: 40rpx; }
.secure-lock { display: block; font-size: 18rpx; font-weight: 900; letter-spacing: 1px; margin-bottom: 6rpx; }
.secure-hash { font-family: monospace; font-size: 16rpx; }

@keyframes pulse { 0% { transform: translate(-50%, -50%) scale(1); opacity: 0.2; } 50% { transform: translate(-50%, -50%) scale(1.1); opacity: 0.3; } 100% { transform: translate(-50%, -50%) scale(1); opacity: 0.2; } }
</style>