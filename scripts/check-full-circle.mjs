// Run against a local or staging build with CHROME_PATH set to a Chromium executable.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const origin = new URL(process.env.CIRCLE_TEST_URL || "http://localhost:3000");
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
try {
  for (const width of [320, 390, 768, 1366]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(new URL("/studio/index.html?soc=live&ref=demo", origin).href);
    await page.getByRole("button", {name:"Creator",exact:true}).click();
    assert.equal(await page.innerText("#card h2"), "Sam Ellis");
    await page.locator("#clear").click();
    await page.fill("[name=person]", "Alex Example");
    await page.click("#guide summary");
    await page.fill("#work", "Photographer");
    await page.fill("#audience", "local businesses");
    await page.click("#suggest");
    await page.click("#useBio");
    assert.ok(await page.inputValue("[name=bio]"));
    await page.locator("#layouts button").nth(1).click();
    assert.ok(await page.locator("#card article.editorial").count());
    await page.fill("[name=phone]", "01234567890");
    for (const name of ["First", "Second"]) {
      await page.click(".add");
      await page.locator(".link input[type=url]").last().fill("https://example.org/" + name);
      await page.getByLabel("Link title").last().fill(name);
    }
    await page.getByLabel("Move link up").last().click();
    assert.equal(await page.locator("#card a").last().innerText(), "First");
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const result = page.waitForEvent("download");
    await page.click(".primary");
    assert.equal((await result).suggestedFilename(), "my-circle-card.html");
    assert.equal(await page.getAttribute("#join", "href"), "/register?source=circle-card&ref=demo&soc=live");
    await page.locator("#join").evaluate(element => element.addEventListener("click", e => e.preventDefault()));
    await page.click("#join");
    const draft = await page.evaluate(() => JSON.parse(sessionStorage.getItem("cc-first-card")));
    assert.deepEqual(draft.links.map(link => link.label), ["Second","First"]);
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
