import { describe, it, expect } from "vitest";

const BASE_URL = process.env.API_URL ?? "http://localhost:3000";
const EMAIL = process.env.TEST_EMAIL ?? "admin@shop.com";
const PASSWORD = process.env.TEST_PASSWORD;

async function login(email: string, password?: string) {
  return fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
}

async function createProduct(token: string, body: object) {
  return fetch(`${BASE_URL}/api/products`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
}

const sampleProduct = {
  title: "测试商品",
  price: 9.9,
  stock: 5,
  category_id: 1,
};

describe("商品接口", () => {
  it("获取商品列表 → 200", async () => {
    const res = await fetch(`${BASE_URL}/api/products`);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(Array.isArray(data)).toBe(true);
  });

  it("查不存在的商品 → 404", async () => {
    const res = await fetch(`${BASE_URL}/api/products/9999`);
    expect(res.status).toBe(404);
  });

  it("不带 token 新增商品 → 401", async () => {
    const res = await fetch(`${BASE_URL}/api/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(sampleProduct),
    });
    expect(res.status).toBe(401);
  });

  it("假 token 新增商品 → 401", async () => {
    const res = await createProduct("fake-token", sampleProduct);
    expect(res.status).toBe(401);
  });
});

describe("登录接口", () => {
  it("密码错误 → 401", async () => {
    const res = await login(EMAIL, "wrong-password");
    expect(res.status).toBe(401);
  });

  it("不填密码 → 400", async () => {
    const res = await login(EMAIL);
    expect(res.status).toBe(400);
  });

  it.skipIf(!PASSWORD)("正确登录 → 200 + token", async () => {
    const res = await login(EMAIL, PASSWORD);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.token).toBeTruthy();
  });

  it.skipIf(!PASSWORD)("带 token 但商品名为空 → 400", async () => {
    const loginRes = await login(EMAIL, PASSWORD);
    const { token } = await loginRes.json();
    const res = await createProduct(token, { ...sampleProduct, title: "" });
    expect(res.status).toBe(400);
  });
});
