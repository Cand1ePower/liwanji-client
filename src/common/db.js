// Requires crypto-js: npm install crypto-js
import CryptoJS from 'crypto-js';
import request from './request.js';

// --- 配置常量 ---
const DB_NAME = 'flight_log_v3'; // 升级为 v3，全新结构
const DB_PATH = '_doc/flight_log_v3.db';
const SECRET_KEY = 'LOCAL_DEVICE_SECRET_KEY_DO_NOT_UPLOAD';
const STORAGE_KEY = 'sage_log_mem_fallback_v3';
const DEVICE_ID_KEY = 'sage_device_id';
const USER_ID_KEY = 'sage_user_id'; // 存储登录后的 UserID

export default {
	isOpen: false,
	_memLogs: [],

	// --- 初始化 ---
	initDB() {
		return new Promise((resolve, reject) => {
			// 1. 预热设备ID
			this.getOrCreateDeviceId();

			// 2. Web 环境或 SQLite 不可用时回退
			if (typeof plus === 'undefined' || !plus.sqlite || typeof plus.sqlite.isOpen !== 'function') {
				console.warn('SQLite not available, using localStorage fallback');
				this._loadMemFromStorage();
				return resolve();
			}

			// 3. SQLite 初始化
			try {
				const openSuccess = () => {
					this.isOpen = true;
					this.createTable().then(resolve).catch(reject);
				};

				if (plus.sqlite.isOpen({ name: DB_NAME })) {
					openSuccess();
				} else {
					plus.sqlite.openDatabase({
						name: DB_NAME,
						path: DB_PATH,
						success: openSuccess,
						fail: (e) => {
							console.error('SQLite Open Failed:', e);
							// Fallback to localStorage
							console.warn('Falling back to localStorage');
							this._loadMemFromStorage();
							resolve();
						}
					});
				}
			} catch (e) {
				console.error('SQLite initialization error:', e);
				// Fallback to localStorage
				console.warn('Falling back to localStorage');
				this._loadMemFromStorage();
				resolve();
			}
		});
	},

	// --- 建表 (Schema 3.0) ---
	createTable() {
		// 包含 user_id 和 meta_json
		const sql = `
            CREATE TABLE IF NOT EXISTS local_logs (
                uuid TEXT PRIMARY KEY,
                user_id INTEGER DEFAULT 0,
                device_id TEXT,
                start_time INTEGER,
                duration INTEGER,
                mode TEXT,
                score INTEGER,
                city TEXT,
                enc_notes TEXT,
                enc_lat TEXT,
                enc_lng TEXT,
                enc_address TEXT,
                enc_items TEXT,
                meta_json TEXT,
                is_synced INTEGER DEFAULT 0
            )
        `;
		return this.executeSql(sql);
	},

	// --- 核心：保存日志 ---
	async saveLog(logData) {
		try {
			// 1. 获取身份信息
			const deviceId = this.getOrCreateDeviceId();
			const userId = uni.getStorageSync(USER_ID_KEY) || 0; // 0 代表游客

			// 2. 组装数据 (Schema 3.0)
			const plain = {
				uuid: logData.id || logData.uuid,
				user_id: userId,
				device_id: deviceId,
				start_time: logData.startTime || Date.now(),
				duration: logData.durationSeconds || 0,
				mode: logData.mode || 'SOLO',
				score: logData.score || 0,
				city: logData.location?.cityName || '',
				// 预留扩展：如果有天气等额外信息，转成 JSON 存入
				meta_json: logData.meta ? JSON.stringify(logData.meta) : '{}'
			};
			console.log('DB SaveLog Debug: plain object =', JSON.stringify(plain));

			const encrypted = {
				enc_notes: this.encrypt(logData.notes || ''),
				// Privacy Flag: If isPrivate is true, force enc_lat to '1' (plaintext)
				enc_lat: logData.isPrivate ? '1' : this.encrypt(String(logData.location?.lat || '')),
				enc_lng: this.encrypt(String(logData.location?.lng || '')),
				enc_address: this.encrypt(logData.location?.address || ''),
				enc_items: this.encrypt(logData.toys || '')
			};

			// 3. Web/localStorage 处理
			if (!this.isOpen) {
				const row = { ...plain, ...encrypted, is_synced: 0 };
				this._memLogs = this._memLogs.filter(r => r.uuid !== row.uuid);
				this._memLogs.push(row);
				this._saveMemToStorage();
				this.syncData();
				return true;
			}

			// 4. SQLite 插入
			const insertSql = `
                INSERT OR REPLACE INTO local_logs VALUES (
                    '${this.escape(plain.uuid)}',
                    ${plain.user_id},
                    '${this.escape(plain.device_id)}',
                    ${plain.start_time},
                    ${plain.duration},
                    '${this.escape(plain.mode)}',
                    ${plain.score},
                    '${this.escape(plain.city)}',
                    '${this.escape(encrypted.enc_notes)}',
                    '${this.escape(encrypted.enc_lat)}',
                    '${this.escape(encrypted.enc_lng)}',
                    '${this.escape(encrypted.enc_address)}',
                    '${this.escape(encrypted.enc_items)}',
                    '${this.escape(plain.meta_json)}',
                    0
                )
            `;
			await this.executeSql(insertSql);

			// 5. 触发同步
			this.syncData();
			return true;
		} catch (e) {
			console.error('Save Log Failed:', e);
			throw e;
		}
	},

	async deleteLog(uuid) {
		console.log('[Delete] Action Triggered (v2)');
		try {
			// 1. 删除本地数据
			if (!this.isOpen) {
				this._memLogs = this._memLogs.filter(r => r.uuid !== uuid);
				this._saveMemToStorage();
			} else {
				await this.executeSql(`DELETE FROM local_logs WHERE uuid = '${this.escape(uuid)}'`);
			}
			console.log('[Delete] Local log deleted:', uuid);

			// 2. 删除云端数据
			try {
				// Network check removed to prevent 'is not iterable' error (handled by request)
				const serverUuid = String(uuid);
				console.log('[Delete] Sending to server:', serverUuid);

				// Ensure user_id is passed as Bearer token for this specific endpoint
				const userId = uni.getStorageSync(USER_ID_KEY) || 0;

				await request({
					url: '/log/delete',
					method: 'POST',
					header: {
						'Authorization': `Bearer ${userId}`
					},
					data: { uuid: serverUuid }
				});
				console.log('[Delete] Server log deleted success');
				uni.showToast({ title: '云端删除成功', icon: 'success' });
			} catch (serverErr) {
				console.error('[Delete] Server log delete failed:', serverErr);
			}

		} catch (e) {
			console.error('Delete Log Failed:', e);
			throw e;
		}
	},

	// --- 核心：同步上云 ---
	async syncData() {
		console.log('[Sync] Starting syncData...');
		// 网络检查 (简单版) - Bypassed for debugging
		/*
		if (typeof uni !== 'undefined' && typeof plus !== 'undefined') {
			const [err, res] = await uni.getNetworkType();
			console.log('[Sync] Network Type:', res ? res.networkType : 'unknown', 'Err:', err);
			if (res && res.networkType === 'none') {
				console.log('[Sync] Abort: No Network');
				return;
			}
		}
		*/

		const pending = await this.getUnsyncedLogs();
		console.log('[Sync] Pending logs count:', pending.length);
		if (!pending.length) return;

		for (const log of pending) {
			try {
				// 构造 Payload (与后端 LogEntry 结构体一一对应)
				const payload = {
					uuid: log.uuid,
					user_id: log.user_id,
					device_id: log.device_id,
					start_time: log.start_time,
					duration: log.duration,
					mode: log.mode,
					score: log.score,
					city: log.city,
					enc_notes: log.enc_notes,
					enc_lat: log.enc_lat,
					enc_lng: log.enc_lng,
					enc_address: log.enc_address,
					enc_items: log.enc_items,
					meta_json: log.meta_json
				};

				console.log(`[Sync] Uploading ${log.uuid} (User:${payload.user_id})`);
				await request({ url: '/log/upload', method: 'POST', data: payload });

				await this._markSynced(log.uuid);
				console.log(`[Sync] Success ${log.uuid}`);
			} catch (e) {
				console.error(`[Sync] Failed ${log.uuid}`, e);
			}
		}
	},

	// --- 辅助方法 ---

	// 获取设备指纹 (游客身份)
	getOrCreateDeviceId() {
		let id = uni.getStorageSync(DEVICE_ID_KEY);
		if (!id) {
			// 生成一个随机ID
			id = 'dev_' + Date.now().toString(36) + Math.random().toString(36).substr(2);
			uni.setStorageSync(DEVICE_ID_KEY, id);
		}
		return id;
	},

	// 数据映射：DB(snake_case) -> App(camelCase)
	_mapRows(rows) {
		return rows.map(row => {
			const isPrivate = row.enc_lat === '1';
			return {
				id: row.uuid,
				uuid: row.uuid,
				userId: row.user_id,
				startTime: row.start_time,
				durationSeconds: Number(row.duration) || 0,
				mode: row.mode,
				score: row.score,
				city: row.city,
				location: {
					cityName: row.city,
					// Special handling for private records
					lat: isPrivate ? 1 : (Number(this.decrypt(row.enc_lat)) || 0),
					lng: Number(this.decrypt(row.enc_lng)) || 0,
					address: this.decrypt(row.enc_address)
				},
				notes: this.decrypt(row.enc_notes),
				toys: this.decrypt(row.enc_items),
				meta: row.meta_json ? JSON.parse(row.meta_json || '{}') : {},
				is_synced: row.is_synced,
				isPrivate: isPrivate // Optional helper
			};
		});
	},

	async getUnsyncedLogs() {
		if (!this.isOpen) return this._memLogs.filter(r => r.is_synced === 0);
		return await this.selectSql(`SELECT * FROM local_logs WHERE is_synced = 0`);
	},

	async _markSynced(uuid) {
		if (!this.isOpen) {
			this._memLogs = this._memLogs.map(r => r.uuid === uuid ? { ...r, is_synced: 1 } : r);
			this._saveMemToStorage();
		} else {
			await this.executeSql(`UPDATE local_logs SET is_synced = 1 WHERE uuid = '${this.escape(uuid)}'`);
		}
	},

	// --- 认领游客日志 (注册时调用) ---
	async claimGuestLogs(newUserId) {
		// Memory Fallback
		if (!this.isOpen) {
			this._memLogs.forEach(log => {
				if (log.user_id === 0) {
					log.user_id = newUserId;
					log.is_synced = 0;
				}
			});
			this._saveMemToStorage();
			return Promise.resolve();
		}

		const sql = `UPDATE local_logs SET user_id = ${newUserId}, is_synced = 0 WHERE user_id = 0`;
		return this.executeSql(sql);
	},


	// --- 获取日志列表 (带 user_id 过滤) ---
	async getStats(mode = 'ALL') {
		let userId = uni.getStorageSync(USER_ID_KEY) || 0;
		let where = `WHERE user_id = ${userId}`;
		if (mode !== 'ALL') where += ` AND mode = '${mode}'`;

		if (!this.isOpen) {
			const target = this._memLogs.filter(r => r.user_id === userId && (mode === 'ALL' || r.mode === mode));
			return {
				totalCount: target.length,
				totalDuration: target.reduce((acc, cur) => acc + (cur.duration || 0), 0)
			};
		}

		const sqlCount = `SELECT COUNT(*) as c FROM local_logs ${where}`;
		const sqlDur = `SELECT SUM(duration) as d FROM local_logs ${where}`;

		const [resC, resD] = await Promise.all([this.selectSql(sqlCount), this.selectSql(sqlDur)]);
		return {
			totalCount: resC[0].c,
			totalDuration: resD[0].d || 0
		};
	},

	// --- 获取日志列表 (带 user_id 过滤) ---
	async getLogs(mode = 'ALL', limit = 50, offset = 0) {
		// 获取当前用户ID (未登录则为 0)
		let userId = uni.getStorageSync(USER_ID_KEY) || 0;

		let whereClause = `WHERE user_id = ${userId}`;
		if (mode !== 'ALL') {
			whereClause += ` AND mode = '${mode}'`;
		}

		const sql = `SELECT * FROM local_logs ${whereClause} ORDER BY start_time DESC LIMIT ${limit} OFFSET ${offset}`;
		return this.selectSql(sql).then(rows => {
			return this._mapRows(rows); // Changed _dbToJs to _mapRows
		});
	},

	// 常用查询接口
	async getLogsByDate(timestamp) {
		const d = new Date(timestamp);
		d.setHours(0, 0, 0, 0);
		const start = d.getTime();
		const end = start + 86400000;

		let userId = uni.getStorageSync(USER_ID_KEY) || 0;
		if (!this.isOpen) {
			const rows = this._memLogs.filter(r => r.user_id === userId && r.start_time >= start && r.start_time < end);
			return this._mapRows(rows);
		}
		const sql = `SELECT * FROM local_logs WHERE user_id = ${userId} AND start_time >= ${start} AND start_time < ${end} ORDER BY start_time DESC`;
		return this.selectSql(sql).then(rows => this._mapRows(rows));
	},

	async getAllLogs() {
		let userId = uni.getStorageSync(USER_ID_KEY) || 0;
		if (!this.isOpen) {
			return this._mapRows([...this._memLogs].filter(r => r.user_id === userId).sort((a, b) => b.start_time - a.start_time));
		}
		return this._mapRows(await this.selectSql(`SELECT * FROM local_logs WHERE user_id = ${userId} ORDER BY start_time DESC`));
	},

	async getAllLogDates() {
		let userId = uni.getStorageSync(USER_ID_KEY) || 0;
		if (!this.isOpen) return this._memLogs.filter(r => r.user_id === userId).map(r => ({ start_timestamp: r.start_time }));

		const sql = `SELECT start_time as start_timestamp FROM local_logs WHERE user_id = ${userId}`;
		return await this.selectSql(sql);
	},

	// --- 清除所有数据 (核选项) ---
	async clearData() {
		// 1. 无论环境如何，先清空内存和LocalStorage回退数据
		this._memLogs = [];
		try { uni.removeStorageSync(STORAGE_KEY); } catch (e) { }

		// 2. 如果是App环境，尝试销毁SQLite表
		if (typeof plus !== 'undefined') {
			try {
				await this.executeSql(`DROP TABLE IF EXISTS local_logs`);
			} catch (e) {
				console.warn('Drop table failed:', e);
			}
		}
	},

	async resetUserAndData() {
		console.log('Resetting...');

		// 1. 清除数据 (Logs)
		await this.clearData();

		try {
			// 2. 清除用户相关缓存，但保留 Onboarding 状态和设备ID
			const keysToRemove = [
				USER_ID_KEY,
				'sage_user_email',
				'sage_user_nickname',
				'auth_token',
				'user_callsign',
				'user_profile',
				// 'onboard_done', // Keep this to prevent re-onboarding
				// DEVICE_ID_KEY // Keep device ID stable
			];
			keysToRemove.forEach(k => uni.removeStorageSync(k));
			console.log('Reset: User session cleared.');
		} catch (e) {
			console.error('Reset: Storage clear failed', e);
		}

		console.log('User logout complete.');
	},

	// --- 底层工具 ---
	// --- 底层工具 ---
	// HBuilderX App环境下，某些版本的 V8 引擎或者 crypto-js 依赖的原生随机数模块有问题
	// 这里降级为简单的 Base64 + XOR 混淆，防止明文存储即可，不再追求银行级加密
	encrypt(text) {
		if (!text) return '';
		// 简单 XOR 混淆 + Base64
		// 注意：这不具备强对抗性，只防君子不防小人
		const key = SECRET_KEY;
		let res = '';
		for (let i = 0; i < text.length; i++) {
			res += String.fromCharCode(text.charCodeAt(i) ^ key.charCodeAt(i % key.length));
		}
		// 转 Base64 避免特殊字符
		return btoa(unescape(encodeURIComponent(res)));
	},
	decrypt(ciphertext) {
		if (!ciphertext) return '';
		try {
			// Base64 解码
			const str = decodeURIComponent(escape(atob(ciphertext)));
			const key = SECRET_KEY;
			let res = '';
			for (let i = 0; i < str.length; i++) {
				res += String.fromCharCode(str.charCodeAt(i) ^ key.charCodeAt(i % key.length));
			}
			return res;
		} catch (e) { return ''; }
	},
	escape(str) {
		if (str === null || str === undefined) return '';
		return String(str).replace(/'/g, "''");
	},
	executeSql(sql) {
		return new Promise((resolve, reject) => {
			if (typeof plus === 'undefined') return resolve();
			plus.sqlite.executeSql({ name: DB_NAME, sql, success: resolve, fail: reject });
		});
	},
	selectSql(sql) {
		return new Promise((resolve, reject) => {
			if (typeof plus === 'undefined') return resolve([]);
			plus.sqlite.selectSql({ name: DB_NAME, sql, success: resolve, fail: reject });
		});
	},
	_loadMemFromStorage() {
		try { this._memLogs = uni.getStorageSync(STORAGE_KEY) || []; } catch (e) { this._memLogs = []; }
	},
	_saveMemToStorage() {
		uni.setStorageSync(STORAGE_KEY, this._memLogs);
	}
};