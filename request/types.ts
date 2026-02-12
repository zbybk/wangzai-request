/**
 * 请求配置类型
 * @template T - 响应数据类型
 */
export interface RequestConfig<T = any> {
	/** 请求地址 */
	url : string;
	/** 请求数据 */
	data ?: any;
	/** 请求头 */
	header ?: Record<string, string>;
	/** 请求方法 */
	method ?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'CONNECT' | 'OPTIONS' | 'TRACE' | 'HEAD';
	/** 超时时间（毫秒） */
	timeout ?: number;
	/** 数据类型 */
	dataType ?: 'json' | 'text';
	/** 响应类型 */
	responseType ?: 'text' | 'arraybuffer';
	/** 是否验证 SSL 证书 */
	sslVerify ?: boolean;
	/** 是否携带凭证 */
	withCredentials ?: boolean;
	/** 是否优先使用 IPv4 */
	firstIpv4 ?: boolean;
	/** 基础 URL */
	baseURL ?: string;
	/** 响应数据转换函数 */
	transformResponse ?: (data : any) => T;
	/** 自定义配置 */
	custom ?: Record<string, any>;
	/** 取消令牌 */
	cancelToken ?: CancelToken;
	/** 中止信号 */
	signal ?: AbortSignal;
	/** 进度更新回调 */
	onProgressUpdate ?: (res : UniApp.OnProgressUpdateCallbackResult) => void;
	/** 重试次数，默认 3 次，0 表示不重试 */
	retry ?: number;
	/** 重试间隔（毫秒），默认 1000 毫秒 */
	retryDelay ?: number;
}

/**
 * 响应类型
 * @template T - 响应数据类型
 */
export interface Response<T = any> {
	/** 响应数据 */
	data : T;
	/** 状态码 */
	statusCode : number;
	/** 响应头 */
	header : Record<string, string>;
	/**  cookies */
	cookies : string[];
	/** 错误信息 */
	errMsg : string;
	/** 请求配置 */
	config : RequestConfig;
	/** 请求任务 */
	requestTask ?: UniApp.RequestTask;
	/** 上传任务 */
	uploadTask ?: UniApp.UploadTask;
	/** 下载任务 */
	downloadTask ?: UniApp.DownloadTask;
}

/**
 * 请求拦截器类型
 */
export interface RequestInterceptor {
	/** 成功回调 */
	onFulfilled : (config : RequestConfig) => RequestConfig | Promise<RequestConfig>;
	/** 失败回调 */
	onRejected ?: (error : any) => any;
}

/**
 * 响应拦截器类型
 * @template T - 响应数据类型
 */
export interface ResponseInterceptor<T = any> {
	/** 成功回调 */
	onFulfilled : (response : Response<T>) => Response<T> | Promise<Response<T>>;
	/** 失败回调 */
	onRejected ?: (error : any) => any;
}

/**
 * 取消令牌类型
 */
export interface CancelToken {
	/** 取消 promise */
	promise : Promise<string>;
	/** 取消原因 */
	reason ?: string;
}

/**
 * 取消令牌源类型
 */
export interface CancelTokenSource {
	/** 取消令牌 */
	token : CancelToken;
	/** 取消函数 */
	cancel : (reason ?: string) => void;
}

/**
 * 上传配置类型
 */
export interface UploadConfig extends Omit<RequestConfig, 'method' | 'dataType' | 'responseType'> {
	/** 文件路径 */
	filePath ?: string;
	/** 文件名称 */
	name ?: string;
	/** 多文件上传 */
	files ?: Array<{
		/** 文件名称 */
		name : string;
		/** 文件路径 */
		uri : string;
		/** 文件路径（兼容） */
		filePath ?: string;
		/** 文件类型 */
		fileType ?: string;
	}>;
	/** 表单数据 */
	formData ?: Record<string, any>;
}

/**
 * 下载配置类型
 */
export interface DownloadConfig extends Omit<RequestConfig, 'method' | 'data' | 'dataType' | 'responseType'> {
	/** 文件保存路径 */
	filePath ?: string;
}

/**
 * 实例配置类型
 */
export interface UniRequestConfig {
	/** 基础 URL */
	baseURL ?: string;
	/** 超时时间（毫秒） */
	timeout ?: number;
	/** 请求头 */
	header ?: Record<string, string>;
	/** 数据类型 */
	dataType ?: 'json' | 'text';
	/** 响应类型 */
	responseType ?: 'text' | 'arraybuffer';
	/** 是否验证 SSL 证书 */
	sslVerify ?: boolean;
	/** 是否携带凭证 */
	withCredentials ?: boolean;
	/** 是否优先使用 IPv4 */
	firstIpv4 ?: boolean;
	/** 响应数据转换函数 */
	transformResponse ?: (data : any) => any;
	/** 自定义配置 */
	custom ?: Record<string, any>;
}

/**
 * 适配器类型
 */
export interface Adapter {
	/** 发送请求 */
	request(config : RequestConfig) : Promise<Response>;
	/** 上传文件 */
	upload(config : UploadConfig) : Promise<Response>;
	/** 下载文件 */
	download(config : DownloadConfig) : Promise<Response>;
}

/**
 * 请求方法类型
 */
export type Method = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'CONNECT' | 'OPTIONS' | 'TRACE' | 'HEAD';

/**
 * 任务类型
 */
export type Task = UniApp.RequestTask | UniApp.UploadTask | UniApp.DownloadTask;