import { requireAuth } from "./auth";
import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "./db";

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error(".env 里缺少 JWT_SECRET");
}

const app = express();
app.use(express.json());

app.get("/api/products", async (req, res) => {
  try {
    const showAll = req.query.all === "true";
    const result = await pool.query(
      `SELECT p.id, p.title, p.price, p.stock, p.description,
        p.image_url, p.category_id, p.is_active, c.name AS category
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE $1::boolean OR p.is_active = true
       ORDER BY p.id`,
      [showAll],
    );
    const products = result.rows.map((row) => ({
      ...row,
      price: Number(row.price),
    }));
    res.json(products);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "查询商品失败" });
  }
});

app.get("/api/products/:id", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT p.id, p.title, p.price, p.stock, p.description,
              p.image_url, c.name AS category
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.id = $1`,
      [req.params.id],
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: "商品不存在" });
      return;
    }

    const row = result.rows[0];
    res.json({ ...row, price: Number(row.price) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "查询商品失败" });
  }
});

app.get("/api/categories", async (_req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, name FROM categories ORDER BY id",
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "查询分类失败" });
  }
});

app.post("/api/products", requireAuth, async (req, res) => {
  try {
    const { title, price, stock, description, image_url, category_id } =
      req.body;

    if (!title || price === undefined || !category_id) {
      res.status(400).json({ error: "商品名、价格、分类必须填写" });
      return;
    }

    const result = await pool.query(
      `INSERT INTO products (title, price, stock, description, image_url, category_id)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        title,
        price,
        stock ?? 0,
        description ?? null,
        image_url ?? null,
        category_id,
      ],
    );

    const row = result.rows[0];
    res.status(201).json({ ...row, price: Number(row.price) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "新增商品失败" });
  }
});

app.put("/api/products/:id", async (req, res) => {
  try {
    const { title, price, stock, description, image_url, category_id } =
      req.body;

    if (!title || price === undefined || !category_id) {
      res.status(400).json({ error: "商品名、价格、分类必须填写" });
      return;
    }

    const result = await pool.query(
      `UPDATE products
       SET title = $1, price = $2, stock = $3, description = $4,
           image_url = $5, category_id = $6
       WHERE id = $7
       RETURNING *`,
      [
        title,
        price,
        stock ?? 0,
        description ?? null,
        image_url ?? null,
        category_id,
        req.params.id,
      ],
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: "商品不存在" });
      return;
    }

    const row = result.rows[0];
    res.json({ ...row, price: Number(row.price) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "修改商品失败" });
  }
});

app.patch("/api/products/:id/active", requireAuth, async (req, res) => {
  try {
    const { is_active } = req.body;

    if (typeof is_active !== "boolean") {
      res.status(400).json({ error: "is_active 必须是 true 或 false" });
      return;
    }

    const result = await pool.query(
      "UPDATE products SET is_active = $1 WHERE id = $2 RETURNING id, is_active",
      [is_active, req.params.id],
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: "商品不存在" });
      return;
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "修改状态失败" });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: "请输入邮箱和密码" });
      return;
    }

    const result = await pool.query("SELECT * FROM users WHERE email = $1", [
      email,
    ]);
    const user = result.rows[0];

    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      res.status(401).json({ error: "邮箱或密码错误" });
      return;
    }

    const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, {
      expiresIn: "8h",
    });

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "登录失败" });
  }
});

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => console.log(`后端已启动: http://localhost:${PORT}`));
