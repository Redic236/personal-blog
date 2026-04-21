# 数据库设计

## 1. 用户表 (users)

| 字段名     | 数据类型     | 约束                        | 描述             |
| :--------- | :----------- | :-------------------------- | :--------------- |
| id         | INT          | PRIMARY KEY, AUTO_INCREMENT | 用户ID           |
| username   | VARCHAR(50)  | UNIQUE, NOT NULL            | 用户名           |
| email      | VARCHAR(100) | UNIQUE, NOT NULL            | 邮箱             |
| password   | VARCHAR(255) | NOT NULL                    | 密码（加密存储） |
| avatar     | VARCHAR(255) |                             | 头像URL          |
| created_at | TIMESTAMP    | DEFAULT CURRENT_TIMESTAMP   | 创建时间         |

## 2. 文章表 (articles)

| 字段名     | 数据类型     | 约束                                                  | 描述                 |
| :--------- | :----------- | :---------------------------------------------------- | :------------------- |
| id         | INT          | PRIMARY KEY, AUTO_INCREMENT                           | 文章ID               |
| title      | VARCHAR(100) | NOT NULL                                              | 标题                 |
| content    | TEXT         | NOT NULL                                              | 内容（Markdown格式） |
| cover      | VARCHAR(255) |                                                       | 封面图URL            |
| category   | VARCHAR(50)  |                                                       | 分类                 |
| tags       | JSON         |                                                       | 标签（JSON数组）     |
| author_id  | INT          | FOREIGN KEY REFERENCES users(id)                      | 作者ID               |
| views      | INT          | DEFAULT 0                                             | 浏览次数             |
| created_at | TIMESTAMP    | DEFAULT CURRENT_TIMESTAMP                             | 创建时间             |
| updated_at | TIMESTAMP    | DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP | 更新时间             |

## 3. 分类表 (categories)

| 字段名      | 数据类型     | 约束                        | 描述     |
| :---------- | :----------- | :-------------------------- | :------- |
| id          | INT          | PRIMARY KEY, AUTO_INCREMENT | 分类ID   |
| name        | VARCHAR(50)  | NOT NULL                    | 分类名称 |
| description | VARCHAR(255) |                             | 分类描述 |
