<template>
	<view class="app-container" :class="themeMode">
		<view class="bg-layer">
			<view class="grid-overlay"></view>
			<view v-if="themeMode === 'AVIATION'" class="bg-blob avi-blob"></view>
			<view v-if="themeMode === 'FANTASY'" class="bg-blob fan-bg"></view>
		</view>

		<view class="screen-deco top-left"></view>
		<view class="screen-deco top-right"></view>

		<scroll-view scroll-y class="main-scroll" :show-scrollbar="false">
			<view class="scroll-content">
				<Dashboard 
					v-if="currentView === 'DASHBOARD'"
					:mode="themeMode"
					ref="dashboard"
					@dateClick="onDateClick"
					@quickRecord="onQuickRecord"
					@stopRecording="onStopRecording"
				/>
				
				<Stats 
					v-if="currentView === 'STATS'"
					:mode="themeMode"
					ref="stats"
					@viewLogs="goLogsPage"
				/>

				<Profile
					v-if="currentView === 'PROFILE'"
					:mode="themeMode"
					ref="profile"
					@dataCleared="onDataCleared"
					@themeChange="toggleTheme"
				/>

				<Resonance 
					v-if="currentView === 'RESONANCE'"
					:mode="themeMode"
				/>
				
				<view class="safe-area-bottom"></view>
			</view>
		</scroll-view>

		<LogList 
			v-if="showLogList"
			:mode="themeMode"
			:targetDate="targetDate"
			:logs="currentDateLogs"
			@edit="onEditLog"
			@add="onAddNew"
			@delete="onDeleteLog"
			@cancel="onCancelLogList"
		/>
		
		<Onboarding
			v-if="showOnboarding"
			:mode="themeMode"
			@done="onOnboardDone"
		/>
		
		<Logger 
			v-if="showLogger"
			:mode="themeMode"
			:targetDate="targetDate"
			:editLog="editingLog"
			@save="onSaveLog"
			@cancel="onCancelLogger"
		/>

		<DownloadProgress />

		<view class="nav-dock-container">
			<view class="nav-dock" :class="navClass">
				<view class="nav-item" @click="handleNavClick('DASHBOARD')" :class="{active: currentView==='DASHBOARD'}">
					<view class="nav-indicator"></view>
					<text class="nav-icon">{{ themeMode==='AVIATION'?'✈️':'📜' }}</text>
					<text class="nav-label">记录</text>
				</view>

				<view class="nav-item" @click="handleNavClick('STATS')" :class="{active: currentView==='STATS'}">
					<view class="nav-indicator"></view>
					<text class="nav-icon">{{ themeMode==='AVIATION'?'📊':'🔮' }}</text>
					<text class="nav-label">统计</text>
				</view>

				<view class="nav-item" @click="handleNavClick('RESONANCE')" :class="{active: currentView==='RESONANCE'}">
					<view class="nav-indicator"></view>
					<text class="nav-icon">{{ themeMode==='AVIATION'?'📡':'🧿' }}</text>
					<text class="nav-label">雷达</text>
				</view>

				<view class="nav-item" @click="handleNavClick('PROFILE')" :class="{active: currentView==='PROFILE'}">
					<view class="nav-indicator"></view>
					<text class="nav-icon">{{ themeMode==='AVIATION'?'👤':'🧙‍♂️' }}</text>
					<text class="nav-label">档案</text>
				</view>
			</view>
		</view>

	</view>
</template>

<script>
import Dashboard from '@/components/Dashboard.vue';
import Stats from '@/components/Stats.vue';
import Resonance from '@/components/Resonance.vue';
import Profile from '@/components/Profile.vue';
import Logger from '@/components/Logger.vue';
import Onboarding from '@/components/Onboarding.vue';
import LogList from '@/components/LogList.vue';
import DownloadProgress from '@/components/DownloadProgress.vue';
import DB from '@/common/db.js';

export default {
	components: { Dashboard, Stats, Profile, Logger, LogList, Onboarding, Resonance, DownloadProgress },
	data() {
		return {
			themeMode: 'AVIATION',
			currentView: 'DASHBOARD',
			showLogger: false,
			showOnboarding: false,
			showLogList: false,
			targetDate: new Date().getTime(),
			currentDateLogs: [],
			editingLog: null
		};
	},
	computed: {
		navClass() { return this.themeMode === 'AVIATION' ? 'dock-avi' : 'dock-fan'; }
	},
	watch: {
		currentView(newView) {
			if(newView === 'STATS') {
				this.$nextTick(() => {
					if(this.$refs.stats) this.$refs.stats.loadData();
				});
			}
			if (newView === 'DASHBOARD') {
				this.$nextTick(() => {
					if (this.$refs.dashboard && this.$refs.dashboard.loadData) this.$refs.dashboard.loadData();
				});
			}
			if(newView === 'PROFILE') {
				this.$nextTick(() => {
					if(this.$refs.profile) this.$refs.profile.loadUserInfo();
				});
			}
		}
	},
	async onLoad(options) {
		if (options && options.tab === 'profile') {
			this.currentView = 'PROFILE';
		}

		// #ifdef APP-PLUS
		if (plus.os.name === 'Android') {
			try {
				const main = plus.android.runtimeMainActivity();
				const window = main.getWindow();
				const View = plus.android.importClass("android.view.View");
				const Color = plus.android.importClass("android.graphics.Color");
				const decorView = window.getDecorView();
				decorView.setSystemUiVisibility(
					View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | 
					View.SYSTEM_UI_FLAG_LAYOUT_STABLE |
					View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
				);
				window.setStatusBarColor(Color.TRANSPARENT);
				window.setNavigationBarColor(Color.TRANSPARENT);
			} catch(e) { console.error('Immersive error', e); }
		}
		// #endif

		try {
			await DB.initDB();
			const done = uni.getStorageSync('onboard_done');
			if(!done) this.showOnboarding = true;
		} catch(e) {
			uni.showToast({ title: 'System Init Failed', icon: 'none' });
		}
	},
	onShow() {
		this.themeMode = uni.getStorageSync('theme_mode') || 'AVIATION';
		if (this.currentView === 'PROFILE' && this.$refs.profile) this.$refs.profile.loadUserInfo();
		if (this.currentView === 'DASHBOARD' && this.$refs.dashboard) this.$refs.dashboard.loadData();
	},
	methods: {
		toggleTheme() {
			this.themeMode = this.themeMode === 'AVIATION' ? 'FANTASY' : 'AVIATION';
		},
		handleNavClick(view) {
			this.currentView = view;
		},
		goLogsPage() {
			uni.navigateTo({ url: '/pages/logs/list' });
		},
		onOnboardDone() {
			this.showOnboarding = false;
			const oldView = this.currentView;
			this.currentView = '';
			this.$nextTick(() => { this.currentView = oldView; });
		},
		async onDateClick(ts) {
			try {
				this.targetDate = ts;
				const todayEnd = new Date();
				todayEnd.setHours(23,59,59,999);
				if(ts > todayEnd.getTime()) {
					uni.showToast({ title: 'FUTURE DATE LOCKED', icon: 'none' });
					return;
				}
				const logs = await DB.getLogsByDate(ts);
				this.currentDateLogs = logs;
				
				if(logs.length > 0) {
					this.showLogList = true;
				} else {
					this.editingLog = null;
					this.showLogger = true;
				}
			} catch(e) { console.error(e); }
		},
		async onQuickRecord(ts) {
			try {
				this.targetDate = ts || new Date().getTime();
				const todayEnd = new Date();
				todayEnd.setHours(23,59,59,999);
				if(this.targetDate > todayEnd.getTime()) {
					uni.showToast({ title: 'FUTURE DATE LOCKED', icon: 'none' });
					return;
				}
				const logs = await DB.getLogsByDate(this.targetDate);
				this.currentDateLogs = logs;
				
				if(logs.length >= 3) {
					uni.showToast({ title: '已达上限，记录失败', icon: 'none' });
					return;
				}
				
				if(logs.length > 0) {
					this.showLogList = true;
				} else {
					this.editingLog = null;
					this.showLogger = true;
				}
			} catch(e) { console.error(e); }
		},
		onStopRecording(data) {
			this.editingLog = {
				id: null,
				startTime: data.startTime,
				durationSeconds: data.duration,
				isRealTime: true, // Special flag for Logger.vue
				mode: 'SOLO',
				score: 4,
				notes: ''
			};
			this.showLogList = false;
			this.showLogger = true;
		},
		onEditLog(log) {
			this.editingLog = log;
			this.showLogList = false;
			this.showLogger = true;
		},
		onAddNew() {
			if(this.currentDateLogs.length >= 3) {
				uni.showToast({ title: '已达上限，记录失败', icon: 'none' });
				return;
			}
			this.editingLog = null;
			this.showLogList = false;
			this.showLogger = true;
		},
		async onDeleteLog(log) {
			await DB.deleteLog(log.id);
			// 标记 Resonance 需要刷新
			uni.setStorageSync('resonance_dirty', true);
			await this.refreshAllData();
			const logs = await DB.getLogsByDate(this.targetDate);
			this.currentDateLogs = logs;
			if(logs.length === 0) this.showLogList = false;
		},
		onCancelLogger() {
			this.showLogger = false;
			this.editingLog = null;
		},
		onCancelLogList() {
			this.showLogList = false;
		},
		async onSaveLog(logData) {
			try {
				const todayEnd = new Date();
				todayEnd.setHours(23,59,59,999);
				
				console.log('DEBUG: onSaveLog start', logData.startTime, todayEnd.getTime());

				if(logData.startTime > todayEnd.getTime()) {
					uni.showToast({ title: 'FUTURE DATE ERROR', icon: 'none' });
					return;
				}

				if(this.editingLog && this.editingLog.id) {
					await DB.deleteLog(this.editingLog.id);
					logData.id = this.editingLog.id;
				} else {
					const existingLogs = await DB.getLogsByDate(logData.startTime);
					if(existingLogs.length >= 6) {
						uni.showToast({ title: '已达上限，记录失败', icon: 'none' });
						return;
					}
				}

				await DB.saveLog(logData);
				
				// SUCCESS: Close modal immediately for better UX
				this.showLogger = false;
				this.showLogList = false;
				this.editingLog = null;
				
				uni.showToast({ title: 'SAVED', icon: 'none' });
				
				// 标记 Resonance 需要刷新
				uni.setStorageSync('resonance_dirty', true);
				
				// Refresh data in background
				await this.refreshAllData();
			} catch(e) { 
				console.error('onSaveLog Error:', e);
				uni.showToast({ title: 'Save Error', icon: 'none' });
			}
		},
		async refreshAllData() {
			await this.$nextTick();
			if(this.$refs.dashboard) await this.$refs.dashboard.loadData();
			if(this.$refs.stats) await this.$refs.stats.loadData();
			if(this.showLogList) {
				const logs = await DB.getLogsByDate(this.targetDate);
				this.currentDateLogs = logs;
			}
		},
		async onDataCleared() {
			await this.$nextTick();
			if(this.$refs.dashboard) await this.$refs.dashboard.loadData();
			if(this.$refs.stats) await this.$refs.stats.loadData();
		}
	}
};
</script>

<style scoped>
/* ================== 
   全局容器与背景 
   ================== */
.app-container { 
	width: 100%; height: 100vh; 
	display: flex; flex-direction: column; 
	position: relative; overflow: hidden; 
}
.AVIATION { background-color: #f8fafc; color: #334155; }
.FANTASY { background-color: #0f0518; color: #cbd5e1; }

.bg-layer { position: absolute; inset: 0; z-index: 0; pointer-events: none; overflow: hidden; }

/* 工业网格背景 */
.grid-overlay {
	position: absolute; inset: 0;
	background-image: 
		linear-gradient(rgba(128,128,128,0.03) 1px, transparent 1px),
		linear-gradient(90deg, rgba(128,128,128,0.03) 1px, transparent 1px);
	background-size: 20px 20px;
}

/* 氛围光斑 */
.bg-blob { position: absolute; pointer-events: none; }
.avi-blob { 
	top: -10%; right: -30%; width: 100%; height: 60%; 
	background: radial-gradient(circle, rgba(199,210,254,0.4) 0%, transparent 70%); 
	filter: blur(60px); opacity: 0.6;
}
.fan-bg { 
	bottom: -20%; left: -20%; width: 100%; height: 80%; 
	background: radial-gradient(circle, rgba(88, 28, 135, 0.25) 0%, transparent 70%); 
	filter: blur(80px); 
}

/* 屏幕装饰角标 (Tech Deco) */
.screen-deco {
	position: absolute; width: 40rpx; height: 40rpx; z-index: 10;
	pointer-events: none; opacity: 0.3;
}
.top-left { top: 20rpx; left: 20rpx; border-top: 2px solid currentColor; border-left: 2px solid currentColor; }
.top-right { top: 20rpx; right: 20rpx; border-top: 2px solid currentColor; border-right: 2px solid currentColor; }

/* ================== 
   主滚动区 
   ================== */
.main-scroll { flex: 1; height: 0; z-index: 1; position: relative; }
.scroll-content { padding-bottom: 20px; }
.safe-area-bottom { height: 100px; /* 导航栏避让高度 */ }

/* ================== 
   底部导航控制台 (Navigation Dock) 
   ================== */
.nav-dock-container {
	position: fixed; bottom: 45rpx; left: 0; right: 0;
	display: flex; justify-content: center;
	z-index: 2000; pointer-events: none; 
}

.nav-dock {
	pointer-events: auto;
	height: 140rpx; /* 降低高度，更紧凑 */
	display: flex; align-items: center; justify-content: space-around;
	padding: 0 15rpx;
	border-radius: 50rpx;
	position: relative;
	backdrop-filter: blur(12px);
	transition: all 0.3s ease;
	width: 95%; max-width: 650rpx;
}

/* 航空模式：磨砂玻璃 */
.dock-avi {
	background: rgba(255, 255, 255, 0.85);
	border: 1px solid rgba(255, 255, 255, 1);
	box-shadow: 0 8rpx 30rpx rgba(148, 163, 184, 0.2), inset 0 1px 0 rgba(255,255,255,0.6);
}

/* 奇幻模式：黑曜石板 */
.dock-fan {
	background: rgba(15, 23, 42, 0.8);
	border: 1px solid rgba(255, 255, 255, 0.1);
	box-shadow: 0 8rpx 30rpx rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255,255,255,0.05);
}

/* 导航项 */
.nav-item {
	display: flex; flex-direction: column; align-items: center; justify-content: center;
	position: relative; flex: 1; height: 100%;
}

.nav-icon { 
	font-size: 40rpx; 
	transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1); 
	filter: grayscale(0.8); opacity: 0.6; 
}

.nav-label { 
	font-size: 18rpx; font-weight: 800; margin-top: 6rpx; 
	font-family: 'DIN Alternate', monospace; letter-spacing: 1px;
	opacity: 0.6; transition: all 0.3s;
}

/* 顶部指示灯条 */
.nav-indicator {
	position: absolute; top: 0; width: 30rpx; height: 4rpx;
	background: transparent; border-radius: 0 0 4rpx 4rpx;
	transition: all 0.3s;
}

/* 激活状态 */
.nav-item.active .nav-icon { transform: translateY(-4rpx) scale(1.1); filter: grayscale(0); opacity: 1; }
.nav-item.active .nav-label { opacity: 1; color: inherit; }

/* 航空模式激活 */
.dock-avi .nav-item.active .nav-icon { text-shadow: 0 0 15rpx rgba(79, 70, 229, 0.3); }
.dock-avi .nav-item.active .nav-label { color: #4f46e5; }
.dock-avi .nav-item.active .nav-indicator { background: #4f46e5; box-shadow: 0 2rpx 8rpx rgba(79, 70, 229, 0.4); }

/* 奇幻模式激活 */
.dock-fan .nav-item.active .nav-icon { text-shadow: 0 0 15rpx rgba(251, 191, 36, 0.4); }
.dock-fan .nav-item.active .nav-label { color: #fbbf24; }
.dock-fan .nav-item.active .nav-indicator { background: #fbbf24; box-shadow: 0 2rpx 8rpx rgba(251, 191, 36, 0.4); }

/* ================== 
   页面切换动画 (Vue Transition) 
   Mode: out-in ensures they don't overlap awkwardly in scroll-view
   Speed: 0.2s for snappy feel
   ================== */
.tab-fade-enter-active,
.tab-fade-leave-active {
	transition: opacity 0.2s ease, transform 0.2s ease;
}
.tab-fade-enter, .tab-fade-enter-from {
	opacity: 0;
	transform: translateY(10px);
}
.tab-fade-leave-to, .tab-fade-leave-active {
	opacity: 0;
	transform: translateY(-10px);
}

/* Modal Fade */
.fade-enter-active, .fade-leave-active {
	transition: opacity 0.2s ease;
}
.fade-enter, .fade-leave-to {
	opacity: 0;
}
</style>