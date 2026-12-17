import dayjs from "dayjs";
import { expect, test } from "./fixture";

test("choose, change and release a seat using the keyboard", async ({
  page,
  api,
}) => {
  const alice = await api.seed("User", {
    displayName: "Alice Example",
    name: "Alice Example",
    email: "alice@example.com",
    roles: ["Trusted"],
  });
  const bob = await api.seed("User", {
    displayName: "Bob Example",
    name: "Bob Example",
    email: "bob@example.com",
    roles: ["Trusted"],
  });
  const party = await api.seed("Party", {
    seatsAvailable: 30,
    startDate: dayjs().add(1, "month").format("YYYY-MM-DD"),
    endDate: dayjs().add(1, "month").add(2, "day").format("YYYY-MM-DD"),
  });
  const dates = [dayjs().add(1, "month").format("YYYY-MM-DD")];
  await api.seed("Attending", {
    userId: alice.id,
    partyId: party.id,
    dates,
    withPc: true,
  });
  await api.seed("Attending", {
    userId: bob.id,
    partyId: party.id,
    dates,
    withPc: true,
    seatNumber: "A2",
  });
  await api.login("alice@example.com");
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/party");

  const plan = page.getByRole("region", { name: /Sitzplan/ });
  await expect(page.getByText("Noch nicht ausgewählt")).toBeVisible();
  for (const [type, label] of [
    ["DOOR", "Tür"],
    ["COUCH", "Sofa"],
    ["FRIDGE", "Kühlschrank"],
  ]) {
    const fixture = plan.locator(`[data-fixture="${type}"]`);
    await expect(fixture.getByText(label)).toBeVisible();
    await expect(fixture.locator("svg")).toBeVisible();
  }
  await expect(
    plan.getByRole("button", { name: "Platz A2, belegt von Bob Example" }),
  ).toHaveAttribute("aria-disabled", "true");
  await expect(
    plan
      .getByRole("button", { name: "Platz A2, belegt von Bob Example" })
      .getByText("Belegt"),
  ).toBeVisible();
  const firstSeat = plan.getByRole("button", { name: "Platz A1, frei" });
  await expect(firstSeat.getByText("Frei")).toBeVisible();
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute(
    "data-mantine-color-scheme",
    "dark",
  );
  await expect(firstSeat.getByText("Frei")).toBeVisible();
  await expect(
    plan
      .getByRole("button", { name: "Platz A2, belegt von Bob Example" })
      .getByText("Belegt"),
  ).toBeVisible();
  await firstSeat.focus();
  await page.keyboard.press("Enter");
  await expect(
    plan.getByRole("button", { name: "Platz A1, dein Platz" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    plan
      .getByRole("button", { name: "Platz A1, dein Platz" })
      .getByText("Dein Platz"),
  ).toBeVisible();
  await plan.getByRole("button", { name: "Platz A3, frei" }).click();
  await expect(page.getByText("Platz A3", { exact: true })).toBeVisible();
  await expect(
    plan.getByRole("button", { name: "Platz A1, frei" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    plan.getByRole("button", { name: "Platz A3, dein Platz" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Platz freigeben" }).click();
  await expect(page.getByText("Noch nicht ausgewählt")).toBeVisible();
});

test("explains why seat selection is unavailable", async ({ page, api }) => {
  const alice = await api.seed("User", {
    displayName: "Alice Example",
    name: "Alice Example",
    email: "alice@example.com",
    roles: ["Trusted"],
  });
  const party = await api.seed("Party", {
    seatsAvailable: 30,
    startDate: dayjs().add(1, "month").format("YYYY-MM-DD"),
    endDate: dayjs().add(1, "month").add(2, "day").format("YYYY-MM-DD"),
  });
  await api.seed("Attending", {
    userId: alice.id,
    partyId: party.id,
    dates: [dayjs().add(1, "month").format("YYYY-MM-DD")],
    withPc: false,
  });
  await api.login("alice@example.com");
  await page.goto("/party");

  await expect(page.getByText(/Nur Teilnehmer mit einem PC/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Platz A1, frei" }),
  ).toHaveAttribute("aria-disabled", "true");
});

test("reports a save failure and allows retrying on the deadline day", async ({
  page,
  api,
}) => {
  const alice = await api.seed("User", {
    displayName: "Alice Example",
    name: "Alice Example",
    email: "alice@example.com",
    roles: ["Trusted"],
  });
  const party = await api.seed("Party", {
    seatsAvailable: 30,
    startDate: dayjs().add(1, "month").format("YYYY-MM-DD"),
    endDate: dayjs().add(1, "month").add(2, "day").format("YYYY-MM-DD"),
    registrationDeadline: dayjs().format("YYYY-MM-DD"),
  });
  await api.seed("Attending", {
    userId: alice.id,
    partyId: party.id,
    dates: [dayjs().add(1, "month").format("YYYY-MM-DD")],
    withPc: true,
  });
  await api.login("alice@example.com");
  await page.goto("/party");
  const seat = page.getByRole("button", { name: "Platz A1, frei" });
  await expect(seat).toHaveAttribute("aria-disabled", "false");
  await page.route("**/graphql", async (route) => {
    if (route.request().postData()?.includes("setSeatPreference")) {
      await route.abort();
    } else {
      await route.continue();
    }
  });
  await seat.click();
  await expect(page.getByRole("alert")).toContainText(
    "Dein Platz konnte nicht gespeichert werden",
  );
  await expect(page.getByText("Noch nicht ausgewählt")).toBeVisible();
  await page.unrouteAll();
  await seat.click();
  await expect(
    page.getByRole("button", { name: "Platz A1, dein Platz" }),
  ).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("shows a read-only plan after the registration deadline", async ({
  page,
  api,
}) => {
  const alice = await api.seed("User", {
    displayName: "Alice Example",
    name: "Alice Example",
    email: "alice@example.com",
    roles: ["Trusted"],
  });
  const party = await api.seed("Party", {
    seatsAvailable: 30,
    startDate: dayjs().add(1, "month").format("YYYY-MM-DD"),
    endDate: dayjs().add(1, "month").add(2, "day").format("YYYY-MM-DD"),
    registrationDeadline: dayjs().subtract(1, "day").format("YYYY-MM-DD"),
  });
  await api.seed("Attending", {
    userId: alice.id,
    partyId: party.id,
    dates: [dayjs().add(1, "month").format("YYYY-MM-DD")],
    withPc: true,
    seatNumber: "A1",
  });
  await api.login("alice@example.com");
  await page.goto("/party");
  await expect(page.getByText(/Die Anmeldung ist geschlossen/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Platz A2, frei" }),
  ).toHaveAttribute("aria-disabled", "true");
  await expect(
    page.getByRole("button", { name: "Platz freigeben" }),
  ).toHaveCount(0);
});
