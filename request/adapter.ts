import type { RequestConfig, Response, UploadConfig, DownloadConfig } from './types';

/**
 * 适配器类 - 负责实际发送请求，处理 uni-app 的网络请求 API
 */
export class Adapter {
	/**
	 * 发送请求
	 * @param {RequestConfig} config - 请求配置
	 * @returns {Promise<Response>} 响应对象
	 */
	async request(config : RequestConfig) : Promise<Response> {
		const maxRetries = config.retry ?? 3;
		const retryDelay = config.retryDelay ?? 1000;

		async function attemptRequest(attempt : number) : Promise<Response> {
			return new Promise((resolve, reject) => {
				const {
					url,
					data,
					header,
					method = 'GET',
					timeout,
					dataType = 'json',
					responseType = 'text',
					sslVerify,
					withCredentials,
					firstIpv4,
					signal,
					onProgressUpdate
				} = config;

				const requestTask = uni.request({
					url: config.baseURL ? config.baseURL + url : url,
					data,
					header,
					method,
					timeout,
					dataType,
					responseType,
					sslVerify,
					withCredentials,
					firstIpv4,
					success: (res) => {
						// 检查状态码，4xx和5xx视为错误
						if (res.statusCode >= 400) {
							const err = {
								errMsg: `Request failed with status code ${res.statusCode}`,
								statusCode: res.statusCode
							};
							
							if (attempt < maxRetries) {
								// 显示重试提示
								uni.showLoading({
									title: `正在重试(${attempt + 1}/${maxRetries})`,
									mask: true
								});

								// 延迟后重试
								setTimeout(async () => {
									uni.hideLoading();

									try {
										const result = await attemptRequest(attempt + 1);
										resolve(result);
									} catch (retryErr) {
										reject(retryErr);
									}
								}, retryDelay);
							} else {
								// 重试完毕还是失败，询问用户是否继续
								uni.showModal({
									title: '请求失败',
									content: '网络请求失败，是否继续重试？',
									confirmText: '继续重试',
									cancelText: '取消',
									success: (modalRes) => {
										if (modalRes.confirm) {
											// 继续重试，重新开始计数
											uni.showLoading({
												title: '正在重试(1/3)',
												mask: true
											});
											setTimeout(async () => {
												uni.hideLoading();

												try {
													const result = await attemptRequest(0);
													resolve(result);
												} catch (retryErr) {
													reject(retryErr);
												}
											}, retryDelay);
										} else {
											reject(err);
										}
									}
								});
							}
						} else {
							const response : Response = {
								data: res.data,
								statusCode: res.statusCode,
								header: res.header,
								cookies: res.cookies || [],
								errMsg: res.errMsg,
								config,
								requestTask
							};
							resolve(response);
						}
					},
					fail: async (err) => {
						if (attempt < maxRetries) {
							// 显示重试提示
							uni.showLoading({
								title: `正在重试(${attempt + 1}/${maxRetries})`,
								mask: true
							});

							// 延迟后重试
							await new Promise(resolve => setTimeout(resolve, retryDelay));
							uni.hideLoading();

							try {
								const result = await attemptRequest(attempt + 1);
								resolve(result);
							} catch (retryErr) {
								reject(retryErr);
							}
						} else {
							// 重试完毕还是失败，询问用户是否继续
							uni.showModal({
								title: '请求失败',
								content: '网络请求失败，是否继续重试？',
								confirmText: '继续重试',
								cancelText: '取消',
								success: async (res) => {
									if (res.confirm) {
										// 继续重试，重新开始计数
										uni.showLoading({
											title: '正在重试(1/3)',
											mask: true
										});
										await new Promise(resolve => setTimeout(resolve, retryDelay));
										uni.hideLoading();

										try {
											const result = await attemptRequest(0);
											resolve(result);
										} catch (retryErr) {
											reject(retryErr);
										}
									} else {
										reject(err);
									}
								}
							});
						}
					},
					complete: () => {
						// 清理工作
					}
				});

				// 处理取消请求
				if (signal) {
					signal.addEventListener('abort', () => {
						requestTask.abort();
						reject(new Error('Request aborted'));
					});
				}

				// 处理取消令牌
				if (config.cancelToken && config.cancelToken.promise && typeof config.cancelToken.promise.then === 'function') {
					config.cancelToken.promise.then((reason) => {
						requestTask.abort();
						reject(new Error(reason || 'Request cancelled'));
					});
				}
			});
		}

		return attemptRequest(0);
	}

	/**
	 * 上传文件
	 * @param {UploadConfig} config - 上传配置
	 * @returns {Promise<Response>} 响应对象
	 */
	async upload(config : UploadConfig) : Promise<Response> {
		const maxRetries = config.retry ?? 3;
		const retryDelay = config.retryDelay ?? 1000;

		async function attemptUpload(attempt : number) : Promise<Response> {
			return new Promise((resolve, reject) => {
				const {
					url,
					filePath,
					name,
					files,
					formData,
					header,
					timeout,
					sslVerify,
					withCredentials,
					signal,
					onProgressUpdate
				} = config;

				const uploadTask = uni.uploadFile({
					url: config.baseURL ? config.baseURL + url : url,
					filePath,
					name,
					files,
					formData,
					header,
					timeout,
					sslVerify,
					withCredentials,
					success: (res) => {
						// 检查状态码，4xx和5xx视为错误
						if (res.statusCode >= 400) {
							const err = {
								errMsg: `Upload failed with status code ${res.statusCode}`,
								statusCode: res.statusCode
							};
							
							if (attempt < maxRetries) {
								// 显示重试提示
								uni.showLoading({
									title: `正在重试(${attempt + 1}/${maxRetries})`,
									mask: true
								});

								// 延迟后重试
								setTimeout(async () => {
									uni.hideLoading();

									try {
										const result = await attemptUpload(attempt + 1);
										resolve(result);
									} catch (retryErr) {
										reject(retryErr);
									}
								}, retryDelay);
							} else {
								// 重试完毕还是失败，询问用户是否继续
								uni.showModal({
									title: '上传失败',
									content: '文件上传失败，是否继续重试？',
									confirmText: '继续重试',
									cancelText: '取消',
									success: (modalRes) => {
										if (modalRes.confirm) {
											// 继续重试，重新开始计数
											uni.showLoading({
												title: '正在重试(1/3)',
												mask: true
											});
											setTimeout(async () => {
												uni.hideLoading();

												try {
													const result = await attemptUpload(0);
													resolve(result);
												} catch (retryErr) {
													reject(retryErr);
												}
											}, retryDelay);
										} else {
											reject(err);
										}
									}
								});
							}
						} else {
							let data = res.data;
							try {
								data = JSON.parse(data);
							} catch (e) {
								// 保持原始数据
							}
							const response : Response = {
								data,
								statusCode: res.statusCode,
								header: res.header || {},
								cookies: res.cookies || [],
								errMsg: res.errMsg,
								config,
								uploadTask
							};
							resolve(response);
						}
					},
					fail: async (err) => {
						if (attempt < maxRetries) {
							// 显示重试提示
							uni.showLoading({
								title: `正在重试(${attempt + 1}/${maxRetries})`,
								mask: true
							});

							// 延迟后重试
							await new Promise(resolve => setTimeout(resolve, retryDelay));
							uni.hideLoading();

							try {
								const result = await attemptUpload(attempt + 1);
								resolve(result);
							} catch (retryErr) {
								reject(retryErr);
							}
						} else {
							// 重试完毕还是失败，询问用户是否继续
							uni.showModal({
								title: '上传失败',
								content: '文件上传失败，是否继续重试？',
								confirmText: '继续重试',
								cancelText: '取消',
								success: async (res) => {
									if (res.confirm) {
										// 继续重试，重新开始计数
										uni.showLoading({
											title: '正在重试(1/3)',
											mask: true
										});
										await new Promise(resolve => setTimeout(resolve, retryDelay));
										uni.hideLoading();

										try {
											const result = await attemptUpload(0);
											resolve(result);
										} catch (retryErr) {
											reject(retryErr);
										}
									} else {
										reject(err);
									}
								}
							});
						}
					},
					complete: () => {
						// 清理工作
					}
				});

				// 处理进度更新
				if (onProgressUpdate) {
					uploadTask.onProgressUpdate(onProgressUpdate);
				}

				// 处理取消请求
				if (signal) {
					signal.addEventListener('abort', () => {
						uploadTask.abort();
						reject(new Error('Upload aborted'));
					});
				}

				// 处理取消令牌
				if (config.cancelToken && config.cancelToken.promise && typeof config.cancelToken.promise.then === 'function') {
					config.cancelToken.promise.then((reason) => {
						uploadTask.abort();
						reject(new Error(reason || 'Upload cancelled'));
					});
				}
			});
		}

		return attemptUpload(0);
	}

	/**
	 * 下载文件
	 * @param {DownloadConfig} config - 下载配置
	 * @returns {Promise<Response>} 响应对象
	 */
	async download(config : DownloadConfig) : Promise<Response> {
		const maxRetries = config.retry ?? 3;
		const retryDelay = config.retryDelay ?? 1000;

		async function attemptDownload(attempt : number) : Promise<Response> {
			return new Promise((resolve, reject) => {
				const {
					url,
					filePath,
					header,
					timeout,
					sslVerify,
					withCredentials,
					signal,
					onProgressUpdate
				} = config;

				const downloadTask = uni.downloadFile({
					url: config.baseURL ? config.baseURL + url : url,
					filePath,
					header,
					timeout,
					sslVerify,
					withCredentials,
					success: (res) => {
						// 检查状态码，4xx和5xx视为错误
						if (res.statusCode >= 400) {
							const err = {
								errMsg: `Download failed with status code ${res.statusCode}`,
								statusCode: res.statusCode
							};
							
							if (attempt < maxRetries) {
								// 显示重试提示
								uni.showLoading({
									title: `正在重试(${attempt + 1}/${maxRetries})`,
									mask: true
								});

								// 延迟后重试
								setTimeout(async () => {
									uni.hideLoading();

									try {
										const result = await attemptDownload(attempt + 1);
										resolve(result);
									} catch (retryErr) {
										reject(retryErr);
									}
								}, retryDelay);
							} else {
								// 重试完毕还是失败，询问用户是否继续
								uni.showModal({
									title: '下载失败',
									content: '文件下载失败，是否继续重试？',
									confirmText: '继续重试',
									cancelText: '取消',
									success: (modalRes) => {
										if (modalRes.confirm) {
											// 继续重试，重新开始计数
											uni.showLoading({
												title: '正在重试(1/3)',
												mask: true
											});
											setTimeout(async () => {
												uni.hideLoading();

												try {
													const result = await attemptDownload(0);
													resolve(result);
												} catch (retryErr) {
													reject(retryErr);
												}
											}, retryDelay);
										} else {
											reject(err);
										}
									}
								});
							}
						} else {
							const response : Response = {
								data: { tempFilePath: res.tempFilePath, filePath: res.filePath },
								statusCode: res.statusCode,
								header: res.header || {},
								cookies: res.cookies || [],
								errMsg: res.errMsg,
								config,
								downloadTask
							};
							resolve(response);
						}
					},
					fail: async (err) => {
						if (attempt < maxRetries) {
							// 显示重试提示
							uni.showLoading({
								title: `正在重试(${attempt + 1}/${maxRetries})`,
								mask: true
							});

							// 延迟后重试
							await new Promise(resolve => setTimeout(resolve, retryDelay));
							uni.hideLoading();

							try {
								const result = await attemptDownload(attempt + 1);
								resolve(result);
							} catch (retryErr) {
								reject(retryErr);
							}
						} else {
							// 重试完毕还是失败，询问用户是否继续
							uni.showModal({
								title: '下载失败',
								content: '文件下载失败，是否继续重试？',
								confirmText: '继续重试',
								cancelText: '取消',
								success: async (res) => {
									if (res.confirm) {
										// 继续重试，重新开始计数
										uni.showLoading({
											title: '正在重试(1/3)',
											mask: true
										});
										await new Promise(resolve => setTimeout(resolve, retryDelay));
										uni.hideLoading();

										try {
											const result = await attemptDownload(0);
											resolve(result);
										} catch (retryErr) {
											reject(retryErr);
										}
									} else {
										reject(err);
									}
								}
							});
						}
					},
					complete: () => {
						// 清理工作
					}
				});

				// 处理进度更新
				if (onProgressUpdate) {
					downloadTask.onProgressUpdate(onProgressUpdate);
				}

				// 处理取消请求
				if (signal) {
					signal.addEventListener('abort', () => {
						downloadTask.abort();
						reject(new Error('Download aborted'));
					});
				}

				// 处理取消令牌
				if (config.cancelToken && config.cancelToken.promise && typeof config.cancelToken.promise.then === 'function') {
					config.cancelToken.promise.then((reason) => {
						downloadTask.abort();
						reject(new Error(reason || 'Download cancelled'));
					});
				}
			});
		}

		return attemptDownload(0);
	}
}