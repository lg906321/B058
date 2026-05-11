# 皮肤预览系统 - 后端服务

基于 C++ (httplib) 的 HTTP 后端服务。

## 功能特性

- 连接 MySQL 数据库管理皮肤数据
- 自动创建数据库表结构
- RESTful API 接口
- CORS 支持
- 静态图片资源服务

## 依赖项

- CMake 3.15+
- C++17 编译器 (MSVC / GCC / Clang)
- MySQL Server 8.0+
- MySQL Connector/C++ 8.0+
- vcpkg (推荐)

## 快速开始

### 方式一：使用 vcpkg (推荐)

```powershell
# 安装 vcpkg (如果未安装)
git clone https://github.com/microsoft/vcpkg.git
cd vcpkg
.\bootstrap-vcpkg.bat
.\vcpkg integrate install

# 安装依赖
.\vcpkg install cpp-httplib mysql-connector-cpp nlohmann-json

# 构建项目
cd backend
cmake -B build -S . -DCMAKE_TOOLCHAIN_FILE=[vcpkg路径]\scripts\buildsystems\vcpkg.cmake
cmake --build build --config Release

# 运行
.\build\Release\skin_server.exe
```

### 方式二：使用 CMake FetchContent

```powershell
cd backend
cmake -B build -S .
cmake --build build --config Release

.\build\Release\skin_server.exe
```

注意：此方式需要网络连接以下载依赖。

## MySQL 配置

确保 MySQL 服务正在运行：

```sql
-- 默认连接配置
Host: localhost
Port: 3306
User: root
Password: (空)
Database: skins (自动创建)
```

如需修改配置，编辑 `src/main.cpp` 开头的常量。

## API 接口

| 方法 | 路径 | 描述 |
|------|------|------|
| GET | `/api/skins` | 获取所有皮肤列表 |
| GET | `/api/skin/preview/{id}` | 获取皮肤图片流 |
| GET | `/api/user/{id}/skins` | 获取指定用户的皮肤状态 |
| POST | `/api/skin/equip` | 装备皮肤 |

### POST /api/skin/equip 请求体

```json
{
  "user_id": 1,
  "skin_id": 2
}
```

### 响应

```json
{
  "success": true,
  "message": "Skin equipped successfully",
  "skin_id": 2,
  "skin_name": "战士皮肤"
}
```

## 皮肤资源

皮肤图片存放在 `resources/` 目录下。

内置皮肤：
- default.png - 默认皮肤
- warrior.png - 战士皮肤
- mage.png - 法师皮肤
- assassin.png - 刺客皮肤
- legendary.png - 传说皮肤

### 生成示例图片

如果有 Python 和 Pillow 库：

```powershell
cd resources
pip install pillow
python generate_samples.py
```

## 数据库表结构

### skins 表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT | 主键，自增 |
| name | VARCHAR(100) | 皮肤名称 |
| resource_path | VARCHAR(255) | 资源文件路径 |

### user_skins 表

| 字段 | 类型 | 说明 |
|------|------|------|
| user_id | INT | 用户ID (主键) |
| skin_id | INT | 皮肤ID (主键，外键) |
| equipped | BOOLEAN | 是否已装备 |

## 故障排除

### MySQL 连接失败

1. 检查 MySQL 服务是否启动
2. 验证用户名密码
3. 确保防火墙允许 3306 端口
4. 检查 `src/main.cpp` 中的连接配置

### 编译错误

确保已安装：
- Visual Studio Build Tools (Windows)
- MySQL Connector/C++ 开发库
