<template>
  <view class="dashboard-container">
    
    <view class="calendar-card glass-panel stagger-1" :class="cardClass">
      <view class="deco-corner top-left"></view>
      <view class="deco-corner top-right"></view>

      <view class="watermark-container">
        <text class="watermark-text" :class="textClass">{{ currentMonthNum }}</text>
      </view>

      <view class="cal-header">
        <view class="month-info">
          <text class="year-text" :class="textClass">YEAR {{ currentYear }}</text>
          <view class="month-row">
            <text class="month-big" :class="textClass">{{ currentMonthEn }}</text>
          </view>
        </view>
        <view class="today-tag" :class="bgLight" @click.stop="goToday">
          <text :class="textAccent">今</text>
        </view>
      </view>

      <view class="week-bar">
        <text v-for="d in ['SUN','MON','TUE','WED','THU','FRI','SAT']" :key="d" class="week-label" :class="textClass">{{ d }}</text>
      </view>

      <view class="grid-area" 
            @touchstart="touchStart" 
            @touchend="touchEnd">
        <view class="swiper-content" :class="animClass">
          <view v-for="(week, wIdx) in weeks" :key="wIdx" class="row">
            <view v-for="(day, dIdx) in week" :key="dIdx" class="cell">
              <view 
                v-if="day"
                class="day-box"
                :class="getDayClass(day)"
                @click="onDayClick(day)"
              >
                <text class="day-num" :class="[textClass, { 'text-white': isSelected(day) }]">{{ day }}</text>
                <view v-if="hasLog(day)" class="dot" :class="[bgAccent, { 'bg-white': isSelected(day) }]"></view>
              </view>
            </view>
          </view>
        </view>
      </view>
    </view>

    <view class="action-section stagger-2">
      <!-- 常规操作按钮组 -->
      <view class="action-group" v-if="!isRecording">
        <view class="action-item glass-panel" :class="itemClass" @click="triggerAction">
          <view class="menu-left">
            <view class="icon-sq" :class="bgLight">
              <text class="action-emoji">{{ mode === 'AVIATION' ? (hasLogForSelected ? '📂' : '🚀') : (hasLogForSelected ? '📜' : '✒️') }}</text>
            </view>
            <view class="menu-text">
              <text class="menu-title" :class="textClass">
                {{ hasLogForSelected ? '查看归档' : '添加记录' }}
              </text>
              <text class="menu-desc">
                {{ mode === 'AVIATION' ? (hasLogForSelected ? '>> 正在解密飞行数据...' : '>> 飞行前检查完成') : (hasLogForSelected ? '>> 正在研读远古卷轴...' : '>> 铭刻新的符文') }}
              </text>
            </view>
          </view>
          <view class="arrow-box" :class="bgLight">
            <text class="arrow" :class="textAccent">→</text>
          </view>
        </view>

        <!-- 新增：开始记录按钮 -->
        <view class="action-item glass-panel" :class="itemClass" @click="startRecording">
          <view class="menu-left">
            <view class="icon-sq" :class="bgLight">
              <text class="action-emoji">{{ mode === 'AVIATION' ? '⏱️' : '⏳' }}</text>
            </view>
            <view class="menu-text">
              <text class="menu-title" :class="textClass">开始记录</text>
              <text class="menu-desc">>> 实时记录模式</text>
            </view>
          </view>
          <view class="arrow-box" :class="bgLight">
            <text class="arrow" :class="textAccent">→</text>
          </view>
        </view>
      </view>

      <!-- 计时器组件 (点击展开后的形态) -->
      <view class="stopwatch-container" v-else @click="stopRecording">
        <view class="stopwatch-circle glass-panel" :class="[itemClass, { 'pulse-active': isRecording }]">
           <view class="pulse-ring" :class="bgAccent"></view>
           <text class="timer-display" :class="textAccent">{{ recordDurationDisplay }}</text>
           <text class="timer-label">Tap to Finish</text>
        </view>
      </view>
    </view>

    <view class="footer stagger-3">
        <text class="version">SYSTEM STATUS: <text style="color:#10b981">ONLINE</text> // SYNCED</text>
    </view>

  </view>
</template>

<script>
import DB from '@/common/db.js';

export default {
  props: ['mode'],
  data() {
    return {
      currentDate: new Date(),
      logDates: [],
      animClass: '',
      touchStartX: 0,
      
      // Recording State
      isRecording: false,
      recordStartTime: 0,
      recordDurationDisplay: '00:00',
      recordTimer: null
    };
  },
  computed: {
    // 样式映射
    cardClass() { return this.mode === 'AVIATION' ? 'mod-avi' : 'mod-fan'; },
    itemClass() { return this.mode === 'AVIATION' ? 'item-avi' : 'item-fan'; },
    textClass() { return this.mode === 'AVIATION' ? 't-slate' : 't-gold'; },
    textAccent() { return this.mode === 'AVIATION' ? 'tx-blue' : 'tx-gold'; },
    bgAccent() { return this.mode === 'AVIATION' ? 'bg-blue' : 'bg-gold'; },
    bgLight() { return this.mode === 'AVIATION' ? 'bg-l-blue' : 'bg-l-gold'; },

    currentYear() { return this.currentDate.getFullYear(); },
    currentMonthNum() { 
      const m = this.currentDate.getMonth() + 1;
      return m < 10 ? `0${m}` : `${m}`;
    },
    currentMonthEn() {
      return ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'][this.currentDate.getMonth()];
    },
    
    hasLogForSelected() {
      return this.hasLog(this.currentDate.getDate());
    },

    weeks() {
      const y = this.currentDate.getFullYear();
      const m = this.currentDate.getMonth();
      const firstDay = new Date(y, m, 1).getDay();
      const lastDate = new Date(y, m + 1, 0).getDate();
      
      const res = [];
      let week = new Array(firstDay).fill(null);
      for(let i=1; i<=lastDate; i++) {
        week.push(i);
        if(week.length === 7) { res.push(week); week = []; }
      }
      if(week.length > 0) {
        while(week.length < 7) week.push(null);
        res.push(week);
      }
      while(res.length < 6) res.push(new Array(7).fill(null));
      return res;
    }
  },
  mounted() {
    this.loadData();
  },
  methods: {
    async loadData() {
      try {
        const rows = await DB.getAllLogDates();
        this.logDates = rows.map(r => r.start_timestamp);
      } catch(e) { console.error('Dashboard loadData error:', e); }
    },
    
    isSelected(d) { return d === this.currentDate.getDate(); },
    
    hasLog(d) {
      if(!d) return false;
      const target = new Date(this.currentDate);
      target.setDate(d); target.setHours(0,0,0,0);
      const start = target.getTime();
      target.setHours(23,59,59,999);
      const end = target.getTime();
      return this.logDates.some(ts => ts >= start && ts <= end);
    },
    
    getDayClass(d) {
      const today = new Date();
      const isToday = d === today.getDate() && this.currentDate.getMonth() === today.getMonth();
      if(this.isSelected(d)) return this.mode === 'AVIATION' ? 'selected-avi' : 'selected-fan';
      if(isToday) return this.mode === 'AVIATION' ? 'today-avi' : 'today-fan';
      return '';
    },

    // --- 交互逻辑 ---
    onDayClick(day) {
      const dt = new Date(this.currentDate);
      dt.setDate(day);
      const wasSelected = this.isSelected(day);
      const has = this.hasLog(day);
      this.currentDate = dt;

      if (wasSelected) {
        this.$emit('dateClick', dt.getTime());
      }
    },

    triggerAction() {
      const timestamp = this.currentDate.getTime();
      if (this.hasLogForSelected) {
        this.$emit('dateClick', timestamp);
      } else {
        this.$emit('quickRecord', timestamp);
      }
    },

    goToday() {
      this.currentDate = new Date();
    },

    touchStart(e) { this.touchStartX = e.changedTouches[0].clientX; },
    touchEnd(e) {
      const diff = e.changedTouches[0].clientX - this.touchStartX;
      if(Math.abs(diff) > 50) this.changeMonth(diff > 0 ? -1 : 1);
    },
    changeMonth(step) {
      this.animClass = step > 0 ? 'slide-right' : 'slide-left';
      setTimeout(() => {
        const d = new Date(this.currentDate);
        d.setMonth(d.getMonth() + step);
        this.currentDate = d;
        this.animClass = '';
      }, 200);
    },

    // --- Recording Logic ---
    startRecording() {
        // Count today's logs
        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const todayEnd = todayStart + 86400000;
        
        const todayCount = this.logDates.filter(ts => ts >= todayStart && ts < todayEnd).length;
        if (todayCount >= 10) {
             uni.showToast({ title: '已达上限，记录失败', icon: 'none' });
             return;
        }

        this.isRecording = true;
        this.recordStartTime = Date.now();
        this.recordDurationDisplay = '00:00';
        
        if (this.recordTimer) clearInterval(this.recordTimer);
        this.recordTimer = setInterval(this.updateTimer, 1000);
    },
    updateTimer() {
        const diff = Math.floor((Date.now() - this.recordStartTime) / 1000);
        const m = Math.floor(diff / 60).toString().padStart(2, '0');
        const s = (diff % 60).toString().padStart(2, '0');
        this.recordDurationDisplay = `${m}:${s}`;
    },
    stopRecording() {
        if (this.recordTimer) clearInterval(this.recordTimer);
        this.isRecording = false;
        
        const now = Date.now();
        const duration = Math.floor((now - this.recordStartTime) / 1000);
        
        // Emit data to parent
        this.$emit('stopRecording', {
            startTime: this.recordStartTime,
            endTime: now,
            duration: Math.max(1, duration) // Min 1 sec
        });
    }
  },
  beforeDestroy() {
     if(this.recordTimer) clearInterval(this.recordTimer);
  }
};
</script>

<style scoped>
/* ================== 
   全局容器 
   ================== */
.dashboard-container { 
  padding: 40px 20px 20px; 
  min-height: 100vh;
  /* 增加一个极其微弱的网格背景，增强工业感 */
  background-image: 
    linear-gradient(rgba(128,128,128,0.03) 1px, transparent 1px),
    linear-gradient(90deg, rgba(128,128,128,0.03) 1px, transparent 1px);
  background-size: 20px 20px;
}

/* ================== 
   通用玻璃面板与材质 
   ================== */
.glass-panel {
  border-radius: 32rpx;
  position: relative; 
  overflow: hidden;
  transition: all 0.3s ease;
}

/* 航空模式：亮色高透玻璃 */
.mod-avi { 
  background: rgba(255, 255, 255, 0.85);
  border: 1px solid rgba(255, 255, 255, 1);
  box-shadow: 0 10px 40px rgba(148, 163, 184, 0.2), inset 0 0 0 1px rgba(255,255,255,0.5);
}
/* 奇幻模式：深空黑曜石 */
.mod-fan { 
  background: rgba(15, 23, 42, 0.7); 
  border: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255,255,255,0.05);
}

/* 装饰性角标 (Tech Deco) */
.deco-corner {
  position: absolute; width: 20rpx; height: 20rpx;
  border-top: 2px solid rgba(128,128,128,0.3);
}
.top-left { top: 16rpx; left: 16rpx; border-left: 2px solid rgba(128,128,128,0.3); }
.top-right { top: 16rpx; right: 16rpx; border-right: 2px solid rgba(128,128,128,0.3); }

/* ================== 
   1. 日历卡片 
   ================== */
.calendar-card {
  min-height: 420px; 
  padding: 32rpx;
  margin-bottom: 24rpx;
  display: flex; flex-direction: column;
}

/* 水印：工业喷漆风格 */
.watermark-container {
  position: absolute; right: -20rpx; bottom: -60rpx;
  pointer-events: none; opacity: 0.04;
}
.watermark-text {
  font-size: 240rpx; font-weight: 900; line-height: 1;
  font-family: 'Impact', 'Arial Black', sans-serif; /* 强力粗体 */
  letter-spacing: -10rpx;
}

/* 文本色系 */
.t-slate { color: #334155; }
.t-gold { color: #fbbf24; text-shadow: 0 0 10px rgba(251, 191, 36, 0.2); }
.tx-blue { color: #4f46e5; }
.tx-gold { color: #fbbf24; }
.text-white { color: #fff !important; }

/* 头部 */
.cal-header {
  display: flex; justify-content: space-between; align-items: flex-start;
  margin-bottom: 32rpx; z-index: 2;
}
.year-text { 
  font-size: 20rpx; font-weight: 800; opacity: 0.5; display: block; 
  margin-bottom: 4rpx; letter-spacing: 2rpx; font-family: sans-serif;
}
.month-big { 
  font-size: 56rpx; font-weight: 900; letter-spacing: -1px; 
  text-transform: uppercase; font-family: 'DIN Alternate', 'Roboto', sans-serif;
}

.today-tag {
  padding: 10rpx 20rpx; border-radius: 12rpx; /* 改为小圆角，更硬朗 */
  font-size: 20rpx; font-weight: 800; letter-spacing: 1px;
}
.bg-l-blue { background: #e0e7ff; color: #4f46e5; }
.bg-l-gold { background: rgba(251,191,36,0.15); color: #fbbf24; border: 1px solid rgba(251,191,36,0.2); }

/* 星期栏 */
.week-bar { display: flex; margin-bottom: 16rpx; z-index: 2; width: 100%; }
.week-label { 
  flex: 1; text-align: center; 
  font-size: 20rpx; font-weight: 800; opacity: 0.4; letter-spacing: 1px;
}

/* 核心网格 */
.grid-area { flex: 1; z-index: 2; width: 100%; }
.swiper-content { transition: transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.2s; }
.slide-left { transform: translateX(-30px); opacity: 0; }
.slide-right { transform: translateX(30px); opacity: 0; }

.row { display: flex; margin-bottom: 8rpx; height: 90rpx; width: 100%; }
.cell { flex: 1; display: flex; justify-content: center; align-items: center; }

/* 日期格子 */
.day-box {
  width: 80rpx; height: 80rpx; border-radius: 20rpx;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  position: relative;
  transition: all 0.2s;
}
.day-num { 
  font-size: 32rpx; font-weight: 700; font-family: 'DIN Alternate', monospace;
  z-index: 2;
}

/* 选中样式：发光按钮感 */
.selected-avi { 
  background: #4f46e5; 
  box-shadow: 0 8rpx 20rpx rgba(79, 70, 229, 0.4); 
  transform: translateY(-2rpx);
}
.selected-fan { 
  background: #fbbf24; 
  box-shadow: 0 0 20rpx rgba(251, 191, 36, 0.4); 
  transform: translateY(-2rpx);
  color: #1e293b;
}

/* 今日样式：瞄准框风格 */
.today-avi { border: 2px dashed #cbd5e1; background: rgba(255,255,255,0.5); }
.today-fan { border: 2px dashed rgba(251, 191, 36, 0.3); }

/* 记录点：方形LED */
.dot {
  width: 8rpx; height: 8rpx; border-radius: 2rpx; /* 方点 */
  position: absolute; bottom: 10rpx;
}
.bg-blue { background: #4f46e5; }
.bg-gold { background: #fbbf24; box-shadow: 0 0 5rpx #fbbf24; }
.bg-white { background: #fff; }

/* ================== 
   2. 底部操作按钮 
   ================== */
.action-item {
  padding: 32rpx;
  display: flex; justify-content: space-between; align-items: center;
  margin-bottom: 24rpx; 
}
.action-item:active { transform: scale(0.98); }

.item-avi { background: #fff; box-shadow: 0 8rpx 20rpx rgba(0,0,0,0.05); }
.item-fan { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.05); }

.menu-left { display: flex; align-items: center; }
.icon-sq {
  width: 90rpx; height: 90rpx; border-radius: 24rpx;
  display: flex; align-items: center; justify-content: center;
  margin-right: 24rpx;
}
.action-emoji { font-size: 40rpx; }

.menu-text { display: flex; flex-direction: column; }
.menu-title { 
  font-size: 30rpx; font-weight: 900; margin-bottom: 6rpx; letter-spacing: 1px; 
  font-family: sans-serif;
}
.menu-desc { 
  font-size: 20rpx; opacity: 0.6; font-weight: 700; letter-spacing: 1px; 
  font-family: monospace; text-transform: uppercase;
}

/* 箭头盒子 */
.arrow-box {
  width: 60rpx; height: 60rpx; border-radius: 16rpx;
  display: flex; align-items: center; justify-content: center;
}
.arrow { font-weight: 900; font-size: 28rpx; }

/* Footer */
.footer { 
  margin-top: 60rpx; text-align: center; opacity: 0.4; 
  font-size: 20rpx; font-weight: 700; letter-spacing: 2rpx; 
  font-family: monospace;
}

/* --- Stopwatch UI --- */
.stopwatch-container {
    padding: 20rpx 40rpx;
    display: flex; justify-content: center;
    animation: fadeIn 0.3s ease-out;
}
.stopwatch-circle {
    width: 300rpx; height: 300rpx; border-radius: 50%;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    position: relative;
}
.pulse-active { animation: pulse 2s infinite; }
.pulse-ring {
    position: absolute; inset: -10rpx; border-radius: 50%; opacity: 0.2;
    border: 2px solid currentColor;
    animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;
}
.timer-display {
    font-size: 64rpx; font-weight: 900; font-family: 'DIN Alternate', monospace;
    z-index: 2;
}
.timer-label {
    font-size: 20rpx; opacity: 0.6; font-weight: 700; letter-spacing: 2rpx; margin-top: 10rpx;
    text-transform: uppercase; z-index: 2;
}

@keyframes fadeIn { from { opacity: 0; transform: scale(0.9); } to { opacity: 1; transform: scale(1); } }
@keyframes pulse { 0% { transform: scale(1); } 50% { transform: scale(1.02); } 100% { transform: scale(1); } }
@keyframes ping { 75%, 100% { transform: scale(1.4); opacity: 0; } }
</style>