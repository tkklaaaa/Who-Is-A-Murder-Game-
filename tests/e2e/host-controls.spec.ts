import { expect, test } from "@playwright/test";
import { makeMe, makeRoom, mockRoomApis } from "./fixtures";

test.describe("Context-aware Host controls", () => {
  test("LOBBY hides settings and QR behind modals and shows Start Game", async ({ page }) => {
    const room = makeRoom({ status: "LOBBY" });
    await mockRoomApis(page, room, makeMe(), { asHost: true });

    await page.goto(`/room/${room.code}`);

    // Settings and QR are hidden by default
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /เริ่มเกม|Start Game|开始游戏/ })).toBeVisible();

    // Open Settings modal/sheet
    const settingsBtn = page.getByRole("button", { name: /เปลี่ยนสถานที่|Change Location|更改地点/ });
    await settingsBtn.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: /^(ปิด|Close|关闭)$/ }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);

    // Open QR modal
    const qrBtn = page.getByRole("button", { name: /QR/i });
    await qrBtn.click();
    await expect(page.getByRole("dialog")).toBeVisible();
  });

  test("In-Game collapses HostPanel into 1-line bar with overflow menu", async ({ page }) => {
    const room = makeRoom({ status: "BRIEFING" });
    await mockRoomApis(page, room, makeMe(), { asHost: true });

    await page.goto(`/room/${room.code}`);

    await expect(page.getByRole("button", { name: /แจกคำใบ้ส่วนตัว|Give Private Clues|发放私密线索/ })).toBeVisible();
    const moreBtn = page.getByRole("button", { name: /เมนู Host|Host menu/i });
    await expect(moreBtn).toHaveAttribute("aria-expanded", "false");
    await moreBtn.click();
    await expect(moreBtn).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("button", { name: /ออโต้ตามเวลา|Auto-Timer|自动计时/ })).toBeVisible();
  });
});
