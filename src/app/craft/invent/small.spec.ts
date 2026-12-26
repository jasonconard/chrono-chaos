import { expectReady } from "./ready.testing";

describe("une petite carte au hasard", () => {
  expectReady(20, [1, 2]);
  expectReady(40, [1]);
  expectReady(20, [1], "tower");
  expectReady(40, [2], "alley");
  expectReady(20, [1], "castle");
  expectReady(40, [3], "castle");
  expectReady(20, [1], "manor");
  expectReady(40, [1], "manor");
  expectReady(20, [1], "planet");
  expectReady(40, [2], "planet");
});
