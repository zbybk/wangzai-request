import type { RequestConfig, Response, UploadConfig, DownloadConfig, UniRequestConfig, CancelTokenSource } from './types';
import { InterceptorHandler } from './interceptor';
import { Adapter } from './adapter';

/**
 * UniRequest 类 - 封装了 uni-app 的网络请求功能，提供了更强大、更灵活的请求能力
 * 支持请求/响应拦截器、重复请求取消、请求配置合并等特性
 */
export class UniRequest {
	/**
	 * 默认配置
	 * @private
	 */
	private defaults : UniRequestConfig = {
		// baseURL: '', // 配置基础URL
		timeout: 60000, // 默认超时时间：60秒
		dataType: 'json', // 默认数据类型：json
		responseType: 'text', // 默认响应类型：text
		header: {
			'Content-Type': 'application/json' // 默认请求头
		}
		// 可继续添加自定义请求头或其他信息
	};

	/**
	 * 拦截器处理器
	 * @private
	 */
	private interceptors = new InterceptorHandler();

	/**
	 * 请求适配器，负责实际发送请求
	 * @private
	 */
	private adapter = new Adapter();

	/**
	 * 待处理的请求任务池
	 * @private
	 */
	private pendingTasks = new Map<string, UniApp.RequestTask | UniApp.UploadTask | UniApp.DownloadTask>();

	/**
	 * 构造函数
	 * @param {UniRequestConfig} config - 可选的配置参数
	 */
	constructor(config ?: UniRequestConfig) {
		if (config) {
			this.defaults = this.mergeConfig(this.defaults, config);
		}
	}

	/**
	 * 合并配置对象
	 * @private
	 * @param {any} target - 目标配置对象
	 * @param {any} source - 源配置对象
	 * @returns {any} 合并后的配置对象
	 */
	private mergeConfig(target : any, source : any) : any {
		if (!source) return target;

		const merged = { ...target };

		for (const key in source) {
			if (source.hasOwnProperty(key)) {
				if (key === 'header' && typeof source[key] === 'object') {
					// 特殊处理 header，合并而不是覆盖
					merged[key] = { ...merged[key], ...source[key] };
				} else if (typeof source[key] === 'object' && source[key] !== null && !Array.isArray(source[key])) {
					// 递归合并嵌套对象
					merged[key] = this.mergeConfig(merged[key] || {}, source[key]);
				} else {
					// 直接覆盖简单值
					merged[key] = source[key];
				}
			}
		}

		return merged;
	}

	/**
	 * 生成任务唯一标识
	 * @private
	 * @param {RequestConfig | UploadConfig | DownloadConfig} config - 请求配置
	 * @returns {string} 任务唯一标识
	 */
	private generateTaskKey(config : RequestConfig | UploadConfig | DownloadConfig) : string {
		const url = config.baseURL ? config.baseURL + config.url : config.url;
		const method = (config as RequestConfig).method || 'GET';
		const data = JSON.stringify((config as RequestConfig).data || {});
		return `${method}:${url}:${data}`;
	}

	/**
	 * 发送请求
	 * @param {RequestConfig<T>} config - 请求配置
	 * @returns {Promise<Response<T>>} 响应对象
	 */
	async request<T = any>(config : RequestConfig<T>) : Promise<Response<T>> {
		// 合并配置
		const mergedConfig = this.mergeConfig(this.defaults, config);

		try {
			// 运行请求拦截器
			const interceptedConfig = await this.interceptors.runRequestInterceptors(mergedConfig);

			// 自动取消重复请求
			const taskKey = this.generateTaskKey(interceptedConfig);
			const existingTask = this.pendingTasks.get(taskKey);
			if (existingTask) {
				existingTask.abort();
			}

			// 发送请求
			const response = await this.adapter.request(interceptedConfig);

			// 添加到任务池
			if (response.requestTask) {
				this.pendingTasks.set(taskKey, response.requestTask);
			}

			// 从任务池移除
			this.pendingTasks.delete(taskKey);

			// 运行响应拦截器
			const interceptedResponse = await this.interceptors.runResponseInterceptors(response);

			// 处理响应数据转换
			if (interceptedConfig.transformResponse) {
				interceptedResponse.data = interceptedConfig.transformResponse(interceptedResponse.data);
			}

			return interceptedResponse as Response<T>;
		} catch (error) {
			// 运行响应错误拦截器
			const interceptedError = await this.interceptors.runResponseErrorInterceptors(error);
			throw interceptedError;
		}
	}

	/**
	 * 上传文件
	 * @param {UploadConfig} config - 上传配置
	 * @returns {Promise<Response<T>>} 响应对象
	 */
	async upload<T = any>(config : UploadConfig) : Promise<Response<T>> {
		const mergedConfig = this.mergeConfig(this.defaults, config);

		try {
			const interceptedConfig = await this.interceptors.runRequestInterceptors(mergedConfig);
			const response = await this.adapter.upload(interceptedConfig);
			const interceptedResponse = await this.interceptors.runResponseInterceptors(response);
			return interceptedResponse as Response<T>;
		} catch (error) {
			const interceptedError = await this.interceptors.runResponseErrorInterceptors(error);
			throw interceptedError;
		}
	}

	/**
	 * 下载文件
	 * @param {DownloadConfig} config - 下载配置
	 * @returns {Promise<Response<T>>} 响应对象
	 */
	async download<T = any>(config : DownloadConfig) : Promise<Response<T>> {
		const mergedConfig = this.mergeConfig(this.defaults, config);

		try {
			const interceptedConfig = await this.interceptors.runRequestInterceptors(mergedConfig);
			const response = await this.adapter.download(interceptedConfig);
			const interceptedResponse = await this.interceptors.runResponseInterceptors(response);
			return interceptedResponse as Response<T>;
		} catch (error) {
			const interceptedError = await this.interceptors.runResponseErrorInterceptors(error);
			throw interceptedError;
		}
	}

	/**
	 * GET 请求
	 * @param {string} url - 请求地址
	 * @param {RequestConfig<T>} config - 请求配置
	 * @returns {Promise<Response<T>>} 响应对象
	 */
	get<T = any>(url : string, config ?: RequestConfig<T>) : Promise<Response<T>> {
		return this.request({ ...config, url, method: 'GET' });
	}

	/**
	 * POST 请求
	 * @param {string} url - 请求地址
	 * @param {any} data - 请求数据
	 * @param {RequestConfig<T>} config - 请求配置
	 * @returns {Promise<Response<T>>} 响应对象
	 */
	post<T = any>(url : string, data ?: any, config ?: RequestConfig<T>) : Promise<Response<T>> {
		return this.request({ ...config, url, method: 'POST', data });
	}

	/**
	 * PUT 请求
	 * @param {string} url - 请求地址
	 * @param {any} data - 请求数据
	 * @param {RequestConfig<T>} config - 请求配置
	 * @returns {Promise<Response<T>>} 响应对象
	 */
	put<T = any>(url : string, data ?: any, config ?: RequestConfig<T>) : Promise<Response<T>> {
		return this.request({ ...config, url, method: 'PUT', data });
	}

	/**
	 * DELETE 请求
	 * @param {string} url - 请求地址
	 * @param {RequestConfig<T>} config - 请求配置
	 * @returns {Promise<Response<T>>} 响应对象
	 */
	delete<T = any>(url : string, config ?: RequestConfig<T>) : Promise<Response<T>> {
		return this.request({ ...config, url, method: 'DELETE' });
	}

	/**
	 * CONNECT 请求
	 * @param {string} url - 请求地址
	 * @param {any} data - 请求数据
	 * @param {RequestConfig<T>} config - 请求配置
	 * @returns {Promise<Response<T>>} 响应对象
	 */
	connect<T = any>(url : string, data ?: any, config ?: RequestConfig<T>) : Promise<Response<T>> {
		return this.request({ ...config, url, method: 'CONNECT', data });
	}

	/**
	 * OPTIONS 请求
	 * @param {string} url - 请求地址
	 * @param {RequestConfig<T>} config - 请求配置
	 * @returns {Promise<Response<T>>} 响应对象
	 */
	options<T = any>(url : string, config ?: RequestConfig<T>) : Promise<Response<T>> {
		return this.request({ ...config, url, method: 'OPTIONS' });
	}

	/**
	 * TRACE 请求
	 * @param {string} url - 请求地址
	 * @param {RequestConfig<T>} config - 请求配置
	 * @returns {Promise<Response<T>>} 响应对象
	 */
	trace<T = any>(url : string, config ?: RequestConfig<T>) : Promise<Response<T>> {
		return this.request({ ...config, url, method: 'TRACE' });
	}

	/**
	 * HEAD 请求
	 * @param {string} url - 请求地址
	 * @param {RequestConfig<T>} config - 请求配置
	 * @returns {Promise<Response<T>>} 响应对象
	 */
	head<T = any>(url : string, config ?: RequestConfig<T>) : Promise<Response<T>> {
		return this.request({ ...config, url, method: 'HEAD' });
	}

	/**
	 * 获取拦截器实例
	 * @returns {InterceptorHandler} 拦截器实例
	 */
	getInterceptors() {
		return this.interceptors;
	}

	/**
	 * 创建新的请求实例
	 * @param {UniRequestConfig} config - 请求配置
	 * @returns {UniRequest} 新的请求实例
	 */
	create(config ?: UniRequestConfig) : UniRequest {
		return new UniRequest(config);
	}

	/**
	 * 取消所有待处理的请求
	 */
	cancelAll() : void {
		for (const task of this.pendingTasks.values()) {
			task.abort();
		}
		this.pendingTasks.clear();
	}

	/**
	 * 创建取消令牌
	 * @returns {CancelTokenSource} 取消令牌
	 */
	static createCancelToken() : CancelTokenSource {
		let cancel : ((reason ?: string) => void) | undefined;
		const promise = new Promise<string>((resolve) => {
			cancel = resolve;
		});

		return {
			token: {
				promise
			},
			cancel: (reason ?: string) => {
				if (cancel) {
					cancel(reason);
				}
			}
		};
	}
}

// 创建默认实例
export const uniRequest = new UniRequest();

export default uniRequest;