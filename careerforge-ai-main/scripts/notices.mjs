// Build a conservative inventory of installed runtime packages, including optional dependencies.
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from "node:fs";
const read = (path) =>
  statSync(path).isDirectory()
    ? readdirSync(path)
        .map((name) => read(path + "/" + name))
        .join("\n")
    : readFileSync(path, "utf8");
const entries = Object.entries(JSON.parse(read("package-lock.json")).packages);
const notices = new Map();
for (const [dir, entry] of entries) {
  if (!dir || entry.dev || !existsSync(dir)) continue;
  const pkg = JSON.parse(read(dir + "/package.json"));
  const name = pkg.name + " " + pkg.version + " (" + pkg.license + ")";
  const files = readdirSync(dir).filter((f) => /^(licen[sc]e|notice)/i.test(f));
  let body = files.map((name) => read(dir + "/" + name)).join("\n");
  if (!body && pkg.license === "Apache-2.0" && (pkg.name === "firebase" || pkg.name.startsWith("@firebase/")))
    body =
      "Firebase JavaScript SDK · Google LLC · https://github.com/firebase/firebase-js-sdk\n" +
      read("node_modules/pdfjs-dist/LICENSE");
  if (!body && pkg.name.startsWith("@napi-rs/canvas-") && pkg.license === "MIT")
    body = read("node_modules/@napi-rs/canvas/LICENSE");
  if (!body || !pkg.license) throw Error("Review license for " + name);
  if (!notices.has(body)) notices.set(body, []);
  notices.get(body).push(name);
}
writeFileSync(
  "dist/third-party.txt",
  Array.from(notices, ([text, names]) => names.join("\n") + "\n\n" + text).join("\n\n----------\n\n"),
);
