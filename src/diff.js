/**
 * Minimal unified-diff parser (output of `git diff`).
 * Returns files with their added and removed lines and line numbers.
 */
export function parseDiff(text) {
  const files = [];
  let file = null;
  let oldLine = 0, newLine = 0, inHunk = false;
  const lines = String(text ?? "").replace(/\r\n/g, "\n").split("\n");
  for (const line of lines) {
    if (line.startsWith("diff --git ")) {
      const m = line.match(/^diff --git a\/(.+?) b\/(.+)$/);
      file = { oldPath: m?.[1] ?? null, newPath: m?.[2] ?? null, status: "modified", added: [], removed: [], binary: false };
      files.push(file);
      inHunk = false;
      continue;
    }
    if (!file) continue;
    // Inside a hunk, "--- x" and "+++ x" are removed/added lines (e.g. a "-- comment" in SQL), not file headers.
    if (!inHunk) {
      if (line.startsWith("new file mode")) { file.status = "added"; continue; }
      if (line.startsWith("deleted file mode")) { file.status = "deleted"; continue; }
      if (line.startsWith("rename from ")) { file.status = "renamed"; file.oldPath = line.slice(12); continue; }
      if (line.startsWith("rename to ")) { file.newPath = line.slice(10); continue; }
      if (line.startsWith("Binary files ")) { file.binary = true; continue; }
      if (line.startsWith("--- ")) { const p = line.slice(4); if (p === "/dev/null") file.status = "added"; else file.oldPath = p.replace(/^a\//, ""); continue; }
      if (line.startsWith("+++ ")) { const p = line.slice(4); if (p === "/dev/null") file.status = "deleted"; else file.newPath = p.replace(/^b\//, ""); continue; }
    }
    const h = line.match(/^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
    if (h) { oldLine = Number(h[1]); newLine = Number(h[2]); inHunk = true; continue; }
    if (line.startsWith("+")) { file.added.push({ line: newLine++, text: line.slice(1) }); continue; }
    if (line.startsWith("-")) { file.removed.push({ line: oldLine++, text: line.slice(1) }); continue; }
    if (line.startsWith(" ") || line === "") { oldLine++; newLine++; }
  }
  for (const f of files) f.path = f.status === "deleted" ? f.oldPath : f.newPath;
  return files;
}
