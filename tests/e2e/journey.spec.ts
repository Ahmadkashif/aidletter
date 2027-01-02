import { writeFileSync } from "node:fs";
import { expect, type Page, type Request, test } from "@playwright/test";
import { checkPage, lastMail, linkIn, newEmail, openMenu, password, signIn, signUp } from "./helpers";

// Each run has its own address, so the sign-up limit does not stop the tests.
test.beforeEach(async ({ context }, info) => {
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.1.${info.workerIndex}.${info.parallelIndex + info.testId.charCodeAt(0) + info.testId.charCodeAt(5)}` });
});

const PDF = "public/samples/tilden-valley.pdf", PHOTO = "public/samples/photo.jpg";
/** Page errors, and every request the page makes. */
function watch(page: Page) {
  const errors: string[] = [], sent: Request[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("request", (r) => sent.push(r));
  return { errors, sent };
}
async function addStudents(page: Page, ...names: string[]) {
  await page.goto("/app");
  await page.getByLabel("First names or nicknames, one on each line").fill(names.join("\n"));
  await page.getByRole("button", { name: "Add students" }).click();
  await (names.length === 1 ? page.waitForURL("**/students/*") : expect(page.getByRole("link", { name: names[0], exact: true })).toBeVisible());
}
const letter = async (page: Page, file: string | string[]) => {
  await page.getByRole("link", { name: "Add a letter" }).click();
  await page.waitForURL("**/letter");
  await page.locator("input[type=file]").setInputFiles(file);
  await expect(page.getByRole("heading", { name: "Check each line against the letter" })).toBeVisible({ timeout: 60_000 });
};
const kind = (page: Page, line: string | RegExp) => page.getByRole("combobox", { name: line });
const right = (page: Page, line: string | RegExp) => page.getByRole("button", { name: line });

test("a letter goes from a PDF to the family page, and no price shows before every marked line is confirmed", async ({ page }) => {
  const { errors, sent } = watch(page);
  await signUp(page);
  await addStudents(page, "Maya");
  const student = page.url();
  await letter(page, PDF);
  await expect(page.getByLabel("College", { exact: true })).toHaveValue("Tilden Valley College");
  await checkPage(page);
  const sum = page.locator(".sum");
  await expect(sum).toContainText("No price yet. 2 lines left to confirm");
  await page.getByRole("button", { name: "These lines match the letter" }).click();
  await expect(sum.getByRole("alert")).toContainText("2 marked lines are still to be confirmed");
  await expect(page).toHaveURL(/\/letter$/);

  // Saved half way: no price on the student's page, the list, the family page or the spreadsheet.
  await page.getByRole("button", { name: "Save and finish later" }).click();
  await page.waitForURL(student);
  await expect(page.getByText("No price until someone has checked the lines")).toBeVisible();
  await expect(page.getByRole("link", { name: "Page for the family" })).toHaveCount(0);
  const none = async () => { for (const at of [student, `${student}/family`, "/app"]) { await page.goto(at); await expect(page.locator("main")).not.toContainText("$"); } const csv = await (await page.request.get("/api/caseload")).text(); expect(csv).toContain("Tilden Valley College"); expect(csv).not.toMatch(/\d{4,}/); };
  await none();

  // Come back to it. One marked line is still open after the first is confirmed.
  await page.goto(student);
  await page.getByRole("link", { name: "Tilden Valley College" }).click();
  await expect(page.getByText("We never kept the letter itself")).toBeVisible();
  await right(page, /That's right, Valley Opportunity/).click();
  await expect(sum.getByRole("alert")).toContainText('Choose what "Valley Opportunity Award" is first.');
  await kind(page, /What it is, Valley Opportunity/).selectOption("grant");
  await expect(sum).toContainText("No price yet");
  await right(page, /That's right, Valley Opportunity/).click();
  await expect(sum).toContainText("No price yet. 1 line left to confirm");
  await expect(sum).not.toContainText("$");
  await kind(page, /What it is, Please send/).selectOption("skip");
  await right(page, /That's right, Please send/).click();
  // 60,000 of costs less 24,000, 5,400 and 3,000 of free money. Loans and pay from a job take nothing off.
  await expect(sum).toContainText("Price for the year: $27,600");
  await checkPage(page);
  await page.getByRole("button", { name: "These lines match the letter" }).click();
  await page.waitForURL(student);
  await expect(page.getByText("$27,600")).toBeVisible();
  await checkPage(page);

  await page.getByRole("link", { name: "Page for the family" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Maya");
  await expect(page.locator(".family")).toContainText("$27,600");
  await page.getByRole("link", { name: "Español" }).click();
  await expect(page.locator(".family")).toContainText("Dinero gratis. No se devuelve");
  await expect(page.locator(".family")).toHaveAttribute("lang", "es");
  await checkPage(page);
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("button", { name: "Print or save as PDF" })).toBeHidden(); await expect(page.locator("header")).toBeHidden();
  await expect(page.locator(".family")).toBeVisible();
  await page.emulateMedia({ media: "screen" });

  // The file never left the browser: every request stays on this site, and nothing sent holds the letter's other words or a file.
  const here = new URL(page.url()).origin, bodies = sent.filter((r) => r.method() !== "GET").map((r) => r.postDataBuffer()?.toString("latin1") ?? "");
  expect([...new Set(sent.map((r) => new URL(r.url())).filter((u) => u.protocol !== "blob:" && u.protocol !== "data:").map((u) => u.origin))]).toEqual([here]);
  expect(bodies.length).toBeGreaterThan(3);
  for (const b of bodies) { expect(b).not.toMatch(/%PDF|Congratulations|Office of Financial Aid|multipart/); expect(b.length).toBeLessThan(5000); }
  expect(errors).toEqual([]);
});

test("a photo: every line has to be confirmed", async ({ page }) => {
  const { errors, sent } = watch(page);
  await signUp(page); await addStudents(page, "Noor"); await letter(page, PHOTO);
  await expect(page.getByText("This letter has a photo or picture in it")).toBeVisible();
  const sum = page.locator(".sum"), buttons = page.getByRole("button", { name: /^That's right/ });
  await expect(buttons).toHaveCount(9);
  for (let i = 9; i > 0; i--) { await expect(sum).toContainText(`${i} ${i === 1 ? "line" : "lines"} left to confirm`); await expect(sum).not.toContainText("$"); await buttons.first().click(); }
  // 30,650 of costs less 8,600 of grants.
  await expect(sum).toContainText("Price for the year: $22,050");
  await checkPage(page);
  await page.getByRole("button", { name: "These lines match the letter" }).click();
  await page.waitForURL("**/students/*");
  await expect(page.getByText("$22,050")).toBeVisible();
  for (const r of sent.filter((x) => x.method() !== "GET")) expect(r.postDataBuffer()?.length ?? 0).toBeLessThan(5000);
  expect(errors).toEqual([]);
});

test("when a table has other people's amounts beside the student's, the person picks the column", async ({ page }) => {
  await signUp(page); await addStudents(page, "Ola"); await letter(page, "study/test2/letter-13.pdf");
  const groups = page.getByRole("group", { name: /^Which amount for/ }), n = await groups.count();
  expect(n).toBeGreaterThan(1);
  await expect(page.locator(".sum")).toContainText("No price yet"); await expect(page.locator(".sum")).not.toContainText("$");
  await page.getByRole("button", { name: "That's right, Housing and food" }).click();
  await expect(page.locator(".sum").getByRole("alert")).toContainText('Choose the amount for "Housing and food" first.');
  const first = groups.first().getByRole("button").last(), words = (await first.textContent())!.split(":")[0];
  await first.click();
  // One pick fills the other lines, but each is still confirmed by hand.
  for (const g of await groups.all()) await expect(g.getByRole("button", { name: new RegExp(`^${words.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}:`) })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".sum")).toContainText("No price yet");
  await checkPage(page);
  // At home: 34,100 of costs less 14,000 of free money.
  const left = page.getByRole("button", { name: /^That's right/ });
  while (await left.count()) { const l = (await left.first().getAttribute("aria-label"))!.replace("That's right, ", ""), k = page.getByRole("combobox", { name: `What it is, ${l}` }); if (await k.inputValue() === "ask") await k.selectOption("grant"); await left.first().click(); }
  await expect(page.locator(".sum")).toContainText("Price for the year: $20,100");
});

test("a payment plan listed as aid never becomes a cost", async ({ page }) => {
  await signUp(page); await addStudents(page, "Ola"); await letter(page, "study/look/payment-plan.pdf");
  const sum = page.locator(".sum"), plan = page.getByRole("combobox", { name: "What it is, Tuition Payment Plan" }), left = page.getByRole("button", { name: /^That's right/ });
  await expect(plan).toHaveValue("ask");
  await expect(page.getByText("This may be a way to pay, or money that comes back, and not a cost or aid.")).toBeVisible();
  const others = (await left.evaluateAll((all) => all.map((b) => b.getAttribute("aria-label")!))).filter((l) => !l.includes("Payment Plan"));
  for (const o of others) { const k = page.getByRole("combobox", { name: `What it is, ${o.replace("That's right, ", "")}` }); if (await k.inputValue() === "ask") await k.selectOption("grant"); await page.getByRole("button", { name: o }).click(); }
  // Only the plan is left, and that is enough to hold the price back.
  await expect(sum).toContainText("1 line left to confirm"); await expect(sum).not.toContainText("$");
  await page.getByRole("button", { name: "That's right, Tuition Payment Plan" }).click();
  await expect(sum.getByRole("alert")).toContainText('Choose what "Tuition Payment Plan" is first.');
  await checkPage(page);
  await plan.selectOption("skip");
  if (await page.getByRole("button", { name: "That's right, Tuition Payment Plan" }).count()) await page.getByRole("button", { name: "That's right, Tuition Payment Plan" }).click();
  // The letter leaves out personal costs, so the price is only "so far".
  await expect(sum).toContainText("Price so far: $37,000");
});

test("declined money, a reduction and missing costs: three letters, and only complete ones are ranked", async ({ page }, info) => {
  const make = async (college: string, costs: [string, string][], aid: [string, string][]) => {
    const table = (rows: [string, string][]) => `<table style="width:420px">${rows.map(([a, b]) => `<tr><td>${a}</td><td style="text-align:right">${b}</td></tr>`).join("")}</table>`;
    await page.setContent(`<h1>${college} College</h1><h3>Estimated costs</h3>${table(costs)}<h3>Grants and scholarships</h3>${table(aid)}`);
    const file = info.outputPath(`${college}.pdf`); writeFileSync(file, await page.pdf()); return file;
  };
  const all: [string, string][] = [["Tuition and fees", "$26,000"], ["Housing", "$6,000"], ["Food", "$4,000"], ["Books and supplies", "$1,000"], ["Transportation", "$1,000"], ["Personal costs", "$2,000"]];
  const alder = await make("Alder", all, [["Alder Grant", "$10,000"], ["Merit Scholarship (declined)", "$6,000"], ["State Grant - not eligible", "$4,000"]]);
  const dogwood = await make("Dogwood", all, [["Dogwood Grant", "$9,000"], ["Less: reduction of grant", "-$2,000"]]);
  const cedar = await make("Cedar", [["Tuition and fees", "$26,000"], ["Housing and food", "$8,000"], ["Total cost", "$34,000"]], [["Cedar Grant", "$10,000"]]);
  await signUp(page); await addStudents(page, "Ines"); const student = page.url(), sum = page.locator(".sum"), save = async () => { await page.getByRole("button", { name: "These lines match the letter" }).click(); await page.waitForURL(student); };

  await letter(page, alder);
  await expect(sum).toContainText("No price yet. 2 lines left to confirm");
  await right(page, /That's right, Merit Scholarship/).click();
  await expect(sum.getByRole("alert")).toContainText('Choose what "Merit Scholarship (declined)" is first.');
  await expect(page.getByText("These words say this money may not be given.").first()).toBeVisible();
  await checkPage(page); if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/doubt-${info.project.name}.png`, fullPage: true });
  for (const n of ["Merit Scholarship", "State Grant"]) { await kind(page, new RegExp(`What it is, ${n}`)).selectOption("skip"); await right(page, new RegExp(`That's right, ${n}`)).click(); }
  await expect(sum).toContainText("Price for the year: $30,000"); await save();

  await letter(page, dogwood);
  await expect(page.getByLabel(/Amount for the year, Less/)).toHaveValue("-2000");
  await right(page, /That's right, Less/).click();
  await expect(sum).toContainText("Price for the year: $33,000"); await expect(sum).toContainText("takes $2,000 off the free money"); await save();

  await letter(page, cedar);
  await expect(sum).toContainText("Price so far: $24,000"); await expect(sum).toContainText("The letter leaves out books, transportation and personal costs"); await save();
  await expect(page.locator(".offers h3")).toHaveText(["Alder College", "Dogwood College", "Cedar College"]);
  await expect(page.getByText("so these prices can't be ranked")).toBeVisible(); await expect(page.getByText("The lowest price is")).toHaveCount(0);
  await checkPage(page); if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/compare-${info.project.name}.png`, fullPage: true });
  await page.goto(`${student}/family?lang=es`); await expect(page.locator(".family")).toContainText("quita $2,000 del dinero gratis"); await expect(page.locator(".family")).toContainText("Sin libros, transporte y gastos personales"); await checkPage(page);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/family-${info.project.name}.png`, fullPage: true });
});

test("a table inside a picture on a page of text is read, and marks every line", async ({ page }, info) => {
  await page.setContent(`<h1>Elmhollow College</h1><p>Dear student, here is your offer.</p><table><tr><td>Tuition and fees</td><td>$31,000</td></tr><tr><td>Housing and food</td><td>$12,000</td></tr></table><p>Your awards are below.</p><img>`);
  await page.evaluate(() => {
    const c = document.createElement("canvas"), x = c.getContext("2d")!; c.width = 1200; c.height = 300;
    x.fillStyle = "#fff"; x.fillRect(0, 0, 1200, 300); x.fillStyle = "#000"; x.font = "40px Arial";
    for (const [i, [a, b]] of [["Elmhollow Grant", "$9,000"], ["Direct Unsubsidized Loan", "$5,500"]].entries()) { x.fillText(a, 20, 90 + i * 110); x.fillText(b, 900, 90 + i * 110); }
    const i = document.querySelector("img")!; i.width = 600; i.src = c.toDataURL();
  });
  const file = info.outputPath("mixed.pdf"); writeFileSync(file, await page.pdf());
  await signUp(page); await addStudents(page, "Uma"); await letter(page, file);
  await expect(page.getByLabel("Amount for the year, Elmhollow Grant")).toHaveValue("9000");
  await expect(kind(page, "What it is, Direct Unsubsidized Loan")).toHaveValue("loan");
  await expect(page.getByRole("button", { name: /^That's right/ })).toHaveCount(4);
  await expect(page.locator(".sum")).toContainText("No price yet. 4 lines left to confirm");
});

test("typing a letter in by keyboard, comparing, choosing, and a file that isn't a letter", async ({ page }) => {
  const { errors } = watch(page);
  await signUp(page); await addStudents(page, "Ines");
  await page.getByRole("link", { name: "Add a letter" }).click();
  await page.locator("input[type=file]").setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hello") });
  await expect(page.getByRole("alert").filter({ hasText: "isn't a PDF or a photo" })).toBeVisible();
  const type = async (college: string, amounts: [string, string][]) => {
    await page.getByRole("button", { name: "Type it in instead" }).focus(); await page.keyboard.press("Enter");
    await page.getByLabel("College", { exact: true }).fill(college);
    for (const [k, v] of amounts) await page.getByLabel(`Amount for the year, ${k}`, { exact: true }).fill(v);
    await page.getByRole("button", { name: "These lines match the letter" }).focus(); await page.keyboard.press("Enter");
    await page.waitForURL("**/students/*");
  };
  const costs: [string, string][] = [["Tuition and fees", "$20,000"], ["Housing", "8000"], ["Food", "4000"], ["Books and supplies", "1000"], ["Transportation", "1000"], ["Personal costs", "1000"]];
  await type("Elm College", [...costs, ["Federal Pell Grant", "5000"], ["Direct Subsidized Loan", "3500"]]);
  await page.getByRole("link", { name: "Add a letter" }).click();
  await type("Oak College", [...costs, ["College grant or scholarship", "12,000"]]);
  await expect(page.locator(".offers h3")).toHaveText(["Oak College", "Elm College"]);
  await expect(page.getByText("The lowest price is $7,000 a year under the highest.")).toBeVisible();
  await page.getByRole("button", { name: "Ines chose this" }).last().click();
  await expect(page.getByRole("button", { name: "Undo the choice" })).toBeVisible();
  await page.goto("/app");
  await expect(page.getByRole("heading", { name: /^Has chosen/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test("every way to fill in a student is kept", async ({ page }) => {
  await signUp(page); await addStudents(page, "Ravi");
  for (const [label, values] of [["These letters are for", ["2", "3", "4", "1"]], ["Will live", ["home", "campus"]], ["For federal aid, the student is", ["yes", "no"]], ["Family page in", ["es", "en"]]] as const) for (const v of values) {
    await page.getByText("About Ravi").click();
    await page.getByLabel(label).selectOption(v);
    await Promise.all([page.waitForEvent("load"), page.getByRole("button", { name: "Save", exact: true }).click()]);
    await page.getByText("About Ravi").click();
    await expect(page.getByLabel(label)).toHaveValue(v);
    await page.reload();
  }
});

test("an adviser sees only their own students; reset, export, delete", async ({ page, browser }) => {
  const { errors } = watch(page), email = await signUp(page), guest = newEmail("guest");
  await addStudents(page, "Ash", "Birch");
  await page.getByRole("link", { name: "Birch" }).click(); await page.waitForURL("**/students/*");
  const birch = page.url();
  await openMenu(page);
  await page.getByRole("link", { name: "Program", exact: true }).click(); await page.waitForURL("**/app/settings");
  // The zone came from the browser when the workspace was made.
  const zone = page.getByRole("combobox", { name: "Time zone" }); await expect(zone).toHaveValue(await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone));
  await zone.selectOption("America/Los_Angeles"); await page.getByRole("button", { name: "Save time zone" }).click(); await expect(page.getByText("Saved.")).toBeVisible(); await page.reload(); await expect(zone).toHaveValue("America/Los_Angeles");
  await page.getByLabel("Email of the person to invite").fill(guest);
  await page.getByRole("button", { name: "Invite", exact: true }).click();
  await expect(page.getByText(guest)).toBeVisible();
  const other = await browser.newContext(), theirs = await other.newPage();
  await theirs.goto(linkIn(lastMail(guest)));
  await expect(theirs.getByRole("heading", { name: "Join Corner Program" })).toBeVisible();
  await checkPage(theirs);
  await theirs.getByLabel("Your name").fill("Guest");
  await theirs.getByLabel("Password").fill(password);
  await theirs.getByRole("button", { name: "Create account and join" }).click();
  await theirs.waitForURL("**/app");
  await expect(theirs.getByText("Ash")).toHaveCount(0);

  await page.goto(birch);
  await page.getByText("About Birch").click();
  await page.getByLabel("Adviser").selectOption({ label: "Guest" });
  await Promise.all([page.waitForEvent("load"), page.getByRole("button", { name: "Save", exact: true }).click()]);
  await theirs.goto("/app");
  await expect(theirs.getByRole("link", { name: "Birch" })).toBeVisible();
  await expect(theirs.getByText("Ash")).toHaveCount(0);
  await theirs.goto("/app/settings");
  await expect(theirs.getByText("Pacific. An owner can change it.")).toBeVisible(); await expect(theirs.getByRole("combobox", { name: "Time zone" })).toHaveCount(0);
  await expect(theirs.getByRole("button", { name: "Delete program" })).toHaveCount(0);
  await theirs.goto("/app/history");
  await expect(theirs.getByText(/only an owner/i)).toBeVisible();
  await other.close();

  await page.getByText("About Birch").click();
  await page.getByRole("button", { name: "Delete student" }).click();
  await page.getByRole("button", { name: /^Yes/ }).click();
  await page.waitForURL("**/app");
  await expect(page.getByText("Birch")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Ash" })).toBeVisible();

  await openMenu(page);
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/");
  await page.goto("/forgot");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send me a link" }).click();
  await expect(page.getByText("a link is on its way")).toBeVisible();
  await page.goto(linkIn(lastMail(email)));
  await page.getByLabel("New password").fill("a brand new password");
  await page.getByRole("button", { name: "Save new password" }).click();
  await page.waitForURL("**/sign-in?reset=1");
  await signIn(page, email, "a brand new password");
  await expect(page.getByRole("link", { name: "Ash" })).toBeVisible();

  await page.goto("/app/settings");
  const zip = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download everything" }).click();
  expect((await zip).suggestedFilename()).toMatch(/\.zip$/);
  await page.getByRole("button", { name: "Delete program" }).click();
  await page.getByRole("button", { name: /^Yes/ }).click();
  await page.waitForURL("**/welcome");
  expect(errors).toEqual([]);
});

test("the letter on the home page answers to the pens and to typing", async ({ page }) => {
  await page.goto("/");
  const hero = page.locator(".hero");
  await expect(hero).toContainText("No price until you know");
  await page.getByRole("button", { name: "It's free money" }).click();
  await expect(hero).not.toContainText("No price until you know");
  const free = await hero.innerText();
  const line = hero.getByRole("textbox").filter({ visible: true });
  for (const l of await line.all()) if (/Achievement Scholarship/.test(await l.inputValue())) { await l.fill("Achievement Loan"); break; }
  await expect.poll(() => hero.innerText()).not.toBe(free);
  await checkPage(page);
});

test("the sample caseload fills every screen without an account", async ({ page }) => {
  const { errors } = watch(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Open the sample caseload" }).click();
  await page.waitForURL("**/app");
  await expect(page.getByText("Every student and college here is made up.")).toBeVisible();
  for (const h of ["Letters to check", "Money or costs still missing", "Ready to compare", "Has chosen", "Waiting for letters"]) await expect(page.getByRole("heading", { name: new RegExp(`^${h}`) })).toBeVisible();
  await checkPage(page);
  const links = await page.locator("[data-student] a").evaluateAll((a) => [...new Set(a.map((x) => (x as HTMLAnchorElement).href))]);
  expect(links.length).toBe(9);
  for (const l of links) { await page.goto(l); await checkPage(page); for (const s of await page.locator("summary").all()) await s.click(); await checkPage(page); }
  await page.goto("/app"); await page.getByRole("link", { name: "Maribel" }).click();
  await page.getByRole("link", { name: "See or change the lines" }).first().click();
  await expect(page.getByRole("heading", { name: "The lines of the letter" })).toBeVisible(); await checkPage(page);
  const csv = page.waitForEvent("download");
  await page.goto("/app");
  await page.getByLabel("Find a student").fill("zz"); await expect(page.getByText("Nobody by that name")).toBeVisible();
  await page.getByLabel("Find a student").fill("mar"); await expect(page.getByRole("link", { name: "Maribel" })).toBeVisible(); await expect(page.getByRole("link", { name: "Kofi" })).toBeHidden(); await page.getByRole("link", { name: "Download this list for a spreadsheet" }).click();
  expect((await csv).suggestedFilename()).toMatch(/\.csv$/);
  for (const p of ["/app/history", "/app/settings"]) { await page.goto(p); await checkPage(page); }
  expect(errors).toEqual([]);
});

test("on a phone the links are behind one Menu button", async ({ page }, info) => {
  await page.goto("/");
  const button = page.getByRole("button", { name: "Menu", exact: true }), link = page.locator("header").getByRole("link", { name: "Pricing" });
  await expect(page.getByRole("button", { name: "Open the sample caseload" })).toBeInViewport();
  if (info.project.name !== "phone") { await expect(button).toBeHidden(); await expect(link).toBeVisible(); return; }
  await expect(link).toBeHidden();
  expect((await page.locator("header").boundingBox())!.height).toBeLessThan(80);
  await button.click(); await checkPage(page);
  await page.keyboard.press("Escape"); await expect(link).toBeHidden(); await expect(button).toBeFocused();
  await button.click(); await link.click();
  await page.waitForURL("**/pricing");
});

test("a message from the contact page is kept", async ({ page }) => {
  await page.goto("/contact");
  await page.getByLabel("Your name").fill("Sam");
  await page.getByLabel("Email").fill("sam@example.com");
  await page.getByLabel("Message").fill("Hello there");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByRole("status").filter({ hasText: /message/ })).toBeVisible();
});

test("wrong password says so", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("nobody@example.com");
  await page.getByLabel("Password").fill("not the password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Invalid email or password" })).toBeVisible();
});

test("every page is accessible and fits the screen", async ({ page }) => {
  for (const path of ["/", "/how-it-works", "/pricing", "/method", "/help", "/contact", "/privacy", "/terms", "/sign-up", "/sign-in", "/forgot", "/reset", "/no-such-page"]) {
    await page.goto(path);
    if (path === "/help") for (const s of await page.locator("summary").all()) await s.click();
    await checkPage(page);
  }
  await signUp(page);
  for (const path of ["/app", "/app/history", "/app/settings", "/app/account"]) { await page.goto(path); await checkPage(page); }
});
