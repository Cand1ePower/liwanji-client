<template>
  <view v-if="visible" class="download-progress-overlay">
    <view class="progress-container">
      <view class="progress-header">
        <text class="progress-title">正在下载更新</text>
        <text class="progress-percent">{{ progress }}%</text>
      </view>
      
      <view class="progress-bar-bg">
        <view class="progress-bar-fill" :style="{ width: progress + '%' }"></view>
      </view>
      
      <view class="progress-info">
        <text class="info-text">{{ downloadedMB }}MB / {{ totalMB }}MB</text>
        <text class="info-text">{{ speed }}KB/s</text>
      </view>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      visible: false,
      progress: 0,
      downloadedMB: '0.00',
      totalMB: '0.00',
      speed: '0'
    };
  },
  mounted() {
    console.log('[DownloadProgress] Component mounted, setting up event listeners');
    // 监听下载进度事件
    uni.$on('download-progress', this.updateProgress);
    uni.$on('download-start', this.showProgress);
    uni.$on('download-complete', this.hideProgress);
    uni.$on('download-error', this.hideProgress);
  },
  beforeDestroy() {
    console.log('[DownloadProgress] Component destroying, removing event listeners');
    // 移除事件监听
    uni.$off('download-progress', this.updateProgress);
    uni.$off('download-start', this.showProgress);
    uni.$off('download-complete', this.hideProgress);
    uni.$off('download-error', this.hideProgress);
  },
  methods: {
    showProgress() {
      console.log('[DownloadProgress] Showing progress bar');
      this.visible = true;
      this.progress = 0;
      this.downloadedMB = '0.00';
      this.totalMB = '0.00';
      this.speed = '0';
    },
    
    updateProgress(data) {
      console.log('[DownloadProgress] Updating progress:', data);
      this.progress = data.progress || 0;
      this.downloadedMB = data.downloadedMB || '0.00';
      this.totalMB = data.totalMB || '0.00';
      this.speed = data.speed || '0';
    },
    
    hideProgress() {
      setTimeout(() => {
        this.visible = false;
      }, 500);
    }
  }
};
</script>

<style lang="scss" scoped>
.download-progress-overlay {
  position: fixed;
  top: 50px;
  left: 0;
  right: 0;
  z-index: 9999;
  padding: 0 20px;
  pointer-events: none;
}

.progress-container {
  background: rgba(255, 255, 255, 0.98);
  border-radius: 24px;
  padding: 20px 24px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.08); // Similar to auth-card
  backdrop-filter: blur(10px);
  pointer-events: auto;
}

.progress-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.progress-title {
  font-size: 15px;
  font-weight: bold;
  color: #333;
}

.progress-percent {
  font-size: 16px;
  font-weight: 900;
  color: #4f46e5;
  // Removed Courier New
}

.progress-bar-bg {
  width: 100%;
  height: 8px; // Slightly thicker for modern look
  background: #f1f5f9; // Match input background
  border-radius: 4px;
  overflow: hidden;
  margin-bottom: 10px;
}

.progress-bar-fill {
  height: 100%;
  background: #4f46e5; // Use primary color directly or gradient if preferred
  background: linear-gradient(90deg, #4f46e5 0%, #7c3aed 100%);
  border-radius: 4px;
  transition: width 0.3s ease;
}

.progress-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.info-text {
  font-size: 12px;
  color: #666;
  font-weight: 600; // Making it a bit bolder for readability
  // Removed Courier New
}
</style>
