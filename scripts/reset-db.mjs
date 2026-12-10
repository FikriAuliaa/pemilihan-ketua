// Menghapus data/db.json agar server membuat ulang dari seed (src/lib/seed-data.json)
// pada request berikutnya.
import { rm } from "node:fs/promises";
import path from "node:path";

const file = path.join(process.cwd(), "data", "db.json");
await rm(file, { force: true });
console.log("Database direset. Data contoh akan dimuat ulang saat aplikasi diakses.");
