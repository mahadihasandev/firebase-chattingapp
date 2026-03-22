const FALLBACK_PALETTE = [
  ["#4f9cff", "#2f6efb"],
  ["#00b8d9", "#0a7fff"],
  ["#34c38f", "#00a46b"],
  ["#f59e0b", "#d97706"],
  ["#fb7185", "#e11d48"],
  ["#8b5cf6", "#6366f1"],
];

function firstLetter(name = "") {
  const trimmed = String(name).trim();
  return (trimmed[0] || "U").toUpperCase();
}

function pickPalette(letter = "U") {
  const index = letter.charCodeAt(0) % FALLBACK_PALETTE.length;
  return FALLBACK_PALETTE[index];
}

export function getLetterAvatarDataUri(name = "", size = 96) {
  const letter = firstLetter(name);
  const [start, end] = pickPalette(letter);
  const fontSize = Math.round(size * 0.42);
  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${start}" />
      <stop offset="100%" stop-color="${end}" />
    </linearGradient>
  </defs>
  <rect width="${size}" height="${size}" rx="${Math.round(size * 0.24)}" fill="url(#g)" />
  <text x="50%" y="50%" dominant-baseline="central" text-anchor="middle"
    fill="white" font-family="Plus Jakarta Sans, Segoe UI, sans-serif" font-size="${fontSize}" font-weight="700">${letter}</text>
</svg>`;

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export function getAvatarSrc(photoUrl, name = "") {
  if (typeof photoUrl === "string" && photoUrl.trim()) {
    return photoUrl.trim();
  }

  return getLetterAvatarDataUri(name);
}
