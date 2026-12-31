# Contributing to Hideout Havoc

Thank you for helping! First-time contributors are welcome, and you don't need to know Phaser for most starter tasks.

## Pick a task

1. Look for issues labelled [`good first issue`](https://github.com/naveedse/hideout-havoc/labels/good%20first%20issue).
2. Comment on the one you want, so two people don't do the same work. One task per person at a time, please.
3. Have your own idea? Open an issue first, so we can agree on it before you spend time.

Found a bug? Open an issue with what you did, what happened, what you expected, and your browser and device.

## Run the game

You need [Node.js](https://nodejs.org) 22.13 or newer.

Fork the repository on GitHub, then:

    git clone https://github.com/YOUR-NAME/hideout-havoc.git
    cd hideout-havoc/game
    npm install
    npm run dev -- --mode portal

Open the "Local" address it prints. `--mode portal` starts the edition for game sites, which skips registration and needs no server. Plain `npm run dev` asks you to register, so it also needs the small server: see "The online part" in [game/README.md](game/README.md).

### Shortcuts for testing

While `npm run dev` is running, type these in the browser console:

| Type this | What it does |
|---|---|
| `hh.actions.begin('0')` | Starts the first stage |
| `hh.profile().coins = 5000` | Gives you coins; open the shop again to see them |
| `hh.profile().stars.fill(1)` | Opens every stage; open the map again to see them |
| `hh.actions.rewards()` | Opens the Rewards screen |

## Find your way around

- `game/src/ui.ts`: menus, buttons and in-game readouts
- `game/src/style.css`: how they look
- `game/src/main.ts`: what each button does
- `game/src/rules.ts`: scoring, stars, coins and the shop, with tests in `rules.test.ts`
- `design/walkthrough/game-balance.json`: names, prices, damage and enemy numbers

[game/README.md](game/README.md) lists the rest.

## Send your change

1. Make a branch: `git checkout -b short-name-of-change`
2. Keep it to one task, and match the style of the code around it.
3. Add or update a test if you change a rule in `rules.ts`.
4. In `game/`, run both of these. They must pass:

       npm test
       npm run build

5. Try it in the browser. For screen changes, check a phone-sized window too.
6. Open a pull request. Say what changed, link the issue with `Fixes #123`, and add a before and after screenshot if it changes how something looks.

Not sure about something? Open the pull request as a draft and ask there.

## Please don't

- Add a new package without asking first.
- Send pull requests that only change spacing or formatting.
- Add art, sound or code that you don't have the right to share.
- Put passwords, keys or players' details in code, issues or screenshots.

## License

Code you contribute is shared under the project's [MIT license](LICENSE). The existing art, sound and name are not: see [ASSETS-LICENSE.md](ASSETS-LICENSE.md). If you'd like to contribute art or sound, open an issue first.

## Be kind

Be patient and respectful, and assume good intentions. Rude or hurtful comments will be removed.
