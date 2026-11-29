import assert from "node:assert/strict";
import { test } from "node:test";
import { dataUrlToBlob } from "./artwork.ts";

test("a data URL gives back its bytes and type", async () => {
  const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 255]);
  const url = `data:image/png;base64,${btoa(String.fromCharCode(...bytes))}`;
  const blob = dataUrlToBlob(url);
  assert.equal(blob.type, "image/png");
  assert.deepEqual(new Uint8Array(await blob.arrayBuffer()), bytes);
});

test("a parameter before base64 is allowed, anything else is refused", () => {
  assert.equal(dataUrlToBlob("data:image/jpeg;name=a.jpg;base64,AAAA").type, "image/jpeg");
  for (const url of ["data:image/png,AAAA", "https://example.com/a.png", "", "data:;base64,AAAA"]) {
    assert.throws(() => dataUrlToBlob(url), url);
  }
});
