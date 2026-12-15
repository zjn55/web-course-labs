// api/client.ts —— 请求底座：一个 requestJson 管所有接口，四类问题在这里分流
//
// 为什么要单独一层：组件不该关心"用什么方法发、怎么判成功"。
// 成功返回解析后的数据，失败一律抛错，并且错得"有类型"，让上层能分辨是哪一类问题。

// 基址来自环境变量：开发时 VITE_API_URL 不配，退回 /api（交给 Vite proxy 转发到本机 Mock 服务）；
// 生产（静态托管）没有 proxy，要么指真实后端地址，要么同源 /api 由 Nginx 反代。
export const API_BASE_URL: string = import.meta.env.VITE_API_URL || '/api';

// ① HTTP 错误：fetch 成功返回了响应，但状态码不在 200-299
export class HttpError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`HTTP ${status}`);
    this.name = 'HttpError';
    this.status = status;
  }
}

// ② 业务响应错误：HTTP 200，但报文里写着"业务上失败了"（{ ok: false, error }）
//    这是 API 自己的约定，不是 HTTP 标准，所以必须单独认出来，否则会被当成成功数据
export class BusinessError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BusinessError';
  }
}

// ③ 解析与结构错误：body 不是合法 JSON，或解析出来结构与约定不符
export class DataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DataError';
  }
}

export interface RequestOptions {
  signal?: AbortSignal;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

// fetch 被 abort 时抛的是 DOMException(name = 'AbortError')，
// 它是"主动取消"而不是"请求失败"，任何界面提示里都得把它排除掉
export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

// 四类问题 → 一句给人看的中文，界面上直接显示这一句
export function describeRequestError(error: unknown): string {
  if (error instanceof HttpError) {
    if (error.status === 404) {
      return '接口不存在（HTTP 404），请检查请求地址';
    }
    if (error.status >= 500) {
      return `服务器出错了（HTTP ${error.status}），请稍后重试`;
    }
    return `请求被拒绝（HTTP ${error.status}）`;
  }
  if (error instanceof BusinessError) {
    return `业务处理失败：${error.message}`;
  }
  if (error instanceof DataError) {
    return `数据格式异常：${error.message}`;
  }
  // fetch 只在网络层 reject：断网、DNS 失败、CORS 被拦，抛的是 TypeError
  if (error instanceof TypeError) {
    return '网络异常：请求没有到达服务器（断网 / DNS / CORS）';
  }
  if (error instanceof Error) {
    return error.message;
  }
  return '未知错误';
}

// 统一的请求入口
// - 网络层失败：fetch 自己抛 TypeError，原样往上抛
// - HTTP 错误：!res.ok 时抛 HttpError（404 / 500 都不会进 catch 之外的"成功"分支）
// - 解析失败：res.json() 抛 SyntaxError，这里包成 DataError
// - DELETE 204：没有响应体，直接返回 null，绝不去 json() 解析
export async function requestJson(path: string, init: RequestInit = {}): Promise<unknown> {
  const res = await fetch(`${API_BASE_URL}${path}`, init);

  if (!res.ok) {
    throw new HttpError(res.status);
  }
  if (res.status === 204) {
    return null;
  }

  try {
    return (await res.json()) as unknown;
  } catch {
    throw new DataError('响应体不是合法 JSON');
  }
}
