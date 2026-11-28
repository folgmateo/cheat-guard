import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

/** Create a throwaway git repo with `before` committed and `after` in the working tree. */
export function makeRepo(before, after) {
  const dir = mkdtempSync(path.join(tmpdir(), "cheat-guard-"));
  const git = (...args) => execFileSync("git", args, { cwd: dir, stdio: "pipe", encoding: "utf8" });
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "Test");
  const write = (files) => {
    for (const [p, content] of Object.entries(files)) {
      const full = path.join(dir, p);
      if (content === null) { rmSync(full, { force: true }); continue; }
      mkdirSync(path.dirname(full), { recursive: true });
      writeFileSync(full, content);
    }
  };
  write(before);
  git("add", "-A");
  git("commit", "-qm", "before");
  write(after);
  return { dir, git };
}
