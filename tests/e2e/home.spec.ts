import { expect, test } from "@playwright/test";

test.describe("HomePage segmented entry", () => {
  test("switches between Join Room and Create Room and collapses guide", async ({ page }) => {
    await page.goto("/");

    const joinTab = page.getByRole("tab", { name: /เข้าร่วมห้อง|Join Room|加入房间/ });
    const createTab = page.getByRole("tab", { name: /สร้างห้องใหม่|Create Room|创建新房间/ });

    await expect(joinTab).toBeVisible();
    await expect(createTab).toBeVisible();

    // Default active tab is Join Room so room code input is immediately accessible above the fold
    await expect(joinTab).toHaveAttribute("aria-selected", "true");
    await expect(page.getByPlaceholder("ABC123")).toBeVisible();
    await expect(page.getByRole("button", { name: /สร้างห้องเกม|Create Room|创建房间/ })).toBeHidden();

    // Switch to Create Room tab
    await createTab.click();
    await expect(createTab).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("button", { name: /สร้างห้องเกม|Create Room|创建房间/ })).toBeVisible();
    await expect(page.getByPlaceholder("ABC123")).toBeHidden();

    // How-to-play 3-step guide is collapsed by default and expands on click
    const guideToggle = page.getByRole("button", { name: /วิธีเล่น 3 ขั้นตอน|How to play \(3 steps\)|玩法 3 步骤/ });
    await expect(guideToggle).toHaveAttribute("aria-expanded", "false");
    await guideToggle.click();
    await expect(guideToggle).toHaveAttribute("aria-expanded", "true");
  });

  test("creates a room and navigates to /room/[code]", async ({ page }) => {
    await page.route("**/api/rooms", async (route) => {
      if (route.request().method() === "POST") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ code: "TEST99", host_token: "host-tok-1" }),
        });
        return;
      }
      await route.continue();
    });

    await page.route("**/api/rooms/TEST99", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ code: "TEST99", status: "LOBBY", players: [], location: "ผับ / บาร์ลับยามดึก", difficulty: "medium", tone: "chaotic_funny", duration_minutes: 40, global_clues: [], timeline: [], chat_messages: [], midgame_kill: null, voting_state: null, phase_started_at: null, phase_ends_at: null, game_ends_at: null, storage_mode: "memory", victim: null, location_map: null, solution: null }),
      });
    });

    await page.goto("/");
    const createTab = page.getByRole("tab", { name: /สร้างห้องใหม่|Create Room|创建新房间/ });
    await createTab.click();
    await expect(createTab).toHaveAttribute("aria-selected", "true");
    await page.getByRole("button", { name: /สร้างห้องเกม|Create Room|创建房间/ }).click();

    await expect(page).toHaveURL(/\/room\/TEST99$/, { timeout: 20000 });
  });
});
