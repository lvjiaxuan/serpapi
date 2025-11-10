import { resolveReadme  } from './index';
import { expect, test } from "bun:test";

test("resolveReadme", async () => {
  expect(await resolveReadme()).toMatchInlineSnapshot(`
    {
      "config": {
        "apiKey": "",
        "site": "",
      },
      "params": {
        "engine": "google",
        "gl": "us",
        "hl": "en",
      },
    }
  `)
});