import { expect, test } from "@playwright/test";
import { makeMe, makeRoom, mockRoomApis } from "./fixtures";

test.describe("Desktop 2-col, Phase-focused view & Silenced Player", () => {
  test("pins Notes and Chat on desktop and hides mobile FAB", async ({ page }, testInfo) => {
    const room = makeRoom({ status: "BRIEFING" });
    await mockRoomApis(page, room, makeMe());

    await page.goto(`/room/${room.code}`);

    if (testInfo.project.name === "desktop") {
      await expect(page.getByTestId("desktop-right-rail")).toBeVisible();
      await expect(page.getByTestId("desktop-inline-chat")).toBeVisible();
      await expect(page.getByTestId("mobile-floating-chat")).toBeHidden();
    } else {
      await expect(page.getByTestId("desktop-right-rail")).toBeHidden();
      await expect(page.getByTestId("mobile-floating-chat")).toBeVisible();
    }
  });

  test("switches primary view directly to VotingSection with clue review toggle", async ({ page }) => {
    const room = makeRoom({ status: "VOTING" });
    await mockRoomApis(page, room, makeMe());

    await page.goto(`/room/${room.code}`);

    // Voting is primary; Case Victim is hidden until user toggles clue review
    await expect(page.getByRole("heading", { name: /โหวตหาฆาตกร|Cast Your Vote|投票/ })).toBeVisible();
    await expect(page.getByText(room.victim!.name)).toBeHidden();

    await page.getByRole("button", { name: /ดูเบาะแส|Review Clues|查看线索/ }).click();
    await expect(page.getByText(room.victim!.name)).toBeVisible();
  });

  test("shows Silenced Player banner with Last Words form and Silenced badge", async ({ page }) => {
    const room = makeRoom({
      status: "INVESTIGATION_2",
      midgame_kill: {
        player_id: "p1",
        player_name: "กล้า",
        incident_text: "กล้าถูกพบหมดสติหลังร้าน",
        last_words: null,
        killed_at: new Date().toISOString(),
      },
    });
    await mockRoomApis(page, room, makeMe());

    await page.goto(`/room/${room.code}`);

    await expect(page.getByPlaceholder(/พิมพ์คำสั่งเสีย|Last words|留下遗言/i)).toBeVisible();
    await page.getByRole("tab", { name: /บทลับ|Secret|机密/ }).click();
    await expect(page.getByText("Silenced")).toBeVisible();
  });
});
