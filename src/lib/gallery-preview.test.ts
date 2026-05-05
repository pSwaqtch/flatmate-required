import test from "node:test";
import assert from "node:assert/strict";
import { getMapThumbnailSrc } from "./gallery-preview.ts";

test("getMapThumbnailSrc returns the dedicated map thumbnail asset", () => {
  assert.equal(
    getMapThumbnailSrc(),
    "https://commons.wikimedia.org/wiki/Special:FilePath/Google_Maps_icon_(2015-2020).svg",
  );
});
