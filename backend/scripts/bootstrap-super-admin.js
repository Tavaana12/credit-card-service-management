const { Pool } = require('pg');
const argon2 = require('argon2');
const { randomBytes, createHash } = require('crypto');

async function main() {
  const required = ['DATABASE_URL', 'SUPER_ADMIN_USERNAME', 'SUPER_ADMIN_PASSWORD', 'SUPER_ADMIN_FULL_NAME'];
  for (const key of required) if (!process.env[key]) throw new Error(key + ' is required');
  if (process.env.SUPER_ADMIN_PASSWORD.length < 14) throw new Error('SUPER_ADMIN_PASSWORD must be at least 14 characters');
  const username = process.env.SUPER_ADMIN_USERNAME.trim().toLowerCase();
  const passwordHash = await argon2.hash(process.env.SUPER_ADMIN_PASSWORD, { type: argon2.argon2id });
  const codes = Array.from({ length: 10 }, () => randomBytes(8).toString('hex').toUpperCase().match(/.{1,4}/g).join('-'));
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const role = await client.query("SELECT id FROM roles WHERE code = 'super_admin'");
    if (!role.rows[0]) throw new Error('super_admin role is missing; apply database/schema.sql first');
    const user = await client.query(
      'INSERT INTO users (full_name, username, password_hash, role_id) VALUES ($1, $2, $3, $4) RETURNING id',
      [process.env.SUPER_ADMIN_FULL_NAME.trim(), username, passwordHash, role.rows[0].id],
    );
    for (const code of codes) {
      const hash = createHash('sha256').update(code).digest('hex');
      await client.query('INSERT INTO recovery_codes (user_id, code_hash) VALUES ($1, $2)', [user.rows[0].id, hash]);
    }
    await client.query('COMMIT');
    process.stdout.write('Super admin created. Save these one-time recovery codes offline; they will not be shown again:\n' + codes.join('\n') + '\n');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}
main().catch((error) => { console.error(error.message); process.exitCode = 1; });