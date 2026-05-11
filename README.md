# 角色皮肤预览与试穿系统

基于 **C++ (httplib)** 后端和 **Electron + Canvas** 前端的皮肤管理系统。

## 项目架构

```
B058/
├── backend/              # C++ HTTP 服务
│   ├── src/main.cpp      # 核心业务逻辑
│   ├── CMakeLists.txt    # 构建配置
│   ├── vcpkg.json        # 依赖声明
│   └── resources/        # 皮肤图片资源
│       └── generate_samples.py  # 示例图片生成脚本
├── frontend/             # Electron 桌面应用
│   ├── main.js           # 主进程
│   └── renderer/         # 渲染进程
│       ├── index.html
│       ├── style.css
│       └── renderer.js
└── README.md
```

## 技术栈

| 组件 | 技术 |
|------|------|
| 后端 | C++17, httplib, MySQL Connector/C++, nlohmann/json |
| 前端 | Electron, HTML5 Canvas, 原生 JavaScript |
| 数据库 | MySQL 8.0+ |
| 构建 | CMake, vcpkg (推荐) |

## 快速开始

### 1. 环境准备

**必需：**
- Node.js 18+ (用于前端)
- MySQL Server 8.0+
- CMake 3.15+
- C++17 编译器 (Visual Studio Build Tools)

### 2. 启动后端

```powershell
# 方式一：使用 vcpkg (推荐)
cd backend
cmake -B build -S . -DCMAKE_TOOLCHAIN_FILE=[vcpkg路径]\scripts\buildsystems\vcpkg.cmake
cmake --build build --config Release
.\build\Release\skin_server.exe

# 方式二：CMake FetchContent (需要网络)
cd backend
cmake -B build -S .
cmake --build build --config Release
.\build\Release\skin_server.exe
```

后端会自动：
- 连接 MySQL (localhost:3306, root/空密码)
- 创建 `skins` 数据库
- 创建 `skins` 和 `user_skins` 表
- 插入 5 条默认皮肤数据
- 监听 `http://localhost:8080`

### 3. 启动前端

```powershell
cd frontend
npm install
npm start
```

## API 接口

### 皮肤管理

| 方法 | 路径 | 描述 |
|------|------|------|
| GET | `/api/skins` | 获取所有皮肤列表 |
| GET | `/api/skin/preview/{id}` | 获取皮肤图片流 |
| GET | `/api/user/{id}/skins` | 获取用户皮肤状态 |
| POST | `/api/skin/equip` | 装备皮肤 |

## 数据库

### skins 表

```sql
CREATE TABLE skins (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    resource_path VARCHAR(255) NOT NULL
);
```

### user_skins 表

```sql
CREATE TABLE user_skins (
    user_id INT NOT NULL,
    skin_id INT NOT NULL,
    equipped BOOLEAN DEFAULT FALSE,
    PRIMARY KEY (user_id, skin_id),
    FOREIGN KEY (skin_id) REFERENCES skins(id)
);
```

## 默认皮肤

| ID | 名称 | 资源文件 |
|----|------|----------|
| 1 | 默认皮肤 | default.png |
| 2 | 战士皮肤 | warrior.png |
| 3 | 法师皮肤 | mage.png |
| 4 | 刺客皮肤 | assassin.png |
| 5 | 传说皮肤 | legendary.png |

## 功能演示

1. **启动后端** - 看到 "Server running on http://localhost:8080"
2. **启动前端** - 打开 Electron 窗口
3. **选择皮肤** - 左侧点击任意皮肤
4. **预览效果** - 右侧 Canvas 显示角色预览
5. **试穿** - 点击"试穿"按钮装备皮肤

## 常见问题

### Q: 后端连接 MySQL 失败？
A: 检查 MySQL 是否启动，确认用户名密码。默认配置在 `backend/src/main.cpp` 顶部。

### Q: 前端显示"无法连接到服务器"？
A: 确保后端已启动并监听 8080 端口。点击右上角刷新按钮重试。

### Q: 没有皮肤图片也能运行吗？
A: 可以！前端 Canvas 会自动绘制精美的渐变角色占位图。

### Q: 如何生成示例图片？
A: 安装 Python 和 Pillow 后运行：
```powershell
pip install pillow
python backend/resources/generate_samples.py
```

## 详细文档

- [后端开发指南](backend/README.md)
- [前端开发指南](frontend/README.md)
