import bcrypt from "bcryptjs";
import { pool } from "../db";

const [email, password, name] = process.argv.slice(2);

if (!email || !password || !name) {
  console.log("用法: pnpm tsx src/scripts/createAdmin.ts 邮箱 密码 名字");
  process.exit(1);
}

const passwordHash = await bcrypt.hash(password, 10);

await pool.query(
  `INSERT INTO users (email, password_hash, name, role)
   VALUES ($1, $2, $3, 'admin')`,
  [email, passwordHash, name],
);

console.log(`管理员 ${email} 创建成功`);
await pool.end();
