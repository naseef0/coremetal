import { expect, test } from "bun:test";
import HomeDataHandler from "./HomeDataHandler";

test("home page has a title and description", async () => {
  const data = await HomeDataHandler();
  expect(data.status).toBe(200);
  expect(data.PageHead.title).toBeTruthy();
  expect(data.PageHead.description).toBeTruthy();
});
