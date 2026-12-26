import { expectReady } from "./ready.testing";

describe("une petite carte au hasard", () => {
  expectReady(20, [1, 2]);
  expectReady(40, [1]);
});
