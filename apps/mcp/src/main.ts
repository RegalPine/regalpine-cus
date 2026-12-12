// @cus/mcp-server —— 进程入口
//
// 与 server.ts 分开，是为了让测试可以 import `createServer` 做 in-process 集成，
// 而不触发 stdio 接管与信号处理器。打包产物 `dist/server.js` 以本文件为 entry。
import { start } from "./server.ts";

start();
