// const BASE_URL = 'http://127.0.0.1:8080/api';
// const BASE_URL = 'http://192.168.0.112:8080/api';
const BASE_URL = 'http://101.43.140.191:8080/api';

export function request(options = {}) {
	return new Promise((resolve, reject) => {
		const token = uni.getStorageSync('auth_token') || '';
		const fullUrl = `${BASE_URL}${options.url || ''}`;

		const finalHeader = {
			'Content-Type': 'application/json',
			// Default Auth from storage
			'Authorization': token ? `Bearer ${token}` : '',
			// Caller overrides (e.g. explicitly passing Bearer user_id)
			...(options.header || {})
		};

		console.log(`[Request] ${options.method || 'GET'} ${fullUrl}`, { data: options.data, header: finalHeader });

		uni.request({
			url: fullUrl,
			method: options.method || 'GET',
			data: options.data || {},
			header: finalHeader,
			timeout: options.timeout || 15000,
			success: (res) => {
				const { statusCode, data } = res;

				// Allow 200-299 standard success codes
				if (statusCode >= 200 && statusCode < 300) {
					// Flexible check: if backend uses code=0, check it. If not, assume success.
					if (data && typeof data.code !== 'undefined' && data.code !== 0) {
						// Business Error
						console.error(`[Request] Failed: Code=${data.code}`, data);
						const msg = data.msg || '业务处理失败';
						if (!options.silent) uni.showToast({ title: msg, icon: 'none' });
						reject(new Error(msg));
					} else {
						resolve(data);
					}
				} else {
					console.error(`[Request] HTTP Error: ${statusCode}`, data);
					const msg = (data && data.msg) || `HTTP Error ${statusCode}`;

					// Debug log
					console.log(`[Request] Error handling. Silent=${options.silent}, Msg=${msg}`);

					if (!options.silent) {
						// Extra safeguard: if it's strictly 'no version found', we might want to let the caller handle it (reject) 
						// without a generic HTTP error toast, but here we rely on silent flag.
						uni.showToast({ title: msg, icon: 'none' });
					}
					reject(new Error(msg));
				}
			},
			fail: (err) => {
				console.error('Network error:', err);
				if (!options.silent) uni.showToast({ title: '网络异常', icon: 'none' });
				reject(err);
			}
		});
	});
}

export default request;
