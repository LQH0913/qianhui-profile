import { readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "../..");
const html = readFileSync(resolve(root, "index.html"), "utf8");
const carousel = readFileSync(resolve(root, "carousel/FlexCarousel.js"), "utf8");
const references = new Set();

const absoluteMediaPath = /(?:src|data-video)="\/assets\//;
if (absoluteMediaPath.test(html)) {
  throw new Error("index.html contains a root-relative /assets path");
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

const previewSources = [
  ...html.matchAll(
    /<video\b[^>]*class="hover-preview"[^>]*>[\s\S]*?<source\s+src="([^"]*)"/g,
  ),
];
if (previewSources.length !== 15) {
  throw new Error(`Expected 15 preview videos, found ${previewSources.length}`);
}
if (previewSources.some((match) => !match[1])) {
  throw new Error("One or more preview videos have an empty source path");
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
