# Hideout Havoc: characters

Transparent PNGs in the look of the approved screens, made with Nano Banana 3.

- `<character>/<pose>.png`: one pose, 1000 x 720 canvas. The ground point is always at x 500, y 690, so poses can be swapped without moving the character.
- Stage looks are in `<type>-<stage>/`, for example `scout-jungle/`. The first look of each type stays in the plain folder: scout (Back Alley), gunner (Dockyard), sniper (Jungle Camp), shield-trooper and heavy.
- The hero and companion face right, enemies face left.
- `poses.json`: files, visible bounds, animation order and suggested in-game scale (The Heavy and the bosses 1.23, parrot 0.4, others 1).

## Accurate aiming
- `body-*.png` has no arms. `arms*.png` is the arms and gun, drawn level.
- `rig.json` gives the shoulder of each body, and the pivot and muzzle of each arms picture. Put the pivot on the shoulder, rotate the arms around it, and start shots at the rotated muzzle.
- The hero has one arms picture for each gun: blaster, rapid, scatter, longshot, boomer. Shop icons are in `pieces/ui/gun-*.png`.
- Stage looks have no whole `aim` or `fire` picture. Use `body-aim` with `arms`. The Shield Trooper uses `body-aim-broken` once the shield is gone.

## Hero outfits and dance
- `hero-<suffix>/` holds the hero dressed for a stage: dockyard, jungle, desert, frozen, pirate, volcano, ship, rail, office, hotel, hq. `hero/` is the orange jacket for Back Alley. File names are the same in each, so an outfit can be swapped by folder.
- `dance-1` to `dance-6` is the victory dance. The order that loops well is 1, 2, 1, 2, 3, 6, 4, 5 at 5 frames a second.
- In the outfits, `pull-up` is the same picture as `climb-1`, `dance-6` is the same as `cheer`, and the run is 3 drawings with the far leg shaded to make 6 frames.

## Bosses and parrot
- `boss-<stage id>/` has idle, talk, special, hit, defeated, body-aim and arms. Enemy HQ uses `heavy/`, which also has talk.
- Some `special` pictures already show the thing being thrown.
- `parrot/` has fly-1, fly-2, attack and hit. It is centred on x 500, y 360, not on the ground point.

## Companion
`companion/` has run-1 to run-4, idle, command, cheer and wave. The helper drone is in `pieces/companion/`, and the power button icon is `pieces/ui/companion.png`.

## Zay's and Ibu's styles
- `zay-jetpack/`, `zay-hoverboard/`, `ibu-bubbles/`, `ibu-robot/` and `ibu-glider/` each have move-1, move-2, attack, cheer and wave, facing right. Head icons: `pieces/ui/companion.png` (Zay) and `pieces/ui/ibu.png`.
- `zay-jetpack` and `ibu-glider` fly, so their chest is always at x 500, y 340 instead of standing on the ground point.
- The dropped boom ball and water balloon are not in the attack pictures.
- Both boys are drawn from written descriptions, not from photos.

## Making more
Sheets are drawn in the Gemini chat "Hero Sprite Sheets" on flat magenta #FF00FF, then cut with the scripts in `tools/`. Ask for six cells: hide, alert, hit, defeated, standing without arms, and the arms with the gun level. For a hero outfit, ask for the same two sheets again (sheet A bodies without arms, sheet B whole body) with only the clothes changed, then add it to `tools/outfits.py`.
