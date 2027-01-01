/**
 * People and passwords for one run, new every time, in a file outside the repo; the runner is told to blank them in its
 * log. `node secrets.mjs <file>`; prints the server's own secret and the addresses it has to know as KEY=value lines.
 */
import { randomBytes } from "node:crypto";
import fs from "node:fs";

const [, , file] = process.argv;
const word = () => randomBytes(12).toString("base64url");
const own = randomBytes(3).toString("hex");
const someone = (who, name, role) => ({ email: `${who}-${own}@example.com`, password: word(), name, role });
const secrets = {
  own,
  seeded: {
    reader: someone("pembaca", "Pembaca Contoh", "user"),
    waiting: someone("tamu", "Tamu Contoh", "user"),
    admin: someone("pengurus", "Pengurus Contoh", "admin"),
    owner: someone("pemilik", "Pemilik Contoh", "superadmin"),
  },
  fresh: { ...someone("baru", "Warga Contoh", "user"), second: word() },
};
fs.writeFileSync(file, JSON.stringify(secrets), { mode: 0o600 });
const server = randomBytes(32).toString("base64url");
for (const hidden of [server, secrets.fresh.password, secrets.fresh.second, ...Object.values(secrets.seeded).map((p) => p.password)])
  console.error(`::add-mask::${hidden}`);
console.log(`NEXTAUTH_SECRET=${server}`);
console.log(`ADMIN_EMAIL=${secrets.seeded.admin.email}`);
console.log(`SUPERADMIN_EMAIL=${secrets.seeded.owner.email}`);
