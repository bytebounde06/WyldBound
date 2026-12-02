# ByteBound: Off the Web

Offline games for the phone: WyldBound, Checkers, Connect Four, Battleship, Tic-Tac-Toe, Sudoku, Solitaire, Minesweeper, Merge, Five Letters, Hangman, Word Search, Highway Dodge and Snake, plus **Retro games** (your own Game Boy / GBA / DS files) with players, saves and backup.

Open the site once with internet, then **Share → Add to Home Screen**. After that it opens and plays with no signal. Scores and games in progress are saved on the phone.

Hosted with GitHub Pages: Settings → Pages → Deploy from a branch → `main` / root.
Updating: replace the files and push; phones pick up the new version the next time they open it online.

## Players, saves and backup
- Pick a player on the main page; scores and retro saves are kept per player, inside the Home Screen app on that phone.
- **Backup** (bottom of the main page) saves every player and save to one `.json` file; **Restore** adds them on another phone.

## Retro games
- The emulator is EmulatorJS 4.2.3 (GPL-3.0), loaded from `cdn.emulatorjs.org` and kept in the offline cache. On each phone, open Retro games once with internet and tap **Save the emulator for offline**.
- Game files come from the separate **private** repository `retro-games`: Retro games → **Download my games**, with a read-only key typed once per phone. **Add games** (from the Files app) also works. No game files are in this repository.

## Music for VLC
- `music.html` downloads songs from the private `retro-games` repository (`music.json` lists the batches) with the same read-only key, then hands each batch to the share sheet: Save to Files → On My iPhone → VLC.
