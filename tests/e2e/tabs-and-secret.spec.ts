import { expect, test } from "@playwright/test";
import { makeMe, makeRoom, mockRoomApis } from "./fixtures";

test.describe("4-tab navigation & Secret privacy", () => {
  test("switches between Case, Map, Secret, Notes and masks secrets by default", async ({ page }) => {
    const room = makeRoom({ status: "BRIEFING" });
    await mockRoomApis(page, room, makeMe());

    await page.goto(`/room/${room.code}`);

    // Case tab is active by default; Case Victim is visible, Map is in its own tab
    await expect(page.getByText(room.victim!.name)).toBeVisible();
    await expect(page.getByText("โถงบาร์")).toBeHidden();

    // Switch to Map tab
    await page.getByRole("tab", { name: /แผนที่|Map|地图/ }).click();
    await expect(page.getByText("โถงบาร์")).toBeVisible();

    // Switch to Secret tab: secrets are masked by default
    await page.getByRole("tab", { name: /บทลับ|Secret|机密/ }).click();
    await expect(page.getByText(/คุณคือ ผู้บริสุทธิ์|You are Innocent|你是无辜者/)).toBeHidden();

    const masterToggle = page.getByRole("button", { name: /ซ่อน\/แสดงข้อมูลลับ|Show \/ Hide Secrets|显示\/隐藏机密/ });
    await expect(masterToggle).toHaveAttribute("aria-pressed", "false");
    await masterToggle.click();
    await expect(masterToggle).toHaveAttribute("aria-pressed", "true");

    // Role stays masked even after unlocking folder until explicitly tapped
    await expect(page.getByText(/คุณคือ ผู้บริสุทธิ์|You are Innocent|你是无辜者/)).toBeHidden();
    await page.getByRole("button", { name: /แตะเพื่อเปิดดู|Tap to Reveal|点击查看/ }).click();
    await expect(page.getByText(/คุณคือ ผู้บริสุทธิ์|You are Innocent|你是无辜者/)).toBeVisible();
  });
});
