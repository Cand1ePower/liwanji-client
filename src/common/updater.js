
import request from './request.js';

/**
 * 检查应用更新
 * @param {boolean} silence 是否静默检查（不显示"已是最新"提示）
 */
export async function checkUpdate(silence = false) {
	// #ifdef APP-PLUS
	plus.runtime.getProperty(plus.runtime.appid, async (widgetInfo) => {
		const currentVersion = widgetInfo.version;
		const currentBuild = Number(widgetInfo.versionCode);
		const platform = uni.getSystemInfoSync().platform;

		console.log(`[Updater] Current: ${currentVersion} (${currentBuild}), Platform: ${platform}, SilentMode=${silence}`);

		try {
			const res = await request({
				url: '/system/check_update',
				method: 'GET',
				data: { platform: platform },
				silent: silence
			});

			// Code 0 means success, data contains version info
			if (res && res.code === 0 && res.data) {
				const remote = res.data;
				const remoteBuild = Number(remote.build_number);

				console.log(`[Updater] Remote: ${remote.version} (${remoteBuild})`);

				if (remoteBuild > currentBuild) {
					uni.showModal({
						title: `发现新版本 ${remote.version}`,
						content: remote.content || '修复了一些已知问题',
						showCancel: !remote.is_force,
						confirmText: '立即更新',
						success: (modalRes) => {
							if (modalRes.confirm) {
								startDownload(remote.download_url);
							} else if (remote.is_force) {
								// Force update: if user cancels (Android back button), maybe exit or re-prompt? 
								// Since showCancel is false, they can't click cancel button, but standard modal might be dismissable.
								// For now, simple standard modal is fine.
							}
						}
					});
				} else {
					if (!silence) uni.showToast({ title: '已是最新版本', icon: 'none' });
				}
			} else {
				// If response is invalid (e.g. 404 or empty data), just ignore in silent mode
				if (!silence) uni.showToast({ title: '已是最新版本', icon: 'none' });
			}
		} catch (e) {
			console.error('[Updater] Check failed', e);
			// In silent mode, we do NOT show 'Check failed' toast
			if (!silence) {
				// If the error message indicates no version found, show a friendly tip
				if (e.message && e.message.includes('no version found')) {
					uni.showToast({ title: '未检测到新版本，目前为最新', icon: 'none' });
				} else {
					uni.showToast({ title: '检查失败', icon: 'none' });
				}
			}
		}
	});
	// #endif

	// #ifndef APP-PLUS
	if (!silence) {
		uni.showToast({ title: '仅App端支持', icon: 'none' });
	}
	// #endif
}

/**
 * 开始下载更新包
 * @param {string} url 下载地址
 */
function startDownload(url) {
	uni.showLoading({
		title: '正在下载...',
		mask: true
	});

	const dtask = uni.downloadFile({
		url: url,
		success: (downloadResult) => {
			if (downloadResult.statusCode === 200) {
				plus.runtime.install(downloadResult.tempFilePath, {
					force: false
				}, () => {
					uni.hideLoading();
					// 安装成功，重启应用
					plus.runtime.restart();
				}, (e) => {
					uni.hideLoading();
					uni.showToast({
						title: '安装失败: ' + JSON.stringify(e),
						icon: 'none'
					});
				});
			}
		},
		fail: (err) => {
			uni.hideLoading();
			uni.showToast({
				title: '下载失败',
				icon: 'none'
			});
		}
	});

	// 监控下载进度
	dtask.onProgressUpdate((res) => {
		// 可以选择在这里更新 UI 进度条
		// console.log('下载进度' + res.progress);
		// uni.showLoading 无法动态更新文字，这里简单处理
	});
}

/**
 * 获取本地版本信息
 */
export function getLocalVersion() {
	return new Promise((resolve) => {
		// #ifdef APP-PLUS
		plus.runtime.getProperty(plus.runtime.appid, (info) => {
			resolve(info.version);
		});
		// #endif
		// #ifndef APP-PLUS
		resolve('1.0.0 (Dev)');
		// #endif
	});
}

export default {
	checkUpdate,
	getLocalVersion
};
