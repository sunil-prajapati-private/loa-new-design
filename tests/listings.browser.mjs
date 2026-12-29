import { chromium, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";

const origin = process.env.LOA_DEMO_URL ?? "http://127.0.0.1:4178/";
const browser = await chromium.launch({
  channel:
    process.env.LOA_DEMO_BROWSER_CHANNEL === "bundled" ? undefined : (process.env.LOA_DEMO_BROWSER_CHANNEL ?? "chrome"),
});
try {
  await mkdir("test-results", { recursive: true });
  const p = await browser.newPage({ viewport: { width: 1480, height: 950 } });
  await p.clock.setFixedTime(new Date("2026-12-22T06:00:00Z"));
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/*", (route) => {
    const url = route.request().url();
    if (new URL(url).origin !== new URL(origin).origin) {
      errors.push(url);
      return route.abort();
    }
    return route.continue();
  });
  p.setDefaultTimeout(7000);
  const button = (name) => p.getByRole("button", { name, exact: true }),
    click = (name) => button(name).click();
  const checkHeader = async (role) => {
    const badge = p.getByTestId("provider-type");
    assert.equal(await badge.textContent(), role);
    assert.ok(await badge.isVisible());
    assert.ok(
      await badge.evaluate((el) => {
        const b = el.getBoundingClientRect(),
          header = el.closest("header").getBoundingClientRect();
        return (
          b.top >= 0 &&
          b.bottom <= header.bottom &&
          b.right <= innerWidth &&
          b.left >= document.querySelector("header img").getBoundingClientRect().right &&
          el.scrollWidth <= el.clientWidth
        );
      }),
    );
  };
  const shot = async (name) => {
    await p.mouse.move(4, 66);
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.waitForTimeout(380);
    await checkHeader(/^(06|13|14)-/.test(name) ? "Physician" : "Hospital");
    await p.screenshot({
      path: "test-results/list-" + name + ".png",
      fullPage: !(await p.locator('[role="dialog"],[role="menu"]').count()),
    });
  };
  const logs = () => p.evaluate(() => window.listingRequests.map((x) => x.operation));
  const listSearch = () => p.locator('form[role="search"] button[type=submit]').click();
  const find = async (kind, input, value) => {
    await click("Find " + kind);
    await p.getByLabel(input, { exact: true }).fill(value);
    await p.locator("[role=dialog] button[type=submit]").click();
  };
  await p.goto(origin);
  await p.getByRole("heading", { level: 1 }).waitFor();
  await shot("01-search");
  assert.deepEqual(await logs(), []);
  await click("Find member");
  await p.getByLabel("Last name", { exact: true }).fill(" nTo ");
  await p.waitForTimeout(600);
  assert.deepEqual(await logs(), []);
  await p.locator("[role=dialog] button[type=submit]").click();
  await shot("02-members");
  assert.deepEqual(await logs(), ["member"]);
  await button("View LOAs").first().click();
  await shot("03-loas");
  assert.deepEqual(await logs(), ["member", "LOA"]);
  const checkActions = async (code) => {
    assert.equal(await p.getByRole("columnheader", { name: "Details", exact: true }).count(), 0);
    await p.getByRole("columnheader", { name: "Actions", exact: true }).waitFor();
    assert.equal(
      await p
        .locator("tbody tr td:last-child")
        .getByRole("button", { name: "Expand " + code, exact: true })
        .count(),
      1,
    );
  };
  const headings = async (label) =>
    p.getByRole("table", { name: label, exact: true }).locator(":scope > thead th").allTextContents();
  assert.deepEqual(await headings("LOAs"), [
    "LOA Code",
    "LOA Type",
    "Member Name (Patient)",
    "Creation Time",
    "Last updated",
    "LOA Status",
    "LOA Requester",
    "Actions",
  ]);
  await checkActions("OP_CL-1042");
  await click("Expand OP_CL-1042");
  await shot("04-lines");
  assert.deepEqual(await logs(), ["member", "LOA", "lines"]);
  assert.equal(await p.locator("table table tbody tr").count(), 3);
  assert.deepEqual(await headings("Lines OP_CL-1042"), [
    "Line",
    "Service",
    "Doctor",
    "Hospital",
    "Availment From",
    "Availment To",
    "Line status",
  ]);
  for (const label of ["Approved/Disapproved Time", "TAT", "Messages", "42 mins, 0 secs"])
    await p.getByText(label, { exact: true }).first().waitFor();
  await click("Expand IP-1038");
  assert.equal(await p.locator("table table").count(), 1);
  await click("Collapse IP-1038");
  await click("Reset");
  await p.getByRole("tab", { name: "Pending", exact: true }).click();
  assert.equal((await logs()).length, 4);
  await click("Reset");
  const chooseDay = async (i, day) => {
    await p.locator('[role=search] button[aria-label^="Choose date"]').nth(i).click();
    await p.getByRole("gridcell", { name: String(day), exact: true }).click();
    await p.waitForTimeout(350);
  };
  await chooseDay(0, 20);
  await chooseDay(1, 20);
  assert.equal((await logs()).length, 4);
  await listSearch();
  await button("Expand IP-1038").waitFor();
  assert.equal(await button("Expand OP_CL-1042").count(), 0);
  await chooseDay(0, 21);
  await listSearch();
  await p.getByRole("alert").waitFor();
  assert.equal((await logs()).length, 5);
  await click("Reset");
  await listSearch();
  await click("Next loas page");
  await click("Previous loas page");
  await click("Columns");
  await shot("15-columns");
  await p.getByRole("menuitemcheckbox", { name: "LOA Requester" }).click();
  await p.keyboard.press("Escape");
  assert.equal(await p.getByRole("columnheader", { name: "LOA Requester" }).count(), 0);
  await click("Reset");
  await p.getByRole("combobox", { name: "LOA type" }).click();
  await p.getByRole("option", { name: "Dental" }).click();
  await listSearch();
  await button("Expand DE-1021").waitFor();
  assert.equal(await button("Expand OP_CL-1042").count(), 0);
  await click("Reset");
  const modal = p.locator("[role=dialog]");
  const modalSearch = () => modal.locator("button[type=submit]").click();
  const beforeDoctor = await logs();
  await click("Find doctor");
  await p.waitForTimeout(520);
  assert.deepEqual(await logs(), beforeDoctor);
  await modalSearch();
  await click("Next");
  await modal.getByText("Dr. Paula Ong").waitFor();
  await click("Previous");
  await p.getByLabel("Last name", { exact: true }).fill("rUz");
  await modalSearch();
  await shot("07-affiliated-doctors");
  assert.equal(await button("View LOAs").count(), 2);
  assert.doesNotMatch(await modal.innerText(), /Luis/);
  await p.getByLabel("First name", { exact: true }).fill("Lea");
  await modalSearch();
  assert.equal(await button("View LOAs").count(), 1);
  await click("View LOAs");
  await button("Expand OP_CL-1042").waitFor();
  await click("Reset");
  await find("doctor", "Last name", "Ong");
  await click("View LOAs");
  await button("Expand DE-1021").waitFor();
  await click("Reset");
  await find("doctor", "Last name", "Lim");
  await modal.getByRole("row").filter({ hasText: "D02" }).getByRole("button").click();
  await button("Expand OP_CL-1042").waitFor();
  await click("View LOA OP_CL-1042");
  await shot("08-loa-view");
  const pdf = p.waitForEvent("download");
  await click("Download PDF");
  assert.equal((await pdf).suggestedFilename(), "OP_CL-1042.pdf");
  await click("Close");
  await click("Documents for LOA OP_CL-1042");
  await modal.getByText("Service record").waitFor();
  await shot("16-loa-documents");
  await click("Close");
  await click("Linked claims for OP_CL-1042");
  await shot("17-linked-claim");
  assert.deepEqual(await headings("Linked claims"), ["Claim Code", "Claim Status"]);
  await click("Open claim CL-2042");
  await button("Expand CL-2042").waitFor();
  await click("Documents for claim CL-2042");
  await shot("09-claim-documents");
  assert.doesNotMatch(await modal.innerText(), /Ultrasound/);
  await click("Close");
  await click("Reset");
  await find("doctor", "Last name", "Lim");
  await modal.getByRole("row").filter({ hasText: "D02" }).getByRole("button").click();
  assert.equal(await button("Expand CL-2042").count(), 0);
  await click("Reset");
  await click("Claims");
  await shot("11-claims-search");
  await p.getByLabel("Claim code", { exact: true }).fill("l-204");
  const beforeDates = await logs();
  await p.getByLabel("LOA code", { exact: true }).fill("p_cL-10");
  await chooseDay(2, 20);
  await chooseDay(3, 20);
  assert.deepEqual(await logs(), beforeDates);
  await listSearch();
  await p.getByText("No matching claims.").waitFor();
  await chooseDay(2, 19);
  await chooseDay(3, 21);
  await listSearch();
  await p.getByText("Partially Approved", { exact: true }).waitFor();
  assert.deepEqual(await headings("Claims"), [
    "Claim code",
    "Member",
    "Created",
    "Submitted",
    "Last updated",
    "Status",
    "Actions",
  ]);
  await checkActions("CL-2042");
  await shot("12-claims-list");
  await click("Expand CL-2042");
  await shot("05-claims");
  assert.deepEqual(await headings("Lines CL-2042"), [
    "Line",
    "Service",
    "Doctor",
    "Hospital",
    "Availment from",
    "Availment to",
    "Line status",
    "LOA code",
  ]);
  const beforeFull = await logs();
  await click("View full claim details");
  await p.getByText("Payment receiver").first().waitFor();
  await click("Hide full claim details");
  assert.deepEqual(await logs(), beforeFull);
  assert.equal(await p.locator("table table tbody tr").count(), 2);
  await click("Account");
  await p.getByRole("menuitem", { name: "Dr. Lea Cruz" }).click();
  await p.locator('select[aria-label="Select hospital"]').selectOption("H01");
  await find("hospital", "Hospital name", "stFi");
  await shot("13-hospital");
  await click("Select");
  await listSearch();
  await click("Expand CL-2042");
  assert.equal(await p.locator("table table tbody tr").count(), 1);
  assert.match(await p.locator("table table").innerText(), /Ultrasound/);
  await shot("06-physician");
  const trace = await logs();
  await p.locator('select[aria-label="Select hospital"]').selectOption("H02");
  assert.deepEqual(await logs(), trace);
  await listSearch();
  await p.getByText("No matching claims.").waitFor();
  await p.locator('select[aria-label="Select hospital"]').selectOption("H01");
  await click("Letter of Authorization");
  await click("Find member");
  await p.getByRole("combobox", { name: "Search by" }).click();
  await p.getByRole("option", { name: "Card number" }).click();
  const card = p.getByRole("textbox", { name: "Card number", exact: true });
  await card.fill("0142");
  await modalSearch();
  await expect(modal.getByRole("alert")).toContainText("complete six-digit card number");
  await card.fill("880142");
  await p.locator("[role=dialog] button[type=submit]").click();
  await shot("14-card");
  await click("View LOAs");
  await click("Export");
  const download = p.waitForEvent("download");
  await p.getByRole("menuitem", { name: "CSV" }).click();
  assert.equal((await download).suggestedFilename(), "LOA.csv");
  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForTimeout(400);
  await checkHeader("Physician");
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await click("Expand OP_CL-1042");
  assert.equal(await p.locator("table table tbody tr").count(), 2);
  await click("Collapse OP_CL-1042");
  await click("Find member");
  await p.getByLabel("Last name", { exact: true }).fill("Santos");
  await p.getByLabel("First name", { exact: true }).fill("Mia");
  await p.locator("[role=dialog] button[type=submit]").click();
  assert.equal(await button("View LOAs").count(), 2);
  await p.keyboard.press("Escape");
  await p.setViewportSize({ width: 1480, height: 950 });
  await p.reload();
  await p.setViewportSize({ width: 390, height: 844 });
  await checkHeader("Hospital");
  await p.setViewportSize({ width: 1480, height: 950 });
  await click("Find doctor");
  await p.getByRole("combobox", { name: "Search by" }).click();
  await p.getByRole("option", { name: "Provider code" }).click();
  const providerCode = p.getByRole("textbox", { name: "Provider code" });
  await providerCode.fill("d05");
  await modalSearch();
  await modal.getByText("No matching affiliated doctors.").waitFor();
  await providerCode.fill("01");
  await modalSearch();
  await shot("20-doctor-code");
  await click("View LOAs");
  await click("Cancel LOA IP-1038");
  await click("Cancel LOA");
  await click("No, keep LOA");
  await click("Cancel LOA IP-1038");
  await click("Cancel LOA");
  await shot("10-confirm-cancel");
  await click("Yes, Cancel LOA");
  await p.getByText("LOA IP-1038 cancelled.").waitFor();
  assert.equal(await button("Cancel LOA IP-1038").count(), 0);
  await click("Add claim for EM-1060");
  await shot("18-add-claim");
  await click("Create claim");
  await button("Expand CL-3001").waitFor();

  await click("Add a Claim");
  await expect(p.getByRole("heading", { name: "Add claim", exact: true })).toBeVisible();
  await click("Claims list");
  await expect(p.getByText("No search results yet.")).toBeVisible();
  await click("Letter of Authorization");
  await click("Add LOA");
  await expect(p.getByRole("heading", { name: "Request LOA", exact: true })).toBeVisible();
  const requester = p.getByRole("textbox", { name: "LOA requester name" });
  await requester.fill("Demo reviewer");
  await click("LOA list");
  await expect(p.getByText("No search results yet.")).toBeVisible();
  await p.goBack();
  await expect(requester).toHaveValue("Demo reviewer");
  assert.deepEqual(errors, []);
  process.stdout.write(
    "Passed LOA and Claims listings, scoped lookups and actions, form navigation and draft retention.\n",
  );
} finally {
  await browser.close();
}
