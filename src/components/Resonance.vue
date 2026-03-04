<template>
  <view class="resonance-container" :class="mode">
    
    <view class="bg-layer">
      <view v-if="mode === 'AVIATION'" class="grid-overlay"></view>
      <view v-if="mode === 'FANTASY'" class="parchment-texture"></view>
    </view>
    
    <view class="header-unit stagger-1">
      <view class="header-left">
        <text class="h-title">{{ mode === 'AVIATION' ? '共鸣雷达' : '魔力感知' }}</text>
        <text class="h-sub eng-deco">{{ mode === 'AVIATION' ? 'SIGNAL INTERCEPTOR SYSTEM' : 'CRYSTAL RESONANCE FIELD' }}</text>
      </view>
      <view class="status-badge" :class="mode">
        <view class="status-dot pulse-anim"></view>
        <text class="status-txt">联机中</text>
      </view>
    </view>

    <view class="hero-grid stagger-2">
      <view class="glass-panel hero-card">
        <view class="deco-corner top-left"></view>
        <view class="hero-content">
          <view class="hero-icon-box">
            <text class="hero-icon">{{ mode === 'AVIATION' ? '📡' : '🔥' }}</text>
          </view>
          <view class="hero-text">
            <text class="hero-num" :class="textAccent">{{ stats.last_hour_count || 0 }}</text>
            <text class="hero-label">近一小时信号</text>
            <text class="hero-eng eng-deco">LIVE SIGNALS</text>
          </view>
        </view>
      </view>
      <view class="glass-panel hero-card">
        <view class="deco-corner bottom-right"></view>
        <view class="hero-content">
          <view class="hero-icon-box">
            <text class="hero-icon">{{ mode === 'AVIATION' ? '🛫' : '📜' }}</text>
          </view>
          <view class="hero-text">
            <text class="hero-num" :class="textAccent">{{ stats.yesterday_total || 0 }}</text>
            <text class="hero-label">{{ mode === 'AVIATION' ? '昨日起飞总数' : '昨日咏唱总数' }}</text>
            <text class="hero-eng eng-deco">DAILY ARCHIVE</text>
          </view>
        </view>
      </view>
    </view>

    <view class="glass-panel scope-monitor stagger-3" v-if="stats.trend && stats.trend.length > 0">
      <view class="monitor-header">
        <view class="title-group">
          <text class="panel-title">波动监测</text>
          <text class="panel-eng eng-deco">WAVEFORM ANALYSIS</text>
        </view>
        <text class="monitor-val" v-if="peakInfo">峰值: {{ peakInfo.count }}</text>
      </view>
      
      <view class="screen-frame">
        <view class="screen-grid"></view>
        <view class="scan-line"></view>
        <view class="chart-area" :style="chartStyle"></view>
        <view class="axis-x">
          <text v-for="(t, i) in chartLabels" :key="i" class="axis-label">{{ t }}</text>
        </view>
      </view>
    </view>

    <view class="list-section stagger-4">
      <view class="section-header">
        <view class="title-group">
          <text class="panel-title">捕获列表</text>
          <text class="panel-eng eng-deco">INCOMING DATA STREAM</text>
        </view>
        <view class="refresh-btn" @click="fetchData" :class="{ spinning: loading }">
          <text class="ref-icon">↻</text>
        </view>
      </view>

      <view class="list-wrapper">
        <view v-for="(item, index) in list" :key="item.uuid" class="signal-strip glass-panel">
          <view class="strip-left border-right">
            <text class="strip-date">{{ formatDateShort(item.start_time) }}</text>
            <text class="strip-time">{{ formatTimeShort(item.start_time) }}</text>
            <view class="type-dot" :class="item.mode"></view>
          </view>
          
          <view class="strip-center">
            <view class="user-row">
              <text class="user-id">{{ formatUser(item) }}</text>
              <view class="mode-mini-tag" :class="item.mode">
                {{ item.mode === 'SOLO' ? (mode==='AVIATION'?'单机':'独咏') : (mode==='AVIATION'?'联队':'共鸣') }}
              </view>
            </view>
            <view class="info-row">
              <view class="signal-track">
                 <view class="signal-fill" :class="bgAccent" :style="{ width: Math.min(item.duration / 60 * 10, 100) + '%' }"></view>
              </view>
              <view class="city-tag" v-if="item.city">
                <text class="city-icon">📍</text>
                <text class="city-text">{{ item.city }}</text>
              </view>
            </view>
          </view>

          <view class="strip-right">
             <view class="dur-row">
               <text class="val-num">{{ (item.duration/60).toFixed(0) }}</text>
               <text class="val-unit">m</text>
             </view>
             <text class="strip-score">{{ '★'.repeat(item.score) }}</text>
          </view>
        </view>

        <view class="empty-terminal" v-if="!loading && list.length === 0">
           <text class="empty-txt">暂无信号源</text>
           <text class="empty-eng eng-deco">NO SIGNAL DETECTED</text>
        </view>
      </view>
    </view>
    
    <view style="height: 120px;"></view>

  </view>
</template>

<script>
import request from '@/common/request.js';

// Module-level cache
let lastRefreshTime = 0;
let cachedStats = { last_hour_count: 0, yesterday_total: 0, trend: [] };
let cachedList = [];

export default {
  props: ['mode'],
  data() {
    return {
      // Initialize from cache
      stats: JSON.parse(JSON.stringify(cachedStats)), 
      list: [...cachedList],
      loading: false,
      timer: null
    };
  },
  computed: {
    textAccent() { return this.mode === 'AVIATION' ? 'tx-blue' : 'tx-gold'; },
    bgAccent() { return this.mode === 'AVIATION' ? 'bg-blue' : 'bg-gold'; },

    peakInfo() {
      if (!this.stats.trend || this.stats.trend.length === 0) return null;
      let max = 0; let peakItem = null;
      this.stats.trend.forEach(t => { if (t.count > max) { max = t.count; peakItem = t; } });
      return peakItem ? { time: peakItem.time, count: max } : null;
    },
    chartStyle() {
      const trend = this.stats.trend;
      if (!trend || trend.length < 2) return {};
      let maxVal = Math.max(...trend.map(t => t.count));
      if (maxVal === 0) maxVal = 1;
      const scaleMax = maxVal * 1.3; 
      
      let points = '0% 100%';
      trend.forEach((t, i) => {
        const x = (i / (trend.length - 1)) * 100;
        const y = 100 - ((t.count / scaleMax) * 100);
        points += `, ${x}% ${y}%`;
      });
      points += ', 100% 100%';
      
      return { 
        'clip-path': `polygon(${points})`, 
        '-webkit-clip-path': `polygon(${points})` 
      };
    },
    chartLabels() {
      const trend = this.stats.trend;
      if (!trend || trend.length === 0) return [];
      const step = Math.ceil(trend.length / 5);
      return trend.filter((_, i) => i % step === 0).map(t => t.time);
    }
  },
  mounted() { 
    this.tryAutoRefresh();
    // Check every 1 minute if it's time to refresh
    this.timer = setInterval(() => {
        this.tryAutoRefresh();
    }, 60 * 1000);
  },
  beforeUnmount() {
    if (this.timer) clearInterval(this.timer);
  },
  methods: {
    tryAutoRefresh() {
        // 检测脏标记：Logger 添加或 List 删除后需要强制刷新
        const dirty = uni.getStorageSync('resonance_dirty');
        if (dirty) {
            uni.removeStorageSync('resonance_dirty');
            this.fetchData();
            return;
        }
        const now = Date.now();
        // Refresh if cache is empty OR 10 minutes (600000ms) have passed
        if (cachedList.length === 0 || now - lastRefreshTime > 600000) {
            this.fetchData();
        }
    },
    async fetchData() {
      if (this.loading) return;
      this.loading = true;
      try {
        const statsRes = await request({ url: '/resonance/stats', method: 'GET' });
        if (statsRes.code === 0) {
            this.stats = statsRes.data;
            cachedStats = JSON.parse(JSON.stringify(statsRes.data)); // key: update cache
        }
        
        const listRes = await request({ url: '/log/list', method: 'GET', data: { public: true, limit: 10 } });
        if (listRes && listRes.code === 0) {
            this.list = listRes.data || [];
            cachedList = [...this.list]; // key: update cache
            lastRefreshTime = Date.now();
        }
      } catch (e) { console.error(e); } finally { this.loading = false; }
    },
    formatTimeShort(ts) {
        if (!ts) return '';
        const d = new Date(ts);
        return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
    },
    formatDateShort(ts) {
        if (!ts) return '';
        const d = new Date(ts);
        return `${String(d.getMonth()+1).padStart(2,'0')}/${String(d.getDate()).padStart(2,'0')}`;
    },
    formatUser(item) { 
        let name = (item.nickname || 'Unknown').replace(/^Pilot_/, '');
        if(name.length > 6) return name.substring(0,6) + '..';
        return name;
    }
  }
};
</script>

<style scoped>
/* ================== 
   1. 容器与背景 (保持一致)
   ================== */
/* ================== 
   1. 容器与背景 (保持一致)
   ================== */
.resonance-container { 
  padding: 40px 20px 20px; /* Match Stats padding */
  min-height: 100vh;
  position: relative;
  overflow: hidden;
}

.AVIATION { background-color: #f8fafc; color: #334155; }
.AVIATION .grid-overlay {
  position: absolute; inset: 0; z-index: -1;
  background-image: 
    linear-gradient(rgba(128,128,128,0.05) 1px, transparent 1px),
    linear-gradient(90deg, rgba(128,128,128,0.05) 1px, transparent 1px);
  background-size: 30px 30px;
}

.FANTASY { background-color: #0f0518; color: #e2e8f0; }
.parchment-texture {
  position: absolute; inset: 0; z-index: -1;
  opacity: 0.6;
  background: 
    repeating-linear-gradient(45deg, rgba(251, 191, 36, 0.03) 0px, rgba(251, 191, 36, 0.03) 1px, transparent 1px, transparent 8px),
    repeating-linear-gradient(-45deg, rgba(255, 255, 255, 0.02) 0px, rgba(255, 255, 255, 0.02) 1px, transparent 1px, transparent 12px),
    radial-gradient(circle at 20% 30%, rgba(20, 10, 30, 0.8), transparent 60%);
}

/* 装饰性英文 - 统一为 Stats: label-en 风格 */
.eng-deco {
  font-family: sans-serif;
  font-size: 16rpx;
  font-weight: 700;
  opacity: 0.4;
  letter-spacing: 1px;
  text-transform: uppercase;
  margin-top: 4rpx;
}

/* 颜色 */
.tx-blue { color: #4f46e5; text-shadow: 0 0 15rpx rgba(79, 70, 229, 0.2); }
.tx-gold { color: #fbbf24; text-shadow: 0 0 15rpx rgba(251, 191, 36, 0.25); }
.bg-blue { background: #4f46e5; }
.bg-gold { background: #fbbf24; }

/* 玻璃面板 - 增加 Padding，提升质感 */
.glass-panel { 
  border-radius: 32rpx; /* Match Stats */
  position: relative; overflow: hidden; margin-bottom: 24rpx; /* Match Stats */
}
.AVIATION .glass-panel { 
  background: rgba(255, 255, 255, 0.85); 
  border: 1px solid rgba(255, 255, 255, 1); 
  box-shadow: 0 8rpx 30rpx rgba(148, 163, 184, 0.15); /* Match Stats */
}
.FANTASY .glass-panel { 
  background: rgba(15, 23, 42, 0.6); 
  border: 1px solid rgba(255, 255, 255, 0.08); 
  box-shadow: 0 8rpx 30rpx rgba(0, 0, 0, 0.3); /* Match Stats */
}

/* 装饰角标 */
.deco-corner { position: absolute; width: 20rpx; height: 20rpx; border-color: currentColor; opacity: 0.3; }
.top-left { top: 12rpx; left: 12rpx; border-top: 3px solid; border-left: 3px solid; }
.bottom-right { bottom: 12rpx; right: 12rpx; border-bottom: 3px solid; border-right: 3px solid; }

/* ================== 
   2. 头部 
   ================== */
.header-unit { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 30rpx; }
.h-title { font-size: 56rpx; font-weight: 900; line-height: 1; margin-bottom: 8rpx; letter-spacing: -1px; }
.h-sub { display: block; font-weight: 700; }

.status-badge { 
  display: flex; align-items: center; padding: 8rpx 20rpx; border-radius: 24rpx;
}
.AVIATION .status-badge { background: rgba(16, 185, 129, 0.1); border: 1px solid rgba(16, 185, 129, 0.2); }
.FANTASY .status-badge { background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.1); }

.status-dot { width: 12rpx; height: 12rpx; background: #10b981; border-radius: 50%; margin-right: 10rpx; }
.pulse-anim { animation: pulse 2s infinite; }
.status-txt { font-size: 22rpx; font-weight: 700; color: #10b981; }

/* ================== 
   3. 核心指标 (Hero) - 巨大化
   ================== */
.hero-grid { display: flex; gap: 24rpx; margin-bottom: 10rpx; }
/* 高度大幅增加，Padding增加 */
.hero-card { flex: 1; padding: 32rpx; display: flex; flex-direction: column; justify-content: center; min-height: 200rpx; } /* Match Stats card height */

.hero-content { display: flex; flex-direction: column; height: 100%; justify-content: space-between; }
.hero-icon-box { opacity: 0.8; margin-bottom: 16rpx; }
.hero-icon { font-size: 40rpx; } /* Match Stats 40rpx */

.hero-text { display: flex; flex-direction: column; }
/* 数字巨大化，与 Stats 页保持一致 */
.hero-num { font-size: 64rpx; font-weight: 900; font-family: 'DIN Alternate', monospace; line-height: 1; letter-spacing: -2px; margin-bottom: 4rpx; }
.hero-label { font-size: 22rpx; font-weight: 800; opacity: 0.9; margin-top: 8rpx; }
.hero-eng { margin-top: 4rpx; }

/* ================== 
   4. 图表区 (Monitor) - 增高
   ================== */
/* 高度增加到 460rpx，Padding 增加 */
.scope-monitor { padding: 32rpx; height: 460rpx; display: flex; flex-direction: column; }
.monitor-header { display: flex; justify-content: space-between; margin-bottom: 24rpx; align-items: flex-start; }
.panel-title { font-size: 28rpx; font-weight: 900; }
.panel-eng { display: block; font-weight: 700; margin-top: 4rpx; }
.monitor-val { font-size: 22rpx; font-weight: 700; color: #10b981; background: rgba(16,185,129,0.1); padding: 4rpx 12rpx; border-radius: 8rpx; }

.screen-frame { 
  flex: 1; position: relative; border-radius: 12rpx; overflow: hidden; 
  background: rgba(0,0,0,0.02);
}
.FANTASY .screen-frame { background: rgba(0,0,0,0.2); border: 1px solid rgba(255,255,255,0.05); }
.AVIATION .screen-frame { border: 1px solid rgba(128,128,128,0.1); }

.screen-grid {
  position: absolute; inset: 0; opacity: 0.3;
  background-image: linear-gradient(rgba(128,128,128,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(128,128,128,0.2) 1px, transparent 1px);
  background-size: 20% 25%;
}

.scan-line {
  position: absolute; width: 100%; height: 100%;
  background: linear-gradient(to bottom, transparent 50%, rgba(255,255,255,0.03) 51%, transparent 52%);
  background-size: 100% 4px; pointer-events: none; z-index: 2;
}

.chart-area {
  position: absolute; bottom: 30px; left: 0; right: 0; top: 15px;
  transition: all 0.5s ease;
}
.AVIATION .chart-area { background: linear-gradient(180deg, rgba(79, 70, 229, 0.7) 0%, rgba(79, 70, 229, 0) 100%); }
.FANTASY .chart-area { background: linear-gradient(180deg, rgba(251, 191, 36, 0.7) 0%, rgba(251, 191, 36, 0) 100%); }

.axis-x { position: absolute; bottom: 0; left: 0; right: 0; height: 25px; display: flex; justify-content: space-between; padding: 0 10px; align-items: center; }
.axis-label { font-size: 18rpx; opacity: 0.5; font-family: monospace; }

/* ================== 
   5. 列表区 (Strip) - 增高
   ================== */
.section-header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 24rpx; margin-top: 20rpx; }
.ref-icon { font-size: 28rpx; font-weight: bold; opacity: 0.6; padding: 10rpx; }
.spinning .ref-icon { display: inline-block; animation: spin 1s infinite linear; }

.signal-strip {
  display: flex; align-items: center; 
  min-height: 100rpx; /* Reduced from 130 to be more compact like Stats bars */
  margin-bottom: 16rpx; 
  padding: 20rpx 24rpx; /* 内边距增加 */
  border-radius: 16rpx;
}
.AVIATION .signal-strip { background: rgba(255,255,255,0.7); }
.FANTASY .signal-strip { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.03); }

/* 左侧：时间 */
.strip-left { width: 90rpx; display: flex; flex-direction: column; align-items: center; justify-content: center; margin-right: 20rpx; padding-right: 20rpx; }
.border-right { border-right: 1px solid rgba(128,128,128,0.1); }
.strip-date { font-size: 20rpx; opacity: 0.5; font-weight: 700; font-family: 'DIN Alternate', monospace; margin-bottom: 2rpx; }
.strip-time { font-size: 24rpx; font-weight: 700; opacity: 0.9; font-family: 'DIN Alternate', monospace; }
.type-dot { width: 10rpx; height: 10rpx; border-radius: 50%; margin-top: 8rpx; }
.type-dot.SOLO { background: #10b981; }
.type-dot.COOP { background: #a78bfa; }

/* 中间：信息 */
.strip-center { flex: 1; display: flex; flex-direction: column; justify-content: center; }
.user-row { display: flex; align-items: center; margin-bottom: 6rpx; }
.user-id { font-size: 24rpx; font-weight: 800; margin-right: 12rpx; opacity: 0.9; } /* Match Stats bar-val-txt size */
.mode-mini-tag { font-size: 16rpx; padding: 2rpx 6rpx; border-radius: 4rpx; font-weight: 700; opacity: 0.6; }
.AVIATION .mode-mini-tag { background: rgba(0,0,0,0.05); }
.FANTASY .mode-mini-tag { background: rgba(255,255,255,0.1); }

/* 信息行 */
.info-row { display: flex; align-items: center; gap: 12rpx; }

/* 信号条 - 增粗 */
.signal-track { width: 140rpx; height: 6rpx; background: rgba(128,128,128,0.1); border-radius: 3rpx; overflow: hidden; }
.signal-fill { height: 100%; opacity: 0.7; }

/* 城市标签 */
.city-tag { display: flex; align-items: center; padding: 2rpx 8rpx; border-radius: 6rpx; background: rgba(128,128,128,0.08); }
.FANTASY .city-tag { background: rgba(255,255,255,0.05); }
.city-icon { font-size: 16rpx; margin-right: 4rpx; }
.city-text { font-size: 18rpx; font-weight: 600; opacity: 0.7; }

/* 右侧：数据 */
.strip-right { display: flex; flex-direction: column; align-items: flex-end; width: 90rpx; }
.dur-row { display: flex; align-items: baseline; }
.val-num { font-size: 28rpx; font-weight: 900; font-family: 'DIN Alternate', monospace; }
.val-unit { font-size: 16rpx; margin-left: 2rpx; opacity: 0.5; font-weight: 700; }
.strip-score { font-size: 16rpx; color: #fbbf24; margin-top: 2rpx; letter-spacing: -1px; }

/* 空状态 */
.empty-terminal { text-align: center; padding: 80rpx; opacity: 0.5; }
.empty-txt { font-size: 26rpx; font-weight: bold; }

@keyframes pulse { 0% { opacity: 1; } 50% { opacity: 0.4; } 100% { opacity: 1; } }
@keyframes spin { 100% { transform: rotate(360deg); } }
</style>