const { copyFileSync, mkdirSync } = require("node:fs");
const { join } = require("node:path");

const output = join(__dirname, "dist");
mkdirSync(output, { recursive: true });
for (const name of ["index.html", "config.js", "app.js"]) {
  copyFileSync(join(__dirname, name), join(output, name));
}
