import { expectReady } from "./ready.testing";

describe("une grande carte au hasard", () => {
  expectReady(60, [1]);
  expectReady(60, [2], "tower");
  expectReady(60, [1], "castle");
  expectReady(60, [1], "manor");
  expectReady(60, [1], "alley");
});
