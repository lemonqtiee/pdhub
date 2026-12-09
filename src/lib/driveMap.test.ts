import test from "node:test";
import assert from "node:assert/strict";
import { FOLDER_MIME, isDriveId, sizeText, toItem } from "./driveMap.ts";

test("maps a folder", () => {
  const i = toItem({ id: "abc1234567", name: "Logos", mimeType: FOLDER_MIME }, "root123456");
  assert.equal(i.type, "folder");
  assert.equal(i.parent, "root123456");
});
test("maps a file with extension, size and a larger thumbnail", () => {
  const i = toItem({ id: "abc1234567", name: "poster.PSD", mimeType: "image/vnd.adobe.photoshop", size: "18874368", thumbnailLink: "https://x/y=s220" }, "p");
  assert.equal(i.ext, "PSD");
  assert.equal(i.size, "18.0 MB");
  assert.equal(i.img, "https://x/y=s640");
});
test("labels Google Docs files", () => {
  const i = toItem({ id: "abc1234567", name: "Minutes", mimeType: "application/vnd.google-apps.document" }, "p");
  assert.equal(i.ext, "DOC");
  assert.equal(i.size, "Google file");
});
test("sizes read naturally", () => {
  assert.equal(sizeText(500), "1 KB");
  assert.equal(sizeText(3 * 1048576), "3.0 MB");
});
test("rejects ids that could break out of a Drive query", () => {
  assert.equal(isDriveId("1KqYHp8-nlSyMvMuSuNe4vUi-YRFxCmrf"), true);
  assert.equal(isDriveId("x' in parents or '1"), false);
  assert.equal(isDriveId(undefined), false);
});
