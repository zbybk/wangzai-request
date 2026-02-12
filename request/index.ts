import { App, inject, provide } from 'vue';
import { UniRequest, uniRequest } from './core';
import type { UniRequestConfig, RequestConfig, Response, UploadConfig, DownloadConfig } from './types';

const REQUEST_KEY = 'uni-request';

/**
 * 设置HTTP请求拦截器
 * @param instance UniRequest实例对象，用于配置请求和响应拦截器
 */
export function setupInterceptors(instance : UniRequest) {
	// 请求拦截器：在请求发送前自动添加认证token
	instance.getInterceptors().request.use(
		config => {
			const token = uni.getStorageSync('token');
			if (token) {
				config.header.Authorization = `${token}`;
			}
			return config;
		},
		error => {
			return Promise.reject(error);
		}
	);

	// 响应拦截器：统一处理响应数据和错误情况
	instance.getInterceptors().response.use(
		response => {
			// 获取请求数据
			const data = response.data
			// 自定义参数
			const custom = response.config?.custom

			// 假设后端约定 code === 200 表示请求成功
			if (data.code !== 200) {
				// 处理401未授权访问情况
				if (data.code === 401) {
					console.log('未登陆')
					// 清除本地存储的认证信息
					// uni.removeStorageSync('token')
					// uni.removeStorageSync('userInfo')
					
					// 跳转到登录页
					// uni.reLaunch({
					// 	url: '/pages/auth/login'
					// })
					
					return new Promise(() => {}) // 阻止继续处理
				} else {
					// 处理其他错误码的情况
					const errorMsg = data.msg || '请求失败';
					console.error('请求失败', data);
					// 显示错误提示
					uni.showToast({
						title: errorMsg,
						icon: 'none'
					});
					// 根据自定义配置决定是否reject
					if (custom?.catch) {
						return Promise.reject(data)
					} else {
						// 否则返回一个pending中的promise，请求不会进入catch中
						return new Promise(() => { })
					}
				}
			} else {
				return data === undefined ? {} : data;
			}
		},
		error => {
			console.log('请求失败', error);
			// 统一处理网络错误
			uni.showToast({
				title: '网络错误，请稍后再试',
				icon: 'none'
			});
			return Promise.reject(error);
		}
	);
}

// 为默认实例添加拦截器
setupInterceptors(uniRequest);

export * from './types';
export { UniRequest, uniRequest };
export default uniRequest;

// 插件安装方法
export function install(app : App, config ?: UniRequestConfig) {
	let requestInstance : UniRequest;
	if (config) {
		requestInstance = new UniRequest(config);
		// 为新实例添加拦截器
		setupInterceptors(requestInstance);
	} else {
		requestInstance = uniRequest;
	}

	// 全局挂载
	app.config.globalProperties.$request = requestInstance;
	app.config.globalProperties.$http = requestInstance;

	// 依赖注入
	provide(REQUEST_KEY, requestInstance);

	// 在调试环境下输出插件信息
	if (process.env.NODE_ENV === 'development') {
		// 简洁美观的控制台输出（无边框设计）
		const titleStyle = 'color: #4CAF50; font-size: 16px; font-weight: bold; font-family: monospace;';
		const versionStyle = 'color: #2196F3; font-size: 14px; font-family: monospace;';
		const successStyle = 'color: #4CAF50; font-weight: bold; font-family: monospace;';
		const infoStyle = 'color: #FF9800; font-style: italic; font-family: monospace;';
		
		console.group('%c🚀 WangZai Request 初始化完成', titleStyle);
		console.log('%c📦 版本: v1.0.0', versionStyle);
		console.log('%c✅ 状态: 已成功挂载到全局', successStyle);
		console.log('%c💡 提示: 请求拦截器已自动配置Token处理', infoStyle);
		console.groupEnd();
	}
}

// 组合式API
export function useRequest() {
	const instance = inject<UniRequest>(REQUEST_KEY, uniRequest);
	return instance;
}

// 类型声明
declare module '@vue/runtime-core' {
	interface ComponentCustomProperties {
		$request : UniRequest;
		$http : UniRequest;
	}
}

// 便捷方法
export function createRequest(config ?: UniRequestConfig) {
	return new UniRequest(config);
}

// 导出常用方法
export const request = uniRequest.request.bind(uniRequest);
export const get = uniRequest.get.bind(uniRequest);
export const post = uniRequest.post.bind(uniRequest);
export const put = uniRequest.put.bind(uniRequest);
export const del = uniRequest.delete.bind(uniRequest);
export const upload = uniRequest.upload.bind(uniRequest);
export const download = uniRequest.download.bind(uniRequest);