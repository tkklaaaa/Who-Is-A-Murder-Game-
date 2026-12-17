import { expect, test } from "@playwright/test";
import { makeMe, makeRoom, mockRoomApis } from "./fixtures";

test.describe("Sticky Game Bar & VoiceChannel pill", () => {
  test("renders single Sticky Game Bar and expandable voice popover", async ({ page }) => {
    const room = makeRoom({ status: "BRIEFING" });
    await mockRoomApis(page, room, makeMe());

    await page.goto(`/room/${room.code}`);

    const gameBar = page.getByTestId("sticky-game-bar");
    await expect(gameBar).toBeVisible();
    await expect(gameBar).toContainText(room.code);
    await expect(page.getByTestId("room-timer")).toHaveCount(1);

    // Voice pill expands popover with join control
    const voiceToggle = page.getByRole("button", { name: /ห้องเสียงออนไลน์|Online Voice Channel|在线语音频道/ });
    await expect(voiceToggle).toHaveAttribute("aria-expanded", "false");
    await voiceToggle.click();
    await expect(voiceToggle).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("button", { name: /เข้าร่วมห้องเสียง|Join Voice|加入语音/ })).toBeVisible();
  });

  test("does not render duplicate timer in VotingSection during tiebreaker", async ({ page }) => {
    const future = new Date(Date.now() + 90 * 1000).toISOString();
    const room = makeRoom({
      status: "VOTING",
      voting_state: {
        round: 1,
        total_rounds: 2,
        is_tiebreaker: true,
        tiebreaker_ends_at: future,
        candidates: ["p2", "p3"],
        eliminated_ids: [],
        eliminated_names: [],
        last_round_message: "Tie!",
      },
    });
    await mockRoomApis(page, room, makeMe());

    await page.goto(`/room/${room.code}`);

    await expect(page.getByTestId("room-timer")).toHaveCount(1);
  });
});
