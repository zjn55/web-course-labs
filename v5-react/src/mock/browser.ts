import { setupWorker } from 'msw/browser';
import { handlers } from './handlers';

// 生产构建里的"后端"：Service Worker 在浏览器的网络层把 /api/* 拦下来，
// 给回和真后端一样的响应。对 fetch 来说它和真接口没有区别（响应头、状态码、body 都真），
// 所以 API 层的 response.ok 检查、JSON 解析、错误分流全部照常工作。
export const worker = setupWorker(...handlers);
