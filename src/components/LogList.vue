<template>
	<view class="mask" :class="{ 'mask-closing': isClosing, 'mask-visible': isVisible }" @click="onMaskClick">
		<view 
			class="modal" 
			:class="[
				mode === 'AVIATION' ? 'mod-avi' : 'mod-fan',
				{ 'modal-closing': isClosing, 'modal-visible': isVisible }
			]" 
			@click.stop
		>
			<!-- Swipe Handle -->
			<view 
				class="drag-handle-area"
				@touchstart="onTouchStart"
				@touchmove.stop.prevent="onTouchMove"
				@touchend="onTouchEnd"
			>
				<view class="drag-handle"></view>
			</view>
			
			<view class="mod-header">
				<text class="mod-title">{{ mode === 'AVIATION' ? '飞行记录' : '咏唱记录' }}</text>
				<view class="close-btn" @tap="closeModal">
					<text class="close-icon">✕</text>
				</view>
			</view>

			<view class="date-info" :class="cardBg">
				<text class="date-text">{{ dateText }}</text>
				<text class="count-text">{{ logs.length }}/3</text>
			</view>

			<!-- Log List Container -->
			<view class="scroll-container">
				<view class="content-wrapper">
					<view 
						v-for="(log, idx) in logs" 
						:key="log.id"
						class="log-item" 
						:class="itemClass"
						@tap="editLog(log)"
					>
						<view class="log-left">
							<view class="log-time">{{ formatTime(log.startTime) }} - {{ getModeText(log.mode) }}</view>
							<view class="log-info">
								<text class="log-duration">{{ (Number(log.durationSeconds || 0) / 60).toFixed(0) }}分钟</text>
								<text class="log-score">⭐{{ log.score }}</text>
							</view>
						</view>
						<view class="log-actions">
							<view class="delete-btn-area" @tap.stop="deleteLog(log)">
								<text class="delete-text">删除</text>
							</view>
						</view>
					</view>

					<!-- Add New Button -->
					<view 
						v-if="logs.length < 3"
						class="add-btn" 
						:class="mode === 'AVIATION' ? 'btn-avi' : 'btn-fan'"
						@tap="addNew"
					>
						<text class="add-icon">+</text>
						<text class="add-text">添加新记录</text>
					</view>

					<view v-if="logs.length === 0" class="empty-state">
						<text class="empty-text">暂无记录</text>
						<view 
							class="add-btn" 
							:class="mode === 'AVIATION' ? 'btn-avi' : 'btn-fan'"
							@tap="addNew"
						>
							<text class="add-icon">+</text>
							<text class="add-text">添加第一条记录</text>
						</view>
					</view>
					
					<view style="height: 50px;"></view>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
export default {
	props: ['mode', 'targetDate', 'logs'],
	data() {
		return {
			// Animation
			isVisible: false,
			isClosing: false,
			
			startY: 0,
			moveY: 0
		}
	},
	mounted() {
		setTimeout(() => {
			this.isVisible = true;
		}, 50);
	},
	computed: {
		cardBg() { return this.mode === 'AVIATION' ? 'bg-light' : 'bg-dark'; },
		itemClass() { return this.mode === 'AVIATION' ? 'item-avi' : 'item-fan'; },
		formatTime() {
			return (timestamp) => {
				const d = new Date(timestamp);
				// Show Month-Day Hour:Minute, e.g. "05-20 14:30"
				const mo = (d.getMonth()+1).toString().padStart(2, '0');
				const da = d.getDate().toString().padStart(2, '0');
				const ho = d.getHours().toString().padStart(2, '0');
				const mi = d.getMinutes().toString().padStart(2, '0');
				return `${mo}-${da} ${ho}:${mi}`;
			};
		},
		dateText() {
			const d = new Date(this.targetDate);
			return d.toLocaleDateString('zh-CN', { 
				year: 'numeric', 
				month: 'long', 
				day: 'numeric',
				weekday: 'long'
			});
		}
	},
	methods: {
		closeModal() {
			if (this.isClosing) return;
			this.isClosing = true;
			this.isVisible = false;
			setTimeout(() => {
				this.$emit('cancel');
			}, 300);
		},
		onMaskClick() {
			this.closeModal();
		},
		onTouchStart(e) {
			if(e.touches && e.touches[0]) {
				this.startY = e.touches[0].clientY;
			}
		},
		onTouchMove(e) {
			if(e.touches && e.touches[0]) {
				this.moveY = e.touches[0].clientY - this.startY;
			}
		},
		onTouchEnd(e) {
			if(this.moveY > 50) {
				this.closeModal();
			}
			this.startY = 0;
			this.moveY = 0;
		},
		formatTime(timestamp) {
			const d = new Date(timestamp);
			// Show Month-Day Hour:Minute, e.g. "05-20 14:30"
			const mo = (d.getMonth()+1).toString().padStart(2, '0');
			const da = d.getDate().toString().padStart(2, '0');
			const ho = d.getHours().toString().padStart(2, '0');
			const mi = d.getMinutes().toString().padStart(2, '0');
			return `${mo}-${da} ${ho}:${mi}`;
		},
		getModeText(mode) {
			return mode === 'SOLO' 
				? (this.mode === 'AVIATION' ? '单机编队' : '魔术锻炼')
				: (this.mode === 'AVIATION' ? '双机联队' : '迷宫攻略');
		},
		editLog(log) {
			this.$emit('edit', log);
		},
		deleteLog(log) {
			uni.showModal({
				title: '确认删除',
				content: '确定要删除这条记录吗？',
				success: (res) => {
					if(res.confirm) {
						this.$emit('delete', log);
					}
				}
			});
		},
		addNew() {
			this.$emit('add');
		}
	}
};
</script>

<style scoped>
/* Animation Styles */
.mask { 
	position: fixed; 
	inset: 0; 
	background: rgba(0,0,0,0); 
	z-index: 3000; 
	display: flex; 
	align-items: flex-end; 
	transition: background 0.3s ease;
	pointer-events: none;
}
.mask-visible { background: rgba(0,0,0,0.4); pointer-events: auto; }
.mask-closing { background: rgba(0,0,0,0); pointer-events: none; }

.modal { 
	width: 100%; 
	height: 85vh; 
	border-top-left-radius: 40px; 
	border-top-right-radius: 40px; 
	display: flex; 
	flex-direction: column;
	position: relative;
	transform: translateY(100%);
	transition: transform 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
}
.modal-visible { transform: translateY(0); }
.modal-closing { transform: translateY(100%); }

.mod-avi { background: #fff; color: #333; }
.mod-fan { background: #1a0b21; color: #ccc; }

.drag-handle-area {
	width: 100%;
	height: 30px;
	display: flex;
	justify-content: center;
	align-items: center;
	margin-bottom: 10px;
    flex-shrink: 0;
}
.drag-handle { width: 40px; height: 5px; background: rgba(128,128,128,0.3); border-radius: 3px; }

.mod-header { 
    display: flex; 
    justify-content: space-between; 
    align-items: center; 
    padding: 0 30px 10px;
    flex-shrink: 0;
}
.mod-title { font-size: 24px; font-weight: 900; }
.close-btn { 
	padding: 10px; 
	display: flex; 
	align-items: center; 
	justify-content: center;
	opacity: 0.5;
    width: 44px;
    height: 44px;
}
.close-icon { font-size: 20px; font-weight: bold; }

.date-info { 
    padding: 15px 20px; margin: 0 30px 20px; border-radius: 15px; 
    display: flex; justify-content: space-between; align-items: center; 
    flex-shrink: 0;
}
.bg-light { background: #f1f5f9; }
.bg-dark { background: rgba(255,255,255,0.05); }
.date-text { font-size: 16px; font-weight: bold; }
.count-text { font-size: 14px; opacity: 0.6; }

/* Scroll Container */
.scroll-container {
    flex: 1;
    width: 100%;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
}
.content-wrapper {
    padding: 0 30px 20px;
}

.log-item { 
	padding: 15px; 
	border-radius: 15px; 
	margin-bottom: 10px; 
	display: flex; 
	justify-content: space-between; 
	align-items: center;
	transition: transform 0.1s;
    position: relative; z-index: 1;
}
.log-item:active { transform: scale(0.98); }
.item-avi { background: #f1f5f9; }
.item-fan { background: rgba(255,255,255,0.05); }

.log-left { flex: 1; }
.log-time { font-size: 12px; opacity: 0.6; margin-bottom: 5px; }
.log-info { display: flex; gap: 10px; align-items: center; }
.log-mode { font-size: 14px; font-weight: bold; }
.log-duration { font-size: 12px; opacity: 0.7; }
.log-score { font-size: 12px; }

.log-actions { display: flex; gap: 15px; align-items: center; }
.delete-btn-area { padding: 10px; } 
.delete-text { font-size: 14px; color: #ef4444; opacity: 0.8; }

.add-btn { 
	padding: 20px; 
	border-radius: 15px; 
	text-align: center; 
	margin-top: 10px;
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 10px;
    position: relative; z-index: 1;
}
.btn-avi { background: #4f46e5; color: #fff; }
.btn-fan { background: #fbbf24; color: #000; }
.add-icon { font-size: 24px; font-weight: bold; }
.add-text { font-size: 16px; font-weight: bold; }

.empty-state { text-align: center; padding: 40px 20px; }
.empty-text { font-size: 14px; opacity: 0.5; display: block; margin-bottom: 20px; }
</style>
