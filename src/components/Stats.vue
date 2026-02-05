<template>
  <view class="stats-container" :class="mode">
    
    <view class="header-section stagger-1">
      <view class="header-left">
        <text class="page-title">{{ mode === 'AVIATION' ? '数据遥测' : '魔力回廊' }}</text>
        <text class="page-sub eng-deco">{{ mode === 'AVIATION' ? 'FLIGHT TELEMETRY' : 'MANA ANALYSIS' }}</text>
      </view>
    </view>

    <view class="summary-grid stagger-2">
      <view class="glass-panel stat-card clickable" :class="cardClass" @click.stop="goLogs">
        <view class="deco-corner top-left"></view>
        <view class="card-inner">
          <view class="icon-box">
            <text class="card-icon">{{ mode === 'AVIATION' ? '🛫' : '📜' }}</text>
          </view>
          <view class="data-box">
            <text class="big-num" :class="textAccent">{{ totalLogs }}</text>
            <view class="label-group">
              <text class="label-cn">{{ mode === 'AVIATION' ? '总起降架次' : '总咏唱次数' }}</text>
              <text class="eng-deco">{{ mode === 'AVIATION' ? 'TOTAL SORTIES' : 'TOTAL CASTS' }}</text>
            </view>
          </view>
        </view>
        <text class="arrow-hint">→</text>
      </view>
      
      <view class="glass-panel stat-card" :class="cardClass">
        <view class="deco-corner bottom-right"></view>
        <view class="card-inner">
          <view class="icon-box">
            <text class="card-icon">{{ mode === 'AVIATION' ? '⏱️' : '⏳' }}</text>
          </view>
          <view class="data-box">
            <text class="big-num" :class="textAccent">{{ totalHours }}</text>
            <view class="label-group">
              <text class="label-cn">{{ mode === 'AVIATION' ? '滞空总时长' : '魔力总耗时' }}</text>
              <text class="eng-deco">{{ mode === 'AVIATION' ? 'FLIGHT HOURS' : 'MANA HOURS' }}</text>
            </view>
          </view>
        </view>
      </view>
    </view>

    <view class="glass-panel chart-card stagger-3" :class="cardClass">
      <view class="panel-header">
        <view class="ph-left">
          <text class="panel-title">{{ mode === 'AVIATION' ? '战术编队分布' : '术式构成分析' }}</text>
          <text class="panel-sub-cn" style="font-size:20rpx; opacity:0.6; margin-top:4rpx;">类别占比</text>
        </view>
        <text class="panel-sub">FORMATION // MODE</text>
      </view>
      
      <view class="bar-group">
        <view class="bar-row">
          <view class="bar-info">
            <view class="bar-label-group">
              <text class="lbl-cn">{{ mode === 'AVIATION' ? '单机编队' : '独立咏唱' }}</text>
              <text class="lbl-en">SOLO FLIGHT</text>
            </view>
            <text class="bar-val-txt">{{ soloCount }}</text>
          </view>
          <view class="tech-progress-track">
            <view class="tech-progress-bar" :class="bgAccent" :style="{width: soloPercent + '%'}">
              <view class="bar-glare"></view>
            </view>
          </view>
        </view>
        
        <view class="bar-row" v-if="coopCount > 0 || true"> <view class="bar-info">
            <view class="bar-label-group">
               <text class="lbl-cn">{{ mode === 'AVIATION' ? '双机联队' : '共鸣仪式' }}</text>
               <text class="lbl-en">COOP MISSION</text>
            </view>
            <text class="bar-val-txt">{{ coopCount }}</text>
          </view>
          <view class="tech-progress-track">
            <view class="tech-progress-bar coop-bar" :class="bgSubAccent" :style="{width: coopPercent + '%'}">
              <view class="bar-glare"></view>
            </view>
          </view>
        </view>
      </view>
    </view>

    <view class="glass-panel chart-card stagger-4" :class="cardClass">
      <view class="panel-header">
        <view class="ph-left">
            <text class="panel-title">{{ mode === 'AVIATION' ? '机动性能评估' : '魔力纯度图谱' }}</text>
            <text class="panel-sub-cn" style="font-size:20rpx; opacity:0.6; margin-top:4rpx;">评分统计</text>
        </view>
        <text class="panel-sub">PERFORMANCE // SPECTRUM</text>
      </view>
      
      <view class="spectrum-container">
        <view v-for="(count, score) in scoreDist" :key="score" class="spec-col">
          <view class="spec-track">
            <view class="spec-bar" :class="bgAccent" :style="{height: getScoreHeight(count) + '%'}">
               <text class="spec-val" v-if="count > 0">{{ count }}</text>
            </view>
          </view>
          <text class="spec-label">{{ score }}</text>
        </view>
      </view>
    </view>
    
    <view style="height: 100px;"></view>
  </view>
</template>

<script>
import DB from '@/common/db.js';

export default {
  props: ['mode'],
  data() {
    return {
      logs: [],
      loading: true
    };
  },
  computed: {
    // 样式映射
    cardClass() { return this.mode === 'AVIATION' ? 'mod-avi' : 'mod-fan'; },
    textAccent() { return this.mode === 'AVIATION' ? 'tx-blue' : 'tx-gold'; },
    bgAccent() { return this.mode === 'AVIATION' ? 'bg-blue' : 'bg-gold'; },
    bgSubAccent() { return this.mode === 'AVIATION' ? 'bg-cyan' : 'bg-purple'; },

    totalLogs() { return this.logs.length; },
    totalHours() {
      if(!this.logs || this.logs.length === 0) return '0.0';
      const sec = this.logs.reduce((acc, l) => acc + (l.durationSeconds || 0), 0);
      return (sec / 3600).toFixed(1);
    },
    soloCount() { return this.logs.filter(l => l.mode === 'SOLO').length; },
    coopCount() { return this.logs.filter(l => l.mode === 'COOP').length; },
    soloPercent() { return this.totalLogs ? (this.soloCount / this.totalLogs) * 100 : 0; },
    coopPercent() { 
      if(!this.totalLogs) return 0;
      return (this.coopCount / this.totalLogs) * 100; 
    },
    scoreDist() {
      // 保证1-5都有key
      const dist = {1:0, 2:0, 3:0, 4:0, 5:0};
      this.logs.forEach(l => {
        if(dist[l.score] !== undefined) dist[l.score]++;
      });
      return dist;
    },
    maxScoreCount() {
      return Math.max(...Object.values(this.scoreDist), 1);
    }
  },
  methods: {
    async loadData() {
      try {
        this.logs = await DB.getAllLogs();
        this.loading = false;
      } catch(e) {
        console.error('Stats loadData error:', e);
        this.logs = [];
        this.loading = false;
      }
    },
    getScoreHeight(count) {
      // 最小给个5%的高度，避免0的时候太难看
      if(count === 0) return 2;
      return (count / this.maxScoreCount) * 100;
    },
    goLogs() {
      this.$emit('viewLogs');
    }
  },
  mounted() {
    this.loadData();
  }
};
</script>

<style scoped>
.stats-container { padding: 40px 20px 20px; }

.eng-deco {
  font-family: sans-serif;
  font-size: 16rpx;
  font-weight: 700;
  opacity: 0.4;
  letter-spacing: 1px;
  text-transform: uppercase;
  margin-top: 4rpx;
}

/* 头部 */
.header-section { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 30rpx; }
.page-title { font-size: 56rpx; font-weight: 900; line-height: 1; margin-bottom: 8rpx; letter-spacing: -1px; }
.page-sub { display: block; font-weight: 700; }

/* 配色系统 */
.AVIATION { color: #334155; }
.FANTASY { color: #e2e8f0; }

.tx-blue { color: #4f46e5; text-shadow: 0 0 10px rgba(79, 70, 229, 0.2); }
.tx-gold { color: #fbbf24; text-shadow: 0 0 10px rgba(251, 191, 36, 0.3); }

.bg-blue { background: #4f46e5; box-shadow: 0 0 10px rgba(79, 70, 229, 0.4); }
.bg-cyan { background: #0ea5e9; box-shadow: 0 0 10px rgba(14, 165, 233, 0.4); }
.bg-gold { background: #fbbf24; box-shadow: 0 0 10px rgba(251, 191, 36, 0.4); }
.bg-purple { background: #a855f7; box-shadow: 0 0 10px rgba(168, 85, 247, 0.4); }

/* 玻璃面板基础 */
.glass-panel {
  border-radius: 32rpx;
  position: relative; 
  overflow: hidden;
  transition: all 0.3s ease;
  margin-bottom: 24rpx;
}
.mod-avi { 
  background: rgba(255, 255, 255, 0.85); /* Match Resonance: 0.85 */
  border: 1px solid rgba(255, 255, 255, 1);
  box-shadow: 0 8rpx 30rpx rgba(148, 163, 184, 0.15);
}
.mod-fan { 
  background: rgba(15, 23, 42, 0.6); 
  border: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow: 0 8rpx 30rpx rgba(0, 0, 0, 0.3);
}

/* 装饰角标 */
.deco-corner { position: absolute; width: 20rpx; height: 20rpx; border-color: currentColor; opacity: 0.3; }
.top-left { top: 16rpx; left: 16rpx; border-top: 2px solid; border-left: 2px solid; }
.bottom-right { bottom: 16rpx; right: 16rpx; border-bottom: 2px solid; border-right: 2px solid; }

/* --- 1. 核心汇总卡片 --- */
.summary-grid { display: flex; gap: 24rpx; margin-bottom: 10rpx; }
.stat-card { flex: 1; padding: 32rpx; min-height: 200rpx; display: flex; flex-direction: column; justify-content: center; }
.clickable:active { transform: scale(0.98); }

.card-inner { display: flex; flex-direction: column; align-items: flex-start; }
.icon-box { margin-bottom: 16rpx; opacity: 0.8; }
.card-icon { font-size: 40rpx; }

.big-num { 
  font-size: 64rpx; font-weight: 900; line-height: 1; 
  font-family: 'DIN Alternate', monospace; letter-spacing: -2px;
}
.arrow-hint {
  position: absolute; right: 40rpx; top: 50%; transform: translateY(-50%);
  font-size: 40rpx; font-weight: 300; opacity: 0.3;
}

/* NEW LABELS */
/* NEW LABELS - Match Resonance */
.label-group { display: flex; flex-direction: column; }
.label-cn { font-size: 22rpx; font-weight: 800; opacity: 0.9; margin-top: 8rpx; } /* Match Resonance hero-label */
.label-en { margin-top: 4rpx; } /* Use eng-deco logic */

/* --- 2. 图表卡片通用 --- */
.chart-card { padding: 32rpx; }
.panel-header { margin-bottom: 32rpx; display: flex; justify-content: space-between; align-items: flex-start; }
.ph-left { display: flex; flex-direction: column; }
.panel-title { font-size: 28rpx; font-weight: 900; }
.panel-sub { font-size: 18rpx; font-weight: 700; opacity: 0.3; letter-spacing: 1px; margin-top: 4rpx; }

/* --- 能量条 (Progress) --- */
.bar-group { display: flex; flex-direction: column; gap: 24rpx; }
.bar-row { width: 100%; }
.bar-info { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 8rpx; }
.bar-label-group { display: flex; flex-direction: column; }
.lbl-cn { font-size: 24rpx; font-weight: 800; opacity: 0.9; }
.lbl-en { font-size: 16rpx; font-weight: 600; opacity: 0.4; letter-spacing: 1px; }

.bar-val-txt { font-size: 24rpx; font-weight: 900; font-family: monospace; padding-bottom: 4rpx; }

.tech-progress-track {
  height: 16rpx; width: 100%; 
  background: rgba(128,128,128,0.1); 
  border-radius: 4rpx; overflow: hidden;
}
.tech-progress-bar { 
  height: 100%; border-radius: 4rpx; 
  position: relative; 
  transition: width 1s cubic-bezier(0.2, 0.8, 0.2, 1);
}
/* 光泽动画 */
.bar-glare {
  position: absolute; top: 0; left: 0; right: 0; height: 50%;
  background: rgba(255,255,255,0.2);
}

/* --- 频谱图 (Spectrum) --- */
.spectrum-container { 
  display: flex; justify-content: space-between; align-items: flex-end; 
  height: 240rpx; padding-top: 20rpx; 
  border-bottom: 1px solid rgba(128,128,128,0.1);
}
.spec-col { 
  flex: 1; height: 100%; 
  display: flex; flex-direction: column; justify-content: flex-end; align-items: center; 
  gap: 12rpx;
}
.spec-track { 
  width: 100%; flex: 1; 
  display: flex; align-items: flex-end; justify-content: center; 
  position: relative;
}
/* 柱状条 */
.spec-bar { 
  width: 24rpx; min-height: 4rpx; border-radius: 6rpx 6rpx 0 0;
  transition: height 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
  position: relative; opacity: 0.9;
}
/* 数值悬浮 */
.spec-val {
  position: absolute; top: -30rpx; left: 50%; transform: translateX(-50%);
  font-size: 18rpx; font-weight: 900; opacity: 0.6;
}
.spec-label { 
  font-size: 22rpx; font-weight: 800; opacity: 0.5; font-family: monospace;
}

</style>