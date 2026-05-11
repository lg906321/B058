# 皮肤预览系统 - Electron 前端

基于 Electron + Canvas 的桌面应用。

## 功能特性

- 左侧皮肤列表展示
- 右侧 Canvas 实时预览
- 点击试穿按钮装备皮肤
- 自动检测后端服务状态
- 精美的渐变角色绘制（无需真实图片）

## 快速开始

```powershell
cd frontend

# 安装依赖
npm install

# 启动应用
npm start
```

## 项目结构

```
frontend/
├── package.json
├── main.js              # Electron 主进程
└── renderer/
    ├── index.html       # 页面结构
    ├── style.css        # 样式表
    └── renderer.js      # 渲染进程逻辑
```

## 功能说明

### 皮肤列表

- 从后端 `/api/user/{id}/skins` 获取数据
- 显示皮肤名称和状态（已装备/已拥有/可试用）
- 选中状态高亮显示
- 已装备皮肤有绿色边框标识

### Canvas 预览

- 优先加载真实图片（`/api/skin/preview/{id}`）
- 如果没有图片，自动绘制精美的渐变角色
- 包含发光效果和阴影
- 显示皮肤名称和装备状态

### 试穿功能

1. 点击左侧皮肤项
2. 右侧显示预览
3. 点击"试穿"按钮
4. 调用 `/api/skin/equip` 接口
5. 更新皮肤状态

## 配置

修改 `renderer/renderer.js` 中的常量：

```javascript
const API_BASE = 'http://localhost:8080/api';  // 后端地址
const CURRENT_USER_ID = 1;                      // 当前用户ID
```

## 与后端配合

1. 先启动后端服务（见 backend/README.md）
2. 确保后端运行在 `http://localhost:8080`
3. 启动 Electron 应用
4. 界面右上角绿色圆点表示连接成功

## 故障排除

### 无法连接服务器

- 检查后端是否在运行
- 确认后端端口为 8080
- 查看 DevTools 控制台 (F12)

### 皮肤不显示

- 刷新列表按钮
- 检查后端数据库是否有数据
- 首次启动后端会自动创建表和默认数据
