# Shop Backend

电商网站后端,Node.js + Express + PostgreSQL。

## 本地运行

1. 安装 Node.js、pnpm、PostgreSQL
2. 在 PostgreSQL 里新建数据库 `shop`
3. 依次执行 `db/schema.sql` 和 `db/seed.sql`
4. 复制 `.env.example` 为 `.env`,填入你的数据库密码
5. 安装依赖:`pnpm install`
6. 启动:`pnpm dev`
7. 访问 http://localhost:3000/api/products

## 接口

| 方法 | 地址 | 说明 |
|---|---|---|
| GET | /api/products | 在售商品列表(加 `?all=true` 返回全部) |
| GET | /api/products/:id | 单个商品 |
| POST | /api/products | 新增商品 |
| PUT | /api/products/:id | 修改商品 |
| PATCH | /api/products/:id/active | 上架 / 下架 |
| GET | /api/categories | 分类列表 |