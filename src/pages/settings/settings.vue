<template>
  <view class="settings-page" :class="themeMode">
    
    <view class="bg-layer">
      <view v-if="themeMode === 'AVIATION'" class="grid-overlay"></view>
      <view v-if="themeMode === 'FANTASY'" class="parchment-texture"></view>
    </view>

    <view class="header-unit">
      <view class="header-left">
        <view class="h-row">
            <view class="nav-back-inline" @click="goBack">
                <text class="back-txt">&lt;</text>
            </view>
            <text class="h-title">{{ themeMode === 'AVIATION' ? '系统设置' : '法则重构' }}</text>
        </view>
        <text class="h-sub eng-deco">{{ themeMode === 'AVIATION' ? 'SYSTEM CONFIGURATION' : 'WORLD LAWS REWRITE' }}</text>
      </view>
    </view>

    <view class="section-container">
      <text class="section-label">界面伪装协议 (UI MASK)</text>
      
      <view class="theme-selector glass-panel" :class="cardClass">
        <view class="deco-corner top-left"></view>
        <view class="deco-corner bottom-right"></view>

        <view 
          class="theme-option" 
          :class="{ 'active': themeMode === 'AVIATION' }"
          @click="setTheme('AVIATION')"
        >
          <view class="option-icon">✈️</view>
          <text class="option-name">航空仪表</text>
          <text class="option-eng">AVIATION</text>
          <view class="active-dot" v-if="themeMode === 'AVIATION'"></view>
        </view>

        <view class="theme-divider"></view>

        <view 
          class="theme-option" 
          :class="{ 'active': themeMode === 'FANTASY' }"
          @click="setTheme('FANTASY')"
        >
          <view class="option-icon">🔮</view>
          <text class="option-name">魔导书</text>
          <text class="option-eng">FANTASY</text>
          <view class="active-dot" v-if="themeMode === 'FANTASY'"></view>
        </view>
      </view>
    </view>

    <view class="section-container">
      <text class="section-label">记忆核心 (MEMORY CORE)</text>
      
      <view class="glass-panel menu-group" :class="cardClass">
        <view class="menu-item border-bottom" @click="exportData">
          <view class="item-left">
            <text class="item-icon">💾</text>
            <view class="text-col">
              <text class="item-title">数据备份</text>
              <text class="item-sub">EXPORT JSON DATA</text>
            </view>
          </view>
          <text class="arrow">></text>
        </view>

        <view class="menu-item" @click="importData">
          <view class="item-left">
            <text class="item-icon">📥</text>
            <view class="text-col">
              <text class="item-title">数据覆写</text>
              <text class="item-sub">IMPORT BACKUP</text>
            </view>
          </view>
          <text class="arrow">></text>
        </view>
      </view>
    </view>

    <view class="section-container">
      <text class="section-label danger-label">自毁程序 (SELF DESTRUCT)</text>
      
      <view class="hazard-btn" @click="confirmWipe">
        <view class="hazard-stripes"></view>
        <view class="btn-content">
          <text class="btn-icon">⚠️</text>
          <view class="text-col">
            <text class="btn-title">{{ themeMode === 'AVIATION' ? '格式化黑匣子' : '发动大崩坏' }}</text>
            <text class="btn-sub">PERMANENTLY ERASE ALL DATA</text>
          </view>
        </view>
      </view>
    </view>

    <view class="footer-info">
      <text class="version-txt">SAGE PROTOCOL v1.0.0</text>
      <text class="build-txt">BUILD 2024.05.20 // STABLE</text>
    </view>

  </view>
</template>

<script>
import DB from '@/common/db.js';

export default {
  data() {
    return {
      themeMode: 'AVIATION'
    };
  },
  onShow() {
    this.themeMode = uni.getStorageSync('theme_mode') || 'AVIATION';
  },
  computed: {
    cardClass() { return this.themeMode === 'AVIATION' ? 'mod-avi' : 'mod-fan'; }
  },
  methods: {
    goBack() {
      uni.navigateBack();
    },
    setTheme(mode) {
      this.themeMode = mode;
      uni.setStorageSync('theme_mode', mode);
      // 触感反馈
      // uni.vibrateShort();
    },
    async exportData() {
      try {
        const logs = await DB.getAllLogs();
        const json = JSON.stringify(logs, null, 2);
        uni.setClipboardData({
          data: json,
          success: () => {
            uni.showToast({ title: '已复制到剪贴板', icon: 'none' });
          }
        });
      } catch(e) {
        uni.showToast({ title: '导出失败', icon: 'none' });
      }
    },
    importData() {
      uni.showToast({ title: '功能开发中...', icon: 'none' });
    },
    confirmWipe() {
      uni.showModal({
        title: '⚠️ 最终警告',
        content: '此操作将彻底销毁所有本地数据，且不可恢复。\n确认执行？',
        confirmText: '销毁',
        confirmColor: '#ef4444',
        cancelText: '取消',
        success: async (res) => {
          if (res.confirm) {
            await DB.resetUserAndData();
            uni.showToast({ title: '已重置', icon: 'none' });
            setTimeout(() => {
              uni.reLaunch({ url: '/pages/index/index' });
            }, 1000);
          }
        }
      });
    }
  }
};
</script>

<style scoped>
/* ================== 
   全局容器与背景 
   ================== */
.settings-page { 
  padding: 40px 24rpx; 
  min-height: 100vh; 
  position: relative; overflow: hidden; 
}

/* 航空模式 */
.AVIATION { background-color: #f8fafc; color: #334155; }
.AVIATION .grid-overlay {
  position: absolute; inset: 0; z-index: -1;
  background-image: 
    linear-gradient(rgba(128,128,128,0.05) 1px, transparent 1px),
    linear-gradient(90deg, rgba(128,128,128,0.05) 1px, transparent 1px);
  background-size: 30px 30px;
}

/* 奇幻模式 */
.FANTASY { background-color: #0f0518; color: #e2e8f0; }
.FANTASY .parchment-texture {
  position: absolute; inset: 0; z-index: -1; opacity: 0.6;
  background: repeating-linear-gradient(45deg, rgba(251, 191, 36, 0.03) 0px, rgba(251, 191, 36, 0.03) 1px, transparent 1px, transparent 8px);
}

/* 通用装饰文字 */
.eng-deco {
  font-family: 'DIN Alternate', monospace;
  font-size: 10px; opacity: 0.3; letter-spacing: 1px;
  text-transform: uppercase;
}

/* 玻璃面板 */
.glass-panel { 
  border-radius: 24rpx; position: relative; overflow: hidden; 
  transition: all 0.2s;
}
.mod-avi { 
  background: rgba(255, 255, 255, 0.85); 
  border: 1px solid #fff; 
  box-shadow: 0 8rpx 30rpx rgba(148, 163, 184, 0.15);
}
.mod-fan { 
  background: rgba(30, 41, 59, 0.7); 
  border: 1px solid rgba(255, 255, 255, 0.08); 
  box-shadow: 0 8rpx 30rpx rgba(0, 0, 0, 0.4);
}

/* 装饰角标 */
.deco-corner { position: absolute; width: 16rpx; height: 16rpx; border-color: currentColor; opacity: 0.3; }
.top-left { top: 12rpx; left: 12rpx; border-top: 3px solid; border-left: 3px solid; }
.bottom-right { bottom: 12rpx; right: 12rpx; border-bottom: 3px solid; border-right: 3px solid; }

/* ================== 
   头部 
   ================== */
.header-unit { margin-bottom: 50rpx; }
.h-title { font-size: 48rpx; font-weight: 900; line-height: 1; margin-bottom: 8rpx; }
.h-row { display: flex; align-items: center; margin-bottom: 8rpx; }
.nav-back-inline {
  margin-right: 20rpx; padding: 10rpx;
  display: flex; align-items: center; justify-content: center;
}
.back-txt { font-size: 40rpx; font-weight: 300; line-height: 1; opacity: 0.8; font-family: monospace; }
.h-sub { display: block; font-weight: 700; }

/* ================== 
   章节通用 
   ================== */
.section-container { margin-bottom: 40rpx; }
.section-label { 
  font-size: 24rpx; font-weight: 900; opacity: 0.5; 
  margin-bottom: 16rpx; display: block; padding-left: 8rpx;
  letter-spacing: 1px;
}
.danger-label { color: #ef4444; opacity: 0.8; }

/* ================== 
   1. 主题切换器 
   ================== */
.theme-selector { 
  display: flex; height: 200rpx; align-items: center; 
}
.theme-option { 
  flex: 1; height: 100%; 
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  position: relative; opacity: 0.5; transition: all 0.3s;
}
.theme-option.active { opacity: 1; background: rgba(128,128,128,0.05); }

.option-icon { font-size: 48rpx; margin-bottom: 12rpx; filter: grayscale(1); transition: all 0.3s; }
.active .option-icon { filter: grayscale(0); transform: scale(1.1); }

.option-name { font-size: 28rpx; font-weight: 900; margin-bottom: 4rpx; }
.option-eng { font-size: 10rpx; font-family: monospace; letter-spacing: 2px; }

.active-dot {
  width: 8rpx; height: 8rpx; border-radius: 50%; background: currentColor;
  position: absolute; bottom: 20rpx; box-shadow: 0 0 10rpx currentColor;
}

.theme-divider { width: 1px; height: 60%; background: rgba(128,128,128,0.1); }

/* ================== 
   2. 菜单组 
   ================== */
.menu-group { padding: 0 32rpx; }
.menu-item { 
  display: flex; justify-content: space-between; align-items: center; 
  height: 120rpx;
}
.menu-item:active { opacity: 0.7; }
.border-bottom { border-bottom: 1px solid rgba(128,128,128,0.1); }

.item-left { display: flex; align-items: center; }
.item-icon { font-size: 36rpx; margin-right: 24rpx; }
.text-col { display: flex; flex-direction: column; }
.item-title { font-size: 28rpx; font-weight: 700; }
.item-sub { font-size: 16rpx; opacity: 0.5; font-family: monospace; letter-spacing: 1px; margin-top: 4rpx; }

.arrow { font-size: 24rpx; opacity: 0.3; font-weight: 900; }

/* ================== 
   3. 危险按钮 
   ================== */
.hazard-btn {
  height: 140rpx; border-radius: 24rpx;
  background: #fee2e2; border: 1px solid #fecaca;
  position: relative; overflow: hidden;
  display: flex; align-items: center; padding: 0 40rpx;
  transition: transform 0.1s;
}
.hazard-btn:active { transform: scale(0.98); }

/* 警示条纹 */
.hazard-stripes {
  position: absolute; top: 0; left: 0; width: 100%; height: 100%;
  background: repeating-linear-gradient(
    45deg, 
    rgba(239, 68, 68, 0.05) 0px, 
    rgba(239, 68, 68, 0.05) 10px, 
    transparent 10px, 
    transparent 20px
  );
  pointer-events: none;
}

.btn-content { display: flex; align-items: center; z-index: 2; }
.btn-icon { font-size: 40rpx; margin-right: 24rpx; }
.btn-title { font-size: 30rpx; font-weight: 900; color: #ef4444; }
.btn-sub { font-size: 16rpx; color: #ef4444; opacity: 0.7; font-family: monospace; margin-top: 4rpx; }

/* ================== 
   底部 
   ================== */
.footer-info { margin-top: 60rpx; text-align: center; opacity: 0.3; padding-bottom: 40rpx; }
.version-txt { display: block; font-size: 20rpx; font-weight: 900; margin-bottom: 4rpx; }
.build-txt { font-family: monospace; font-size: 16rpx; }

</style>