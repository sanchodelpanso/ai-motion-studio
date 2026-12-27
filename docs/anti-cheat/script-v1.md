# Kernel anti-cheat: plan and narration v1 (2026-12-07)

A new-topic video from docs/youtube-research/2026-12-06-new-topics.md (first in the revised order). "Anti cheat" is a large, steady YouTube search; this autumn's videos (2.04M, 1.09M, 556k) are commentary by gamers, and none shows how it works.

**What this video is:** the defence, explained. Why a game's guard sits at the deepest level of a PC, what it does there, and what that costs the player. Cheats are described only as far as the defence needs: what they read, and from which level. No methods, tools or names of cheats.

**Length:** 19 scenes, about 950 words: roughly 6 to 6:30 at the zip video's pace, with silent beats. A first target only.

**Titles (three for the test):**
- Why Anti-Cheat Starts Before Windows Does
- A Game's Anti-Cheat Shut Down a Company's Antivirus
- Kernel Anti-Cheat: Why a Game Gets the Deepest Level of Your PC

People search for the object ("anti cheat", "Easy Anti-Cheat", "Vanguard"), not for "how it works", so every title carries the words "anti-cheat".

**Thumbnail:** a PC cut open into four levels. A shield sits on the lowest level, far below the game window at the top. Words: "BEFORE WINDOWS". Every promise in the titles and thumbnail is seen or said by 0:30.

**Look:** not chosen. Ten directions are in renders/art-direction/anti-cheat-styles/ (prompts.md). The plan is written so any of them can stage it.

## The recurring diagram: the ladder

One picture comes back in every chapter. A new idea is never a new diagram.

- **Four levels, top to bottom:** PROGRAMS → KERNEL → START-UP → HARDWARE.
- **Two markers:** the cheat (one colour) and the guard (the accent colour). In each chapter one of them steps a level down and the other follows.
- **Muted, the viewer sees two markers leapfrogging downward.** A small copy of the ladder stays in a corner between chapters.
- **Each chapter goes ladder → one worked example → ladder.** The example is the real thing: numbers in memory, a list of running programs, a start-up timeline, a chip's record.

## Rules for staging

- No hands and no people. No player characters with faces: a player is a dot or a simple marker on a top-down map.
- No caption repeats the voice. Numbers, dates, coordinates, list rows and level names stay.
- A term is named after it has been shown (kernel, Secure Boot, TPM).
- Questions are answered in the same breath. Nothing is on screen under 3 seconds.
- Nothing on screen is a method: no cheat names, no tool names, no code that reads another program's memory.

## Hook alternatives

- **A (used below): the Genshin file.** A real event with stakes, and a mystery the last chapter pays off.
- **B: before Windows.** "For six years, one game's guard started with your computer, before you logged in, whether you played that day or not." A plain surprising fact; the 2026 change becomes the ending.
- **C: the paperweight.** "In May 2026, a game company told cheaters their six-thousand-dollar hardware was now a paperweight." Starts at the bottom of the ladder and climbs back up to explain it.

A and B can be tested as two versions of scene 1.

## The script

### Hook

**S01 · the file**
> In July twenty twenty-two, a ransomware gang switched off a company's antivirus. The tool they used was a file from a video game. And the game wasn't even installed.

- A row of antivirus process tiles, lit. A date stamp: **JUL 2022**.
- One file card arrives, with a valid signature seal and a game's logo on it. The tiles go dark one by one.
- The game's icon, in a corner, is crossed with "not installed".

**S02 · the promise**
> That file was an anti-cheat. Millions of players have one like it, running at the deepest level of their PC, and some start before Windows does. Here's why a game needs that much power, what it does with it, and what it costs you.

- The file card drops down through a PC cut open into four levels and lands on the lowest but one.
- The four levels light from the top: this is the ladder. It shrinks into the corner.

### The problem

**S03 · numbers behind a wall** (worked example)
> Start with what a cheat is. In an online shooter, your PC has to know where the enemies are, even the ones behind a wall, so it can draw them the instant they step out. Those positions sit in your computer's memory as plain numbers.

- A top-down map: your dot, a wall, an enemy dot behind it. Your view cone stops at the wall.
- Beside it, the game's memory as a table: `enemy_3   x 412   y 96`. The numbers tick as the enemy dot moves.

**S04 · the second program**
> A cheat is a second program that reads those numbers and draws them on your screen. Nothing is broken on the game's servers. It all happens on a machine the cheater owns.

- A second window opens beside the game and a line runs from it to the table.
- On the map, an outline of the enemy appears through the wall.
- The whole PC is ringed once: everything shown is inside one machine.

**S05 · the guard**
> So the game ships with a guard: an anti-cheat, a program that watches for anything reaching into the game's memory. And for years that was enough, as long as both were ordinary programs.

- The guard marker appears beside the game. The line from the second window to the table is cut.
- Ladder: both markers on the top level, PROGRAMS.

### Level 2: the kernel

**S06 · levels**
> But a PC has levels. At the top are programs: your browser, your game. Under them is the kernel, the core of Windows, and the drivers that run your mouse and your graphics card. The rule between them is simple. Programs see only what the kernel shows them. The kernel sees everything.

- Ladder, large. Top level: browser, game, chat. Second level: the kernel, with driver blocks for mouse and graphics card.
- Arrows from programs go down as requests; answers come back up. An arrow from the kernel reaches everywhere.
- The name appears after the level is drawn: **kernel**.

**S07 · the missing line** (worked example)
> Here's what that rule does. The guard asks Windows for the list of running programs. A cheat living in the kernel answers first, and hands back the list with one line missing: its own. The guard isn't beaten. It's lied to.

- A request goes down from the guard: "running programs?"
- In the kernel, a list of five rows. The cheat marker lifts out one row. Four rows travel up.
- The guard ticks all four.

**S08 · go down too**
> Whoever is lower decides what everyone above gets to see. So the guard had one move left: go down too. From there, it's told every time a driver loads, and every time anything asks to open the game's memory. And it can say no.

- The guard marker steps down to KERNEL.
- Two events pass it: "driver loading" → its seal is checked; "open game memory?" → refused.

### Level 3: start-up

**S09 · who was first**
> Now both are in the kernel, and one thing decides it: who got there first. A driver that's already running can hide from one that loads later. And a cheat can load at start-up, long before you click "play".

- A start-up timeline, left to right: power on → drivers load → desktop → game starts.
- The cheat marker sits early on the line. The guard sits at "game starts", looks back along the line and sees nothing.

**S10 · the front of the line**
> So in April twenty twenty, one game moved its guard to the front of the line. Vanguard, the anti-cheat for Valorant, loads when the computer starts, and stays there whether you play that day or not. That's the part players hated.

- Date stamp: **7 APR 2020**. The guard slides along the timeline to just after "power on".
- A week of days passes; the game icon lights on two of them, the guard on all seven.

**S11 · a clean start**
> But first isn't safe if the start-up itself was changed. So the next demands were about the machine. Secure Boot: the computer checks a signature on each piece of start-up code before running it. And a TPM: a small chip that keeps a record of what was loaded, which software can't rewrite.

- The start of the timeline opens into a chain of start-up pieces; each gets a seal checked before it lights.
- A small chip beside the chain prints a record, one line per piece. An eraser passes over the record and changes nothing.
- Names appear after each is shown: **Secure Boot**, **TPM**. Ladder: the guard on START-UP.

### Level 4: hardware

**S12 · out of the computer**
> And then the cheats left the computer. A card goes into the gaming PC, with a cable to a second computer. The card copies the game's memory straight off the hardware and sends it down the cable. On the gaming PC there is no program and no driver to find.

- Two PCs. A card in the first, a cable to the second. The table from S03 flows along the cable.
- The guard scans the first PC from top to kernel: every row clean.
- Ladder: the cheat marker on HARDWARE, alone.

**S13 · the fence**
> The answer was already in the processor: a feature that fences off which memory each device may touch. Since May twenty twenty-six, Vanguard switches it on for accounts it suspects. Riot's name for the card after that: a six-thousand-dollar paperweight.

- A fence closes around the game's block of memory. The card's copy arrives at the second PC as blanks.
- Date stamp: **19 MAY 2026**. A price tag on the card: **$6,000**.
- Ladder: the guard on HARDWARE. All four levels are now lit.

### The price

**S14 · the same file**
> Now look at where the guard sits: at the bottom of your computer, able to see and stop anything. That's the file from the start of this video. The Genshin Impact anti-cheat could shut down other programs, because that was its job. The attackers carried it to another machine and gave it a different list.

- The ladder, with the guard at the bottom and its reach drawn up through every level.
- The file card from S01 returns. Its list reads "cheats"; the list is swapped for "antivirus". The seal stays valid.

**S15 · a bug at this level**
> And down here, a bug doesn't crash the game. It crashes the computer. In July twenty twenty-four, one bad update to a kernel-level security product took down eight and a half million Windows machines in a day.

- One fault mark on the KERNEL level; the whole ladder goes dark, not just the top.
- A wall of screens turns blue. Counter: **8,500,000**. Date stamp: **19 JUL 2024**.

**S16 · Linux**
> It's also why some games won't start on Linux or a Steam Deck. There, the player can rebuild the kernel themselves, so a guard inside it proves nothing. In October twenty twenty-four, Apex Legends dropped Linux for exactly that reason.

- A handheld with a game tile that will not open.
- Its ladder: the KERNEL level is a block the owner can swap out, guard and all.
- Date stamp: **31 OCT 2024**.

### Close

**S17 · back out**
> But the same chips that locked the cheats out are starting to let the guard back out. In June twenty twenty-six, Vanguard stopped loading at start-up on PCs with Windows' full security switched on. It no longer has to be first: the chip's record shows everything that loaded before it.

- The timeline from S09. The guard slides from the front of the line back to "game starts".
- It looks back along the line, and this time the chip's record from S11 unrolls beside it: every earlier driver is listed.
- Date stamp: **24 JUN 2026**. The week from S10 returns: the guard lights only on the two game days.

**S18 · every level**
> So a fight that began with one program reading a few numbers now runs through every level of the machine: programs, kernel, start-up, hardware. Each step down made cheating harder. And each step down handed a video game more of your computer.

- The full ladder with both markers' paths drawn as two zigzag lines, top to bottom.
- The numbers table from S03 sits small at the top, where it started.

**S19 · the last step**
> The last step may be out of the machine altogether: judging how a player moves, on the server, where no cheat can reach. Until that works, the price of a fair match is a guard at the bottom of your PC.

- A line leaves the top of the ladder to a server. There, a player's aim path is drawn: one smooth and human, one that snaps.
- The ladder stays, with the guard still at the bottom.

## Facts, and how sure each is

| Claim | Source | Status |
|---|---|---|
| A ransomware actor used Genshin Impact's anti-cheat driver to stop antivirus; seen in the last week of July 2022; the game did not need to be installed; the signature was still valid | Trend Micro research, 24 Aug 2022 | Confirmed |
| Vanguard released 7 Apr 2020 with Valorant; it loads at start-up | Wikipedia (Riot Vanguard); long-standing public knowledge | Confirmed |
| Vanguard On-Demand, 24 Jun 2026: runs only while a game is open; needs Windows 11 25H2, Secure Boot, TPM 2.0, IOMMU, VBS, HVCI | Wikipedia; Tom's Hardware headline | Confirmed |
| The chip's record of drivers loaded since start-up is what lets it load late ("Runtime Driver Attestation") | One search summary only | **Check before voicing S17** |
| From 19 May 2026 Vanguard enables IOMMU for accounts flagged for hardware cheating; Riot's "$6,000 paperweight" | Wikipedia, citing IGN, 24 May 2026 | Confirmed, one source |
| 19 Jul 2024: a faulty update to CrowdStrike's kernel-level sensor crashed about 8.5 million Windows machines | Microsoft's own figure at the time | Confirmed (from memory; re-check the number) |
| Apex Legends ended Linux and Steam Deck support on 31 Oct 2024, citing cheating | Respawn's announcement | Confirmed (from memory; re-check the date) |
| The hidden-row example in S07 | A classic rootkit behaviour, used as an illustration | Illustrative, not a specific cheat |
| "Millions of players" in S02 | Valorant and League player counts | Safe; no exact figure given |

Left out on purpose: when League of Legends got Vanguard (sources disagree: April or May 2024), ban counts, and the size of the cheat market (no reliable source found).

## Open questions for the creator

- Hook A or B, or both as versions.
- Whether to name CrowdStrike in the voice in S15 or only show the date and the number.
- Whether S19 should end on the trade-off as written, or on a callback to the file from S01.
