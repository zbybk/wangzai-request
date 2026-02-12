import type { RequestConfig, Response, RequestInterceptor, ResponseInterceptor } from './types';

/**
 * 拦截器管理器
 * @template T - 拦截器处理的类型
 */
export class InterceptorManager<T> {
	/**
	 * 拦截器列表
	 * @private
	 */
	private interceptors : Array<{
		onFulfilled : (value : T) => T | Promise<T>;
		onRejected ?: (error : any) => any;
	}> = [];

	/**
	 * 添加拦截器
	 * @param {Function} onFulfilled - 成功回调
	 * @param {Function} onRejected - 失败回调
	 * @returns {number} 拦截器ID
	 */
	use(onFulfilled : (value : T) => T | Promise<T>, onRejected ?: (error : any) => any) {
		this.interceptors.push({ onFulfilled, onRejected });
		return this.interceptors.length - 1;
	}

	/**
	 * 移除拦截器
	 * @param {number} id - 拦截器ID
	 */
	eject(id : number) {
		if (this.interceptors[id]) {
			this.interceptors[id] = null as any;
		}
	}

	/**
	 * 清空拦截器
	 */
	clear() {
		this.interceptors = [];
	}

	/**
	 * 获取有效的拦截器列表
	 * @returns {Array} 拦截器列表
	 */
	getInterceptors() {
		return this.interceptors.filter(Boolean);
	}
}

/**
 * 拦截器处理器
 */
export class InterceptorHandler {
	/**
	 * 请求拦截器管理器
	 * @private
	 */
	private requestInterceptors = new InterceptorManager<RequestConfig>();

	/**
	 * 响应拦截器管理器
	 * @private
	 */
	private responseInterceptors = new InterceptorManager<Response>();

	/**
	 * 获取请求拦截器管理器
	 * @returns {InterceptorManager<RequestConfig>} 请求拦截器管理器
	 */
	get request() {
		return this.requestInterceptors;
	}

	/**
	 * 获取响应拦截器管理器
	 * @returns {InterceptorManager<Response>} 响应拦截器管理器
	 */
	get response() {
		return this.responseInterceptors;
	}

	/**
	 * 运行请求拦截器
	 * @param {RequestConfig} config - 请求配置
	 * @returns {Promise<RequestConfig>} 处理后的请求配置
	 */
	async runRequestInterceptors(config : RequestConfig) : Promise<RequestConfig> {
		const interceptors = this.requestInterceptors.getInterceptors();
		let promise = Promise.resolve(config);

		for (const interceptor of interceptors) {
			promise = promise.then(
				interceptor.onFulfilled,
				interceptor.onRejected
			);
		}

		return promise;
	}

	/**
	 * 运行响应拦截器
	 * @param {Response} response - 响应对象
	 * @returns {Promise<Response>} 处理后的响应对象
	 */
	async runResponseInterceptors(response : Response) : Promise<Response> {
		const interceptors = this.responseInterceptors.getInterceptors();
		let promise = Promise.resolve(response);

		for (const interceptor of interceptors) {
			promise = promise.then(
				interceptor.onFulfilled,
				interceptor.onRejected
			);
		}

		return promise;
	}

	/**
	 * 运行响应错误拦截器
	 * @param {any} error - 错误对象
	 * @returns {Promise<any>} 处理后的错误对象
	 */
	async runResponseErrorInterceptors(error : any) : Promise<any> {
		const interceptors = this.responseInterceptors.getInterceptors();
		let promise = Promise.reject(error);

		for (const interceptor of interceptors) {
			if (interceptor.onRejected) {
				promise = promise.catch(interceptor.onRejected);
			}
		}

		return promise;
	}
}