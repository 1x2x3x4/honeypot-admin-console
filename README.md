# 蜜罐安全运营平台

Vue 3 + TypeScript + Vite 实现的蜜罐安全运营管理后台。项目通过 FastAPI 后端读取攻击日志、统计数据、Collector 状态、MySQL 状态、资源监控数据，并提供只读运维助手与通知中心。

## 技术栈

- Vue 3
- TypeScript
- Vite
- Pinia
- Element Plus
- Iconify
- vue-i18n
- Axios
- pnpm

## 开发命令

```powershell
pnpm install
pnpm dev
pnpm build
pnpm test:unit
pnpm test:e2e
pnpm test
```

## 环境变量

本地环境文件不会提交到仓库。常用配置：

```env
VITE_BASE_URL=/
VITE_ACCESS_MODE=frontend
VITE_WITH_CREDENTIALS=false
VITE_API_URL=/
VITE_API_PROXY_URL=http://127.0.0.1:8000
VITE_API_BASE_URL=http://127.0.0.1:8000
VITE_TPOT_OPS_API_ENABLED=true
VITE_TPOT_MONITOR_API_ENABLED=true
VITE_ENABLE_SECURITY_LOCK=false
```

生产环境请将 `VITE_API_BASE_URL` 指向实际后端地址。

## 主要路由

```text
/#/security/overview
/#/security/attack-logs
/#/security/source-ips
/#/security/countries
/#/security/service-types
/#/ops/system-info
/#/ops/resource-monitor
/#/ops/collector-status
```

项目使用 hash 路由，适合静态部署和反向代理部署。
