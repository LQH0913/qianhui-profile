import { readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "../..");
const html = readFileSync(resolve(root, "index.html"), "utf8");
const script = readFileSync(resolve(root, "script.js"), "utf8");
const clock = readFileSync(resolve(root, "clock.js"), "utf8");
const carousel = readFileSync(resolve(root, "carousel/FlexCarousel.js"), "utf8");
const references = new Set();

const runtimeSources = [
  ["index.html", html],
  ["script.js", script],
  ["clock.js", clock],
  ["carousel/FlexCarousel.js", carousel],
];
for (const [name, source] of runtimeSources) {
  if (
    /(?:src|href|data-video|data-src|poster)="\/(?!\/)/.test(source) ||
    /["'`]\/assets\//.test(source) ||
    /url\(\s*["']?\/(?!\/)/.test(source)
  ) {
    throw new Error(`${name} contains a subpath-breaking root-relative URL`);
  }
}

if (!html.includes('<script src="./clock.js?v=')) {
  throw new Error("index.html must load clock.js using a relative path");
}
if (!/^\s*\(\(\)\s*=>\s*\{/m.test(clock)) {
  throw new Error("clock.js is missing its standalone initializer");
}

const placeholderChecks = [
  [
    "local time",
    /<strong\b[^>]*data-local-time[^>]*>\s*(?:--:--:--|00:00:00)\s*<\/strong>/,
  ],
  [
    "hero metric",
    /<strong\b[^>]*data-hero-metric="[^"]+"[^>]*>\s*(?:--|—)\s*<\/strong>/,
  ],
  [
    "work index",
    /data-work-index-counter[^>]*>\s*(?:--\s*\/\s*--|\d+\s*\/\s*--)\s*</,
  ],
  [
    "filter count",
    /data-filter-count="[^"]+"[^>]*>\s*(?:--|—)\s*</,
  ],
  ["work count", /data-work-count[^>]*>\s*(?:--|—|0\s*个片段)\s*</],
  ["work metadata", /data-work-meta[^>]*>\s*(?:--|—)\s*</],
  ["proposal total", /data-proposal-total[^>]*>\s*\/\s*(?:--|—)\s*</],
];
for (const [label, pattern] of placeholderChecks) {
  if (pattern.test(html)) {
    throw new Error(`index.html contains an unresolved ${label} placeholder`);
  }
}

const proposalImageTag = html.match(
  /<img\b[^>]*\bdata-proposal-image\b[^>]*>/s,
)?.[0];
if (
  !proposalImageTag?.includes(
    'src="./assets/portfolio/roommates-daily/preview/slide-01-1280.webp"',
  )
) {
  throw new Error("Proposal dialog is missing its immediate page-1 cover");
}
if (
  /data-proposal-status-text[^>]*>\s*正在加载第\s*01\s*页/.test(html)
) {
  throw new Error("Proposal dialog still starts with a loading placeholder");
}

const cspContent = html.match(
  /http-equiv="Content-Security-Policy"[\s\S]*?content="([^"]+)"/,
)?.[1];
if (!cspContent?.includes("frame-src https://player.bilibili.com")) {
  throw new Error("CSP must allow only the Bilibili player frame origin");
}
if (/<iframe\b[^>]*\bsrc=/i.test(html)) {
  throw new Error("index.html must not embed an eager iframe on first paint");
}

const blankTargetAnchors = [
  ...html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/gs),
].map((match) => match[0]);
if (
  blankTargetAnchors.some(
    (tag) => !/\bnoopener\b/.test(tag) || !/\bnoreferrer\b/.test(tag),
  )
) {
  throw new Error("A target=_blank link is missing noopener noreferrer");
}
if (
  !blankTargetAnchors.some(
    (tag) =>
      tag.includes("https://www.bilibili.com/video/BV12J2jz4EDC/") &&
      /\bnoopener\b/.test(tag) &&
      /\bnoreferrer\b/.test(tag),
  )
) {
  throw new Error("Missing safe Bilibili fallback link");
}
for (const bvid of [
  "BV12J2jz4EDC",
  "BV1re2EzREQY",
  "BV1ke2EzREPe",
  "BV1He2EzREzH",
]) {
  if (!html.includes(`data-bilibili-bvid="${bvid}"`)) {
    throw new Error(`Missing Bilibili mapping for ${bvid}`);
  }
}
if (
  !script.includes("&high_quality=1&danmaku=0") ||
  script.includes("autoplay=1")
) {
  throw new Error("Bilibili player parameters are not mobile-safe");
}
if (
  /<script[^>]+src="\.\/carousel\/FlexCarousel\.js/.test(html) ||
  !html.includes('data-carousel-entry="./carousel/FlexCarousel.js') ||
  !script.includes("function initLazyCarousel")
) {
  throw new Error("The heavy carousel module must load on demand");
}

for (const match of html.matchAll(
  /(?<path>\.\/assets\/[A-Za-z0-9_./-]+\.(?:mp4|png|jpe?g|webp|pdf|pptx))/gi,
)) {
  references.add(match.groups.path);
}

for (const match of carousel.matchAll(
  /src:\s*'(?<path>\.\/assets\/[^']+\.(?:mp4|png|jpe?g|webp))(?:\?[^']*)?'/gi,
)) {
  references.add(match.groups.path);
}

const previewImages = [
  ...html.matchAll(/<img\b[^>]*class="hover-preview"[^>]*>/gs),
].map((match) => match[0]);
if (previewImages.length !== 15) {
  throw new Error(`Expected 15 lightweight preview images, found ${previewImages.length}`);
}
if (
  previewImages.some(
    (tag) =>
      !/\bloading="lazy"/.test(tag) ||
      !/\bdecoding="async"/.test(tag) ||
      !/\bsrc="\.\/assets\/video-posters\//.test(tag),
  )
) {
  throw new Error("A card preview image is not lazy, async, or local");
}
if (/<video\b[^>]*class="hover-preview"/.test(html)) {
  throw new Error("Cards must not instantiate video elements before playback");
}

const videoTags = [...html.matchAll(/<video\b[^>]*>/gs)].map((match) => match[0]);
if (videoTags.some((tag) => !/\bpreload="(?:none|metadata)"/.test(tag))) {
  throw new Error("A video is missing preload=none or preload=metadata");
}
if (videoTags.some((tag) => !/\bposter="\.\/assets\/[^"]+"/.test(tag))) {
  throw new Error("A video is missing a local poster image");
}

const imageTags = [...html.matchAll(/<img\b[^>]*>/gs)].map((match) => match[0]);
if (imageTags.some((tag) => !/\balt="[^"]*"/.test(tag))) {
  throw new Error("An image is missing an alt attribute");
}
imageTags.slice(1).forEach((tag, index) => {
  if (!/\bloading="lazy"/.test(tag) || !/\bdecoding="async"/.test(tag)) {
    throw new Error(`Below-fold image ${index + 2} is missing lazy/async`);
  }
});

for (let page = 1; page <= 12; page += 1) {
  const number = String(page).padStart(2, "0");
  for (const relativePath of [
    `assets/portfolio/roommates-daily/preview/slide-${number}-1280.webp`,
    `assets/portfolio/roommates-daily/preview/slide-${number}-1600.webp`,
    `assets/portfolio/roommates-daily/thumbs/slide-${number}.webp`,
  ]) {
    if (!statSync(resolve(root, relativePath), { throwIfNoEntry: false })?.isFile()) {
      throw new Error(`Missing proposal asset: ${relativePath}`);
    }
  }
}

let totalBytes = 0;
for (const reference of references) {
  const relativePath = decodeURIComponent(reference.slice(2));
  const filePath = resolve(root, relativePath);

  if (!relativePath.startsWith("assets/") || relativePath.includes("..")) {
    throw new Error(`Media reference escaped assets/: ${reference}`);
  }

  let stats;
  try {
    stats = statSync(filePath);
  } catch {
    throw new Error(`Missing media file or filename case mismatch: ${relativePath}`);
  }

  if (!stats.isFile()) {
    throw new Error(`Media reference is not a file: ${relativePath}`);
  }
  if (stats.size > 100 * 1024 * 1024) {
    throw new Error(`Media file exceeds GitHub's 100 MB limit: ${relativePath}`);
  }

  const header = readFileSync(filePath).subarray(0, 128).toString("utf8");
  if (header.startsWith("version https://git-lfs.github.com/spec/v1")) {
    throw new Error(`Git LFS pointer detected instead of media data: ${relativePath}`);
  }

  totalBytes += stats.size;
}

console.log(
  `Verified ${references.size} media references (${(totalBytes / 1024 / 1024).toFixed(2)} MB).`,
);
