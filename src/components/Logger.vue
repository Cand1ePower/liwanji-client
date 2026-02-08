<template>
	<view class="page-root">
		<view class="mask" :class="{ 'mask-visible': isVisible, 'mask-closing': isClosing }" @tap="onMaskClick">
			
			<view 
				class="modal" 
				:class="[mode === 'AVIATION' ? 'mod-avi' : 'mod-fan', { 'modal-visible': isVisible, 'modal-closing': isClosing }]" 
				@tap.stop
			>
				<view class="modal-header" @touchstart="onTouchStart" @touchmove.stop.prevent="onTouchMove" @touchend="onTouchEnd">
					<view class="drag-handle"></view>
				</view>

				<scroll-view scroll-y class="modal-body">
					<view class="content-wrapper fade-in" v-if="isContentReady">
						
						<view class="card glass-panel" :class="cardBg">
							<!-- 实时记录模式：只读展示 -->
							<view v-if="editLog && editLog.isRealTime" class="realtime-info">
								<view class="rt-row">
									<view class="rt-item">
										<text class="label">START TIME</text>
										<text class="rt-val">{{ formatTime(editLog.startTime) }}</text>
									</view>
									<view class="rt-arrow">→</view>
									<view class="rt-item">
										<text class="label">END TIME</text>
										<text class="rt-val">{{ formatTime(editLog.startTime + editLog.durationSeconds * 1000) }}</text>
									</view>
								</view>
								<view class="rt-dur">
									<text class="label">TOTAL DURATION</text>
									<view class="val-group">
										<text class="num-big" :class="accentColor">{{ Math.floor(editLog.durationSeconds / 60) }}</text>
										<text class="unit">MIN</text>
										<text class="num-small">{{ editLog.durationSeconds % 60 }}S</text>
									</view>
								</view>
							</view>

							<!-- 普通模式：可调节 -->
							<block v-else>
								<view class="instrument-row">
									<picker mode="time" :value="selectedTime" @change="onTimeChange" class="inst-left">
										<text class="label">{{ mode === 'AVIATION' ? '归航时刻' : '归还时刻' }} (END)</text>
										<view class="val-group">
											<text class="num-big">{{ selectedTime }}</text>
											<text class="icon-indicator">▼</text>
										</view>
									</picker>
									<view class="inst-right">
										<text class="label">{{ mode === 'AVIATION' ? '滞空时长 (DUR)' : '咏唱周期 (CYC)' }}</text>
										<view class="val-group">
											<text class="num-big" :class="accentColor">{{ duration }}</text>
											<text class="unit">MIN</text>
										</view>
									</view>
								</view>
								
								<view class="slider-container">
									<slider 
										class="custom-slider"
										:value="duration" 
										@changing="onDurationChange" 
										@change="onDurationChange" 
										min="1" max="180" step="1" 
										:activeColor="mode === 'AVIATION' ? '#4f46e5' : '#fbbf24'" 
										block-size="24"
										backgroundColor="rgba(128,128,128,0.15)"
									/>
									<view class="ruler-marks"></view>
								</view>
							</block>
						</view>

						<view class="card glass-panel" :class="cardBg">
							<view class="panel-header">
								<text class="label">{{ mode === 'AVIATION' ? '载荷状态' : '魔力强度' }} (LOAD)</text>
								<text class="status-val" :class="accentColor">{{ getScoreTitle(score) }}</text>
							</view>
							<view class="energy-bay">
								<view 
									v-for="i in 5" 
									:key="i" 
									class="energy-slot"
									:class="{ 'active': i <= score, 'fan-active': i <= score && mode === 'FANTASY' }"
									@tap="score = i"
								>
									<text v-if="i <= score" class="slot-icon pop-in">{{ currentEmojiList[score - 1] }}</text>
									<view v-else class="slot-placeholder"></view>
								</view>
							</view>
						</view>

						<view class="toggle-capsule glass-panel" :class="cardBg">
							<view class="capsule-btn" :class="{ 'active': flightMode === 'SOLO', [mode]: true }" @tap="setMode('SOLO')">
								<text class="capsule-txt">{{ mode === 'AVIATION' ? '单机编队 (SOLO)' : '个人研习' }}</text>
							</view>
							<view class="capsule-btn" :class="{ 'active': flightMode === 'COOP', [mode]: true }" @tap="setMode('COOP')">
								<text class="capsule-txt">{{ mode === 'AVIATION' ? '双机联队 (COOP)' : '团队攻略' }}</text>
							</view>
						</view>

						<!-- Private Toggle -->
						<view class="privacy-row" @tap.stop="togglePrivate">
							<!-- DEBUG: Explicit binding -->
							<view 
								class="privacy-check" 
								:class="[mode, isPrivateLog ? 'checked' : '']"
							>
								<text v-if="isPrivateLog">✓</text>
							</view>
							<text class="privacy-label">加密归档 (PRIVATE LOG) [{{ isPrivateLog ? 'ON' : 'OFF' }}]</text>
						</view>

						<view class="card glass-panel input-panel" :class="cardBg">
							<text class="label">黑匣子数据 (LOGS)</text>
							<textarea 
								class="notes-input" 
								:class="mode === 'AVIATION' ? 'input-light' : 'input-dark'"
								v-model="notes" 
								placeholder="记录飞行姿态、气流颠簸或异常读数..." 
								:cursor-spacing="20" 
								:show-confirm-bar="false" 
								:disable-default-padding="true" 
							/>
						</view>

						<view class="safe-area-spacer"></view>
					</view>
				</scroll-view>

				<view class="footer-action">
					<view class="save-btn" :class="mode === 'AVIATION' ? 'btn-avi' : 'btn-fan'" @tap="save" hover-class="btn-hover">
						<text class="save-txt">归档确认</text>
						<view class="shine-effect"></view>
					</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
// UUID 生成工具
function generateUUID() {
	let d = new Date().getTime();
	if (typeof performance !== 'undefined' && typeof performance.now === 'function') d += performance.now();
	return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
		let r = (d + Math.random() * 16) % 16 | 0; d = Math.floor(d / 16);
		return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
	});
}

export default {
	props: ['mode', 'targetDate', 'editLog'],
	data() {
		return {
			isVisible: false, isClosing: false, isContentReady: false,
			duration: 30, flightMode: 'SOLO', score: 4, notes: '', 
			location: {}, 
			selectedTime: '00:00',
			startY: 0, moveY: 0,
			isPrivateLog: false
		};
	},
	computed: {
		cardBg() { return this.mode === 'AVIATION' ? 'bg-light' : 'bg-dark'; },
		accentColor() { return this.mode === 'AVIATION' ? 't-blue' : 't-gold'; },
		currentEmojiList() {
			// 航空模式用天气隐喻，奇幻模式用魔法隐喻
			return this.mode === 'AVIATION' 
				? ['🌫️', '🌧️', '🌤️', '☀️', '🌟'] 
				: ['🕯️', '🧪', '🔮', '✨', '🐲'];
		}
	},
	mounted() {
		console.log('DEBUG: Logger Mounted');
		this.initTime();
		// 延迟触发动画，确保渲染流畅
		setTimeout(() => { this.isVisible = true; }, 50);
		setTimeout(() => { this.isContentReady = true; }, 300);
	},
	watch: {
		editLog: {
			immediate: true,
			handler(log) {
				console.log('DEBUG: Watcher editLog fired', log ? 'Obj' : 'Null', 'Cached:', this.cachedUuid);
				if(log) {
					// 持续更新动态数据 (如时长)
					this.duration = Math.floor((log.durationSeconds || 1800) / 60);
					
					const endTime = new Date((log.startTime || Date.now()) + (log.durationSeconds || 0) * 1000);
					const h = endTime.getHours().toString().padStart(2, '0');
					const m = endTime.getMinutes().toString().padStart(2, '0');
					this.selectedTime = `${h}:${m}`;

					// 仅在切换不同日志时重置编辑状态 (防止 timer 更新覆盖用户输入)
					const logId = log.uuid || log.id;
					console.log('DEBUG: LogId comp:', logId, 'vs', this.cachedUuid);
					
					if(logId !== this.cachedUuid) {
						console.log('DEBUG: New Log detected - Resetting/Init');
						this.cachedUuid = logId;
						
						this.flightMode = log.mode || 'SOLO';
						this.score = log.score || 4;
						this.notes = log.notes || '';
						
						// 复制 location，防止直接引用
						this.location = log.location ? JSON.parse(JSON.stringify(log.location)) : {};
						
						// Check privacy (Init only)
						// 优先使用显式的 isPrivate 字段 (由 db.js _mapRows 提供)，其次检查 lat===1 标记
						this.isPrivateLog = (log.isPrivate === true) || (this.location.lat === 1);
						console.log('DEBUG: Init isPrivateLog =', this.isPrivateLog);
					} else {
						console.log('DEBUG: Skipping init (Same Log)');
					}
				} else {
					// 只有在从未初始化过（undefined）或之前是编辑状态（cachedUuid!=null）时才重置
					// 避免 watcher 重复触发导致的表单重置
					if(this.cachedUuid !== null) {
						console.log('DEBUG: Null log reset');
						this.resetForm();
						this.cachedUuid = null;
					} else {
						console.log('DEBUG: Null log ignored (Already null)');
					}
				}
			}
		}
	},
	methods: {
		initTime() {
			const now = new Date();
			this.selectedTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
		},
		resetForm() {
			console.log('DEBUG: resetForm called');
			this.duration = 20; this.flightMode = 'SOLO'; this.score = 4;
			this.notes = ''; this.location = {}; 
			this.initTime();
			this.isPrivateLog = false;
			this.cachedUuid = null;
		},
		getScoreTitle(s) {
			// 更加“硬核”的评价术语
			const titles = ['推力不足', '姿态平稳', '巡航极佳', '超音速', '传奇记录'];
			return titles[s-1] || '未知';
		},
		onDurationChange(e) { this.duration = e.detail.value; },
		onTimeChange(e) { this.selectedTime = e.detail.value; },
		setMode(m) { this.flightMode = m; },
		togglePrivate() { 
			const now = Date.now();
			if (this.lastToggleTime && (now - this.lastToggleTime < 500)) {
				console.log('DEBUG: Toggle Debounced');
				return;
			}
			this.lastToggleTime = now;
			
			this.isPrivateLog = !this.isPrivateLog; 
			// Safety check: force boolean
			if(typeof this.isPrivateLog !== 'boolean') this.isPrivateLog = !!this.isPrivateLog;
			
			uni.vibrateShort();
			console.log('DEBUG: togglePrivate clicked, new val:', this.isPrivateLog);
		},
		
		save() {
			const base = new Date(this.targetDate || new Date());
			if(this.selectedTime) {
				const [h, m] = this.selectedTime.split(':').map(Number);
				base.setHours(h, m, 0, 0);
			}
			
			// 计算秒数
			let durationSeconds = (Number(this.duration) || 30) * 60;
			
			// FIXED: Explicitly handle UUID generation
			let safeId = null;
			if (this.editLog && this.editLog.id) {
				safeId = this.editLog.id;
			} else {
				safeId = generateUUID();
			}
			console.log('DEBUG: Final safeId=', safeId);

			// Real-time mode: Use exact values
			let finalStartTime, finalDuration;
			if (this.editLog && this.editLog.isRealTime) {
				finalStartTime = this.editLog.startTime;
				finalDuration = this.editLog.durationSeconds;
			} else {
				// Manual mode: Calculate from EndTime - Duration
				finalDuration = (Number(this.duration) || 30) * 60;
				finalStartTime = base.getTime() - finalDuration * 1000;
			}

			const log = {
				id: safeId,
				uuid: safeId, // Explicitly set both id and uuid to be safe
				startTime: finalStartTime, 
				durationSeconds: finalDuration,
				mode: this.flightMode,
				score: this.score,
				location: this.location, // 保留数据结构，虽UI隐藏
				notes: this.notes,
				toys: '',
				isPrivate: this.isPrivateLog // Pass flag to DB
			};
			
			if(!safeId) {
				uni.showToast({ title: 'Error: UUID Gen Failed', icon: 'none' });
				return;
			}
			
			this.$emit('save', log);
		},

		onMaskClick() { this.closeModal(); },
		closeModal() {
			if (this.isClosing) return;
			this.isClosing = true;
			// 等待CSS动画播放完毕 (300ms)
			setTimeout(() => { 
				this.isVisible = false; // 确保状态复位
				this.$emit('cancel'); 
			}, 280);
		},
		
		// 拖拽手势逻辑
		onTouchStart(e) { if(e.touches[0]) this.startY = e.touches[0].clientY; },
		onTouchMove(e) { if(e.touches[0]) this.moveY = e.touches[0].clientY - this.startY; },
		onTouchEnd() { 
			if(this.moveY > 80) this.closeModal(); 
			this.startY = 0; this.moveY = 0; 
		},
		formatTime(ts) {
			const d = new Date(ts);
			return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
		}
	}
};
</script>

<style scoped>
/* ================== 
   1. 核心容器与动画 
   ================== */
.mask { 
	position: fixed; inset: 0; z-index: 3000; 
	background: rgba(0,0,0,0); 
	display: flex; align-items: flex-end; 
	transition: background 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
	pointer-events: none; 
}
.mask-visible { background: rgba(0,0,0,0.5); backdrop-filter: blur(4px); pointer-events: auto; }
.mask-closing { background: rgba(0,0,0,0); backdrop-filter: blur(0); pointer-events: none; }

.modal { 
	width: 100%; height: 85vh; 
	border-radius: 48rpx 48rpx 0 0; 
	position: relative; z-index: 3001; overflow: hidden; 
	transform: translateY(100%); 
	transition: transform 0.3s cubic-bezier(0.2, 0.9, 0.2, 1.05); /* 微弱的回弹感 */
	box-shadow: 0 -10rpx 60rpx rgba(0,0,0,0.15);
}
.modal-visible { transform: translateY(0); }
.modal-closing { transform: translateY(100%); transition: transform 0.25s ease-in; }

.fade-in { animation: fadeIn 0.4s ease-out forwards; opacity: 0; }
@keyframes fadeIn { from { opacity: 0; transform: translateY(20rpx); } to { opacity: 1; transform: translateY(0); } }

/* ================== 
   2. 主题质感 (Glassmorphism)
   ================== */
.mod-avi { background: #f1f5f9; color: #334155; }
.mod-fan { background: #0f172a; color: #cbd5e1; }

.bg-light { 
	background: rgba(255, 255, 255, 0.85); 
	border: 1px solid rgba(255, 255, 255, 1);
	box-shadow: 0 4rpx 20rpx rgba(148, 163, 184, 0.1), inset 0 0 0 1px rgba(255,255,255,0.6);
}
.bg-dark { 
	background: rgba(30, 41, 59, 0.6); 
	border: 1px solid rgba(255, 255, 255, 0.08);
	box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255,255,255,0.05);
}

.t-blue { color: #4f46e5; text-shadow: 0 0 20rpx rgba(79, 70, 229, 0.15); }
.t-gold { color: #fbbf24; text-shadow: 0 0 15rpx rgba(251, 191, 36, 0.2); }

/* ================== 
   3. 布局细节 
   ================== */
.modal-header { position: absolute; top: 0; left: 0; right: 0; height: 30px; z-index: 3002; }
.drag-handle { 
	width: 80rpx; height: 8rpx; 
	background: rgba(128,128,128,0.3); 
	border-radius: 10rpx; margin: 24rpx auto; 
}
.modal-body { position: absolute; top: 30px; left: 0; right: 0; bottom: 0; width: 100%; }
.content-wrapper { padding: 10rpx 40rpx 40rpx; } 

.card { padding: 32rpx; border-radius: 40rpx; margin-bottom: 24rpx; position: relative; }
.label { 
	font-size: 22rpx; opacity: 0.5; font-weight: 800; letter-spacing: 2rpx; text-transform: uppercase; 
	margin-bottom: 12rpx; display: block; font-family: sans-serif;
}

/* --- 仪表盘 (时间+时长) --- */
.instrument-row { display: flex; align-items: flex-end; margin-bottom: 30rpx; }
.inst-left { flex: 1; border-right: 2rpx solid rgba(128,128,128,0.15); padding-right: 20rpx; }
.inst-right { flex: 1; padding-left: 30rpx; }

.val-group { display: flex; align-items: baseline; }
.num-big { font-size: 60rpx; font-weight: 900; line-height: 1; font-family: 'DIN Alternate', 'Impact', sans-serif; letter-spacing: -1px; }
.unit { font-size: 22rpx; margin-left: 8rpx; opacity: 0.6; font-weight: 700; }
.num-small { font-size: 26rpx; margin-left: 12rpx; font-weight: 700; opacity: 0.8; align-self: baseline; }
.icon-indicator { font-size: 20rpx; opacity: 0.3; margin-left: 10rpx; transform: rotate(90deg); }

/* --- 实时模式专用 --- */
.realtime-info { width: 100%; display: flex; flex-direction: column; gap: 30rpx; padding-bottom: 20rpx; }
.rt-row { display: flex; justify-content: space-between; align-items: center; }
.rt-item { display: flex; flex-direction: column; align-items: center; background: rgba(0,0,0,0.03); padding: 12rpx 24rpx; border-radius: 16rpx; width: 40%; }
.rt-val { font-family: 'DIN Alternate', monospace; font-size: 32rpx; font-weight: 900; }
.rt-arrow { font-weight: 900; opacity: 0.3; }
.rt-dur { display: flex; flex-direction: column; align-items: center; border-top: 1px dashed rgba(128,128,128,0.2); padding-top: 20rpx; }

/* --- 滑块与刻度线 --- */
.slider-container { position: relative; padding-bottom: 10rpx; }
.custom-slider { margin: 0; height: 40px; }
.ruler-marks {
	position: absolute; bottom: 0; left: 10rpx; right: 10rpx; height: 8rpx;
	background-image: linear-gradient(90deg, rgba(128,128,128,0.3) 1px, transparent 1px);
	background-size: 5% 100%; /* 每隔5%绘制一条刻度线 */
	opacity: 0.5;
}

/* --- 载荷评估 (凹槽感) --- */
.panel-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20rpx; }
.status-val { font-size: 26rpx; font-weight: 800; letter-spacing: 1px; }
.energy-bay { 
	display: flex; justify-content: space-between; gap: 16rpx;
	padding: 12rpx; border-radius: 32rpx;
}
/* 凹槽背景 */
.mod-avi .energy-bay { background: rgba(203, 213, 225, 0.4); box-shadow: inset 0 2rpx 6rpx rgba(0,0,0,0.06); }
.mod-fan .energy-bay { background: rgba(0, 0, 0, 0.2); box-shadow: inset 0 2rpx 10rpx rgba(0,0,0,0.3); border: 1px solid rgba(255,255,255,0.02); }

.energy-slot { 
	flex: 1; aspect-ratio: 1; border-radius: 24rpx; 
	display: flex; align-items: center; justify-content: center; position: relative; 
	transition: all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.slot-placeholder { width: 10rpx; height: 10rpx; background: rgba(128,128,128,0.2); border-radius: 50%; }

/* 激活状态 */
.energy-slot.active { background: #fff; transform: scale(1.05); box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.1); }
.mod-avi .energy-slot.active { color: #4f46e5; }
.energy-slot.fan-active { background: rgba(255,255,255,0.1); box-shadow: 0 0 20rpx rgba(251, 191, 36, 0.25); color: #fbbf24; }

.slot-icon { font-size: 40rpx; line-height: 1; }
.pop-in { animation: pop 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275); }

/* --- 胶囊切换 --- */
.toggle-capsule { display: flex; padding: 10rpx; border-radius: 30rpx; gap: 10rpx; margin-bottom: 24rpx; }
.mod-avi .toggle-capsule { background: #e2e8f0; }
.mod-fan .toggle-capsule { background: rgba(0,0,0,0.2); border: 1px solid rgba(255,255,255,0.05); }

.capsule-btn { 
	flex: 1; height: 80rpx; border-radius: 22rpx; 
	display: flex; align-items: center; justify-content: center; 
	opacity: 0.5; transition: all 0.3s;
}
.capsule-btn.active { opacity: 1; background: #fff; box-shadow: 0 4rpx 12rpx rgba(0,0,0,0.08); transform: translateY(-1px); }
.mod-fan .capsule-btn.active { background: rgba(255,255,255,0.1); color: #fbbf24; }
.capsule-txt { font-size: 24rpx; font-weight: 800; letter-spacing: 1px; }

/* --- 隐私选项 --- */
.privacy-row { 
	display: flex; align-items: center; margin-bottom: 24rpx; padding: 10rpx; 
	opacity: 0.8; transition: opacity 0.2s;
}
.privacy-row:active { opacity: 1; transform: scale(0.98); }

.privacy-check { 
	width: 36rpx; height: 36rpx; border-radius: 8rpx; border: 2px solid currentColor; 
	margin-right: 12rpx; display: flex; align-items: center; justify-content: center;
	font-size: 24rpx; transition: all 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}
.privacy-check.AVIATION { border-color: #334155; color: #334155; }
.privacy-check.FANTASY { border-color: #cbd5e1; color: #cbd5e1; }

.privacy-check.checked { background: #334155; color: #fff; transform: scale(1.1); border-color: transparent; }
.FANTASY .privacy-check.checked { background: #cbd5e1; color: #0f172a; }
.privacy-label { font-size: 22rpx; font-weight: 800; letter-spacing: 1px; }

/* --- 输入框 --- */
.input-panel { padding-bottom: 10rpx; }
.notes-input { width: 100%; height: 160rpx; font-size: 28rpx; line-height: 1.5; margin-top: 10rpx; }
.input-light { color: #334155; }
.input-dark { color: #cbd5e1; }
.safe-area-spacer { height: 180rpx; }

/* --- 底部按钮 --- */
.footer-action { 
	position: absolute; bottom: 0; left: 0; right: 0; padding: 0 40rpx 50rpx 40rpx; z-index: 1005; 
	background: linear-gradient(to top, rgba(255,255,255,1) 20%, rgba(255,255,255,0) 100%); 
}
.mod-fan .footer-action { background: linear-gradient(to top, #0f172a 20%, rgba(15, 23, 42, 0) 100%); }

.save-btn { 
	width: 100%; height: 110rpx; border-radius: 36rpx; 
	display: flex; align-items: center; justify-content: center; 
	position: relative; overflow: hidden;
	box-shadow: 0 16rpx 32rpx rgba(0,0,0,0.15);
	transition: transform 0.1s;
}
.save-btn:active { transform: scale(0.98); }
.btn-avi { background: #1e293b; color: #fff; }
.btn-fan { background: #fbbf24; color: #1e293b; }
.save-txt { font-size: 34rpx; font-weight: 900; letter-spacing: 6rpx; z-index: 2; }

/* 流光动效 */
.shine-effect {
	position: absolute; top: 0; left: -100%; width: 50%; height: 100%;
	background: linear-gradient(90deg, transparent, rgba(255,255,255,0.25), transparent);
	transform: skewX(-20deg);
	animation: shine 4s infinite;
}
@keyframes shine { 0% { left: -100%; } 20% { left: 200%; } 100% { left: 200%; } }
@keyframes pop { 0% { transform: scale(0.5); } 80% { transform: scale(1.1); } 100% { transform: scale(1); } }
</style>