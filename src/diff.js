const MAX_PATCH_CHARS = 12000;
const IGNORE_EXT = [".png",".jpg",".jpeg",".gif",".svg",".pdf",".lock",".map",".min.js",".min.css"];
const IGNORE_DIR = ["dist/","build/","node_modules/"];

export function shouldReviewFile(f) {
  if (!f.patch || f.status === "removed") return false;
  const p = f.filename.toLowerCase();
  if (IGNORE_DIR.some(d => p.startsWith(d))) return false;
  if (IGNORE_EXT.some(ext => p.endsWith(ext))) return false;
  return true;
}

export function chunkPatch(patch) {
  if (!patch) return [];
  if (patch.length <= MAX_PATCH_CHARS) return [{ hunk: patch }];
  const parts = patch.split(/\n@@/).map((s,i)=>(i===0?s:"@@"+s));
  const chunks = [];
  let buf = "";
  for (const part of parts) {
    if ((buf + "\n" + part).length > MAX_PATCH_CHARS) {
      if (buf) chunks.push({ hunk: buf });
      buf = part;
    } else {
      buf += "\n" + part;
    }
  }
  if (buf) chunks.push({ hunk: buf });
  return chunks;
}
