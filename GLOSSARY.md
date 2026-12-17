# Who Is a Murder

Domain vocabulary for the multiplayer social-deduction murder mystery game.

## Language

**Room Status**:
The lifecycle state of a game room before or during case setup (`LOBBY`, `GENERATING`).
_Avoid_: Game phase

**Phase**:
An active gameplay stage after case generation completes (`BRIEFING`, `INVESTIGATION_1`, `PRIVATE_CLUES`, `INVESTIGATION_2`, `FINAL_CLUE`, `VOTING`, `REVEAL`).
_Avoid_: Status, stage

**Case Victim**:
The non-player character whose death establishes the mystery at the start of the game.
_Avoid_: Victim, midgame victim

**Silenced Player**:
A player eliminated mid-game whose voice and chat are muted, leaving only final written **Last Words**.
_Avoid_: Midgame victim, dead player
