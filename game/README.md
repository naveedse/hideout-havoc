# Hideout Havoc, the game

A single-player 2D shooter that runs in a phone or desktop browser. Built with Phaser 4, TypeScript and Vite.

## Play it

    npm install
    npm run dev

Open the "Local" address on this computer, or the "Network" address on a phone on the same Wi-Fi.
On a computer: A and D run, S ducks, Space jumps, R reloads, Q changes gun, E calls the stage's helper (Zay or Ibu), B sets off a power bomb, Esc pauses, M mutes everything, a click or Space skips a speech bubble, the mouse aims and fires.
Jump under a crate, container or walkway to climb it. S then Space drops down again.

## Commands

- `npm test`: checks scoring, stars, coins, shop, enemy line-ups and saving.
- `npm run build`: makes the finished site in `dist/`, which the web server serves next to `server/`.
- `npm run portal`: makes `hideout-havoc-portal.zip`, the edition for game sites such as itch.io. It has no registration, awards list, feedback, outside links or Google Analytics, and never contacts our server. `PORTAL` in `src/online.ts` marks every difference.
- `scripts/record-demo.cjs`: records the How to play clip again, `public/how-to-play.mp4`, after the game's look changes.
- `npm run assets`: rebuilds `public/assets` and `src/art.json` from `../audio` and `../design`. Run it after changing a sound or picture. Needs a Mac with `ffmpeg` and `cwebp`.
- `scripts/playtest.js`: an automatic player for checking difficulty. The first lines say how to run it.

## Where to change things

- `../design/walkthrough/game-balance.json`: names, enemies, damage, coins, prices, who appears in each zone, guns and prices, drums, what breaks, continues, the Companion, and each stage's boss.
- `../design/walkthrough/dialogue.json`: boss names and what the hero and bosses say. `voice` names a file in `../audio/voices`, or is null for a bubble without sound.
- `src/stages.ts`: where hideouts stand, hero and bullet speeds, music per stage.
- `src/rules.ts`: scoring, stars, chests and the shop. No drawing code.
- `src/play.ts`: the shooting itself, the talking before and after a boss, and the car in the Rail Yard.
- `src/foes.ts`: enemies in hideouts, the ones that fly or vanish, bosses with their special attacks, and the parrots.
- `src/helpers.ts`: Zay and Ibu, and the six styles they help in.
- `src/bonus.ts`: the three bonus stages, after stages 4, 8 and 12.
- `src/ui.ts` and `src/style.css`: menus, readouts and touch controls.
- `src/art.ts`: which picture each character uses in each stage, and where its shoulder and gun barrel are.
- `src/save.ts`: the local database.

## The local database

IndexedDB, in the player's own browser. `profile` holds coins, stars, best scores, upgrades, guns, continues left in the run, and sound and light settings.
`runs` holds every cleared stage with a unique id, so an online leaderboard could collect them later.
Saves from the older versions with five and eight stages are moved forward when they are opened.
Progress stays on one device and is lost if the player clears the browser's data.

Scores are worked out on the player's device, so a public leaderboard will need a server that checks them.

## Visitor numbers

`src/analytics.ts` holds the Google Analytics Measurement ID and the events: `sign_up`, `level_start` and `level_end`. It runs only in the published game. Ads features are off, and no names, emails or ages are sent. Visitors from the EEA, the UK and Switzerland get no analytics cookies, so most of them won't show in reports.

## Privacy policy

`public/privacy.html`, shown at `/privacy.html` on the live site. Update it, and its date, whenever the game starts to collect something new.

## The online part

`server/` holds registration, the players' awards list and feedback: one Node program and one SQLite file. Players register before their first game. Their email and age never leave the server except in the email to the developer.

- Try it here: `cd server && npm install && npm start`, then `npm run dev` in another window. Without mail settings, emails wait in the database.
- On the server: settings and the mail password are in `/etc/hideout-havoc.env`, players in `/var/lib/hideout-havoc/players.db`, and `deploy/` holds the nginx and service files.
- To update the live game: `npm run build`, then `bash deploy/update.sh` on the Mac. It asks for the server password.
- To change the mail password: `sudo rm /etc/hideout-havoc.env`, then run `setup.sh` again.
- To remove a player: `sqlite3 /var/lib/hideout-havoc/players.db "DELETE FROM players WHERE email = '...'"`.
- The minimum age, 13, is written in both `server/server.js` and `src/online.ts`.
- `src/rules.ts` lists the awards. Scores come from the player's browser, so don't give prizes for them without checking.
