# Hideout Havoc: game walkthrough

Dec 28, 2026

Latest version of this document, with comments: https://claude.ai/artifact/JDPxgnwTFfZxnngDKHwFMB

Hideout Havoc is a single-player 2D arcade shooter, live at [hideout-havoc.aivon.co](https://hideout-havoc.aivon.co) in a phone or computer browser. A small hero with a gun fights through twelve stages of enemies who hide, pop out and fire back. Enemies get stronger along the way, from a Scout that falls in one shot to a Heavy that takes eight. Each stage ends with a boss. There are also guns, drums, climbing, breakable hideouts, a power bomb, enemies who fly and vanish, three bonus stages, and two helpers, Zay and Ibu, who can be called in.

## How the game plays

The player picks a stage, clears three zones of hidden enemies, beats the boss, and collects a chest that opens the next stage.

```mermaid
flowchart LR
  title[Title screen] --> map[Stage map]
  map <--> shop[Shop]
  map --> play[Play the stage: 3 zones, then a boss]
  play -- won --> clear[Stage clear: stars, chest, unlock]
  clear -- next stage --> map
  play -- health at 0 --> down[Hero down]
  down --> retry[Retry: restart or continue]
  retry --> play
```

In each zone the screen stops scrolling and enemies pop out of their hideouts. When the last one falls, a “Go” arrow appears and the hero runs to the next zone. After zone 3 the stage’s boss walks in. The game is landscape, side view, cartoon style and free of gore.

### Before the first game

1. **Register:** the first tap on Play, Stages or Feedback asks for a player name, an email address and an age. Players must be 13 or older; a younger age is turned away before anything is sent or saved.
2. **See how to play:** before the first stage, an 18-second clip shows the game, with the controls listed beside it. It opens again from How to play on the title screen and Controls on the pause screen.

Name, email and age are saved on the game’s server and emailed to the developer. Other players never see the email or age. Each browser registers once, and has to register again if its data is cleared.

## Hero and controls

The hero is you, drawn small, one sixth to one fifth of the screen height. Two thumbs run everything.

| Control | Where | What it does |
| --- | --- | --- |
| Move stick | Bottom left | Left and right to run, down to duck |
| Aim stick | Bottom right | Drag to aim, fires while held |
| Jump | Right of the aim stick | One jump, no double jump |
| Reload | Tap the magazine counter | Reloads early; an empty gun reloads by itself |
| Pause | Top right | Resume, see the controls, restart, sound settings, quit to map |
| Switch gun | Tap the gun picture, top right | Takes the next gun; shown when the hero carries more than one |
| Power bomb | Right edge, above the helper’s button | Clears every enemy shot; shows how many are left |
| Call a helper | Right edge, a button with the helper’s face | Brings Zay or Ibu once the button is full |

On a computer, A and D run, S ducks, Space jumps, R reloads, Q switches gun, E calls the stage’s helper, B sets off a power bomb, M mutes all sound, Esc pauses, and the mouse aims and fires. A click or Space skips a speech bubble.

- **Health:** 100, and back to full at the start of every zone. It doesn’t refill before the boss, who arrives with a health pack instead. At 0 the hero goes down.
- **After a hit:** 0.3 seconds during which nothing else hurts.
- **Gun:** the hero starts with the Blaster: 12 rounds, 4 shots a second, 1.2 seconds to reload, unlimited reloads. Four more guns are in the shop.
- **Gun angle:** the gun points exactly where the shot goes, for the hero and for every enemy. Shots leave from the tip of the barrel.
- **Dodging:** every enemy shot is a visible bullet that can be ducked, jumped or outrun. Ducking behind low cover blocks all of them, but the hero can’t fire from there. Ducking in the open still allows firing.
- **Aim help:** a shot within 8 degrees of an exposed enemy bends toward it, or toward a drum if no enemy is that close to the line. It never targets hidden enemies. A shot bent toward an enemy passes over hideouts; an unbent shot stops at the first thing it meets.

### Climbing

The hero can stand on walkways and on solid objects such as crates, containers, sandbags and hut roofs. At the top of a jump, the hero grabs a ledge within reach and pulls up onto it. Holding duck and pressing jump drops back down. Soft, tall or wobbly things such as bushes, trenches, cranes, watchtowers, cubicles and luggage trolleys can’t be climbed.

### Breaking things

- **Breakable hideouts** are crates, barrels, sandbags, desks, ruins, bushes, snow walls, supply sleds, rowboats, lava rocks, cargo nets, coal carts, cubicles, photocopiers, luggage trolleys and dinner tables. Each breaks after 5 damage and pays 50 points.
- **An enemy inside** takes 1 damage and moves to another hideout.
- **Barrels explode,** doing 2 damage to exposed enemies and breakable things nearby.
- **The hero’s low cover** breaks after 10 enemy bullets, and pays nothing.
- **At least two hideouts always stay standing** in a zone, including one high one where the zone has any, so enemies always have somewhere to hide.

### The power bomb

A power bomb clears the screen of everything thrown or fired at the hero: bullets, knives, feathers, rolling and lobbed objects, and falling rocks. It doesn’t hurt enemies, and it can’t stop a charging boss.

- **Supply:** the hero starts each stage attempt with 1 and can hold 3. More come out of drums.
- **Using it:** tap the bomb button, or press B on a computer. It works only during a fight.

### Zay and Ibu, the helpers

Zay and Ibu are cartoon helpers the player can call in for a short time. Each stage sends one of them, in one of six styles, and Enemy HQ sends both. Clearing stage 2 unlocks the power for good.

- **Charging:** defeating 6 enemies fills the helper’s button. The charge starts empty in each stage attempt, and doesn’t fill while a helper is out.
- **Calling:** tapping the full button, or pressing E on a computer, brings the helper in. It works only during a fight.
- **Helping:** a helper stays for 10 seconds and attacks only enemies who are out of hiding. Defeats count for the player’s points, coins and combo.
- **Holding enemies:** Ibu’s attacks also stop an enemy moving or firing for a moment. Bosses and parrots are too strong to hold.
- **Shouting:** when an attack hits, the helper shouts a line such as “Bullseye!” or “Gotcha!”, with a speech bubble. Shouts come at most once every 2.5 seconds, and never while the hero and a boss talk. Helpers also call out as they arrive and leave.
- **Leaving:** the helper waves and goes. The button can then charge again.

Neither helper carries a gun, and enemies can’t hurt or target them. Every attack does 1 damage.

| Style | Stages | What it does | Every |
| --- | --- | --- | --- |
| Zay with a drone | 1, 11 | Stays near the hero while the drone zaps one enemy | 1.3 s |
| Zay with a jetpack | 3, 7, 12 | Flies overhead and drops bombs that hurt every enemy in the blast | 2.0 s |
| Zay on a hoverboard | 5, 9 | Races across the screen and sends lightning through up to 2 enemies | 2.0 s |
| Ibu with bubbles | 2, 8 | Traps one enemy in a bubble for 1.6 seconds; bubbles also pop enemy shots they touch | 1.9 s |
| Ibu in a robot | 4, 10, 12 | Stomps: hurts one enemy and holds every exposed enemy for 1.3 seconds | 2.4 s |
| Ibu on a glider | 6 | Throws water balloons that splash nearby enemies and hold them for 0.8 seconds | 1.8 s |

Stage 1’s helper appears only when the stage is replayed, because the power unlocks after stage 2.

## Enemies

Five types share one behaviour and differ in toughness, timing and attack. Each type first appears in the stage it unlocks and stays for the rest of the game, apart from zones that leave it out. Their looks change to suit the stage, such as jungle fighters in Jungle Camp and pirates in Pirate Cove, but their health and damage don’t. From stage 2 some fire special shots, and from stage 3 some fly or vanish.

```mermaid
flowchart LR
  hidden[Hidden: shots hit the hideout] --> warning[Warning: hideout shakes]
  warning --> exposed[Exposed: fires, can be shot]
  exposed -- time runs out, keeps its damage --> hidden
  exposed -- last shot --> defeated[Defeated: points and coins]
```

Hidden · shots hit the hideout\
Warning · hideout shakes, eyes show\
Exposed · fires, and can be shot\
Defeated · points, coins, puff of smoke\
time runs out: ducks back, keeps its damage\
last shot

| Enemy | From stage | Shots to defeat | Points | Coins | Attack | Damage |
| --- | --- | --- | --- | --- | --- | --- |
| Scout | 1 | 1 | 100 | 5 | One slow pistol shot | 10 |
| Gunner | 2 | 2 | 250 | 10 | Burst of 3 | 8 a bullet |
| Sniper | 3 | 3 | 500 | 20 | Laser line, then one fast shot | 30 |
| Shield Trooper | 4 | 5 | 800 | 30 | 2 heavy shots over the shield | 15 a bullet |
| Heavy | 12 | 8 | 1,500 | 60 | Spray of 6 | 10 a bullet |

| Enemy | Hidden (s) | Warning (s) | Exposed (s) | How to beat it |
| --- | --- | --- | --- | --- |
| Scout | 1.5 to 2.5 | 0.8 | 2.0 | Shoot on sight |
| Gunner | 1.5 to 2.5 | 0.7 | 2.4 | Hit it during the warning-to-fire gap, or duck the burst |
| Sniper | 2.0 to 3.0 | 1.2 | 2.2 | Leave the laser line, then fire back |
| Shield Trooper | 1.5 to 2.5 | 0.8 | 3.0 | 2 shots break the shield, 3 finish it |
| Heavy | 2.0 to 3.0 | 1.0 | 3.6 | Reload first, then use the whole window |

A yellow exclamation mark shows during the warning. Every enemy waits 0.5 seconds after popping out before it fires. The Sniper’s laser follows the hero during the warning, then locks for that half second. An enemy that needs more than one shot shows a small health bar once hit, and a broken shield never grows back.

“Shots to defeat” counts normal shots from the Blaster. Stronger guns and power rounds need fewer.

### Flying and vanishing enemies

- **Flying:** a Gunner or Scout with a jetpack stays in the air and never hides, so it can be shot the whole time. It fires every 2.2 seconds and shows a yellow exclamation mark first. Only one is in the air at a time, and it doesn’t count toward the number exposed at once.
- **Vanishing:** a Scout, Shield Trooper or Gunner fires, disappears in a puff of smoke and comes out of another hideout 1.5 seconds later. Smoke and a purple exclamation mark show where, 0.7 seconds ahead. It can’t be hurt while it is gone, and it keeps its damage.

Snipers, Heavies and any enemy making its first appearance never fly or vanish.

### Special shots

- **Ice:** slows the hero’s running to 65% for 1.5 seconds and turns the hero blue.
- **Ink:** splashes a blot over part of the view for about 1.4 seconds.
- **Fire and electric:** look different but hurt the same as plain bullets.

A special shot does the same damage as that enemy’s normal bullet. Snipers and Heavies always fire plain ones.

| Stage | Flying | Vanishing | Special shots |
| --- | --- | --- | --- |
| 1. Back Alley | 0 | 0 | None |
| 2. Dockyard | 0 | 0 | Gunners electric |
| 3. Jungle Camp | 1 | 1 | Gunners ink |
| 4. Desert Fort | 2 | 2 | Gunners fire |
| 5. Frozen Outpost | 3 | 3 | Scouts, Gunners and boss ice; Shield Troopers electric |
| 6. Pirate Cove | 3 | 4 | Gunners ink; Shield Troopers and boss fire |
| 7. Volcano Base | 5 | 4 | Scouts, Gunners and boss fire; Shield Troopers electric |
| 8. Cargo Ship | 4 | 5 | Scouts ice; Gunners ink; Shield Troopers electric |
| 9. Rail Yard | 5 | 4 | Gunners and boss fire; Shield Troopers electric |
| 10. Office Tower | 6 | 5 | Scouts, Shield Troopers and boss ink; Gunners electric |
| 11. Grand Hotel | 4 | 6 | Gunners fire; Shield Troopers electric |
| 12. Enemy HQ | 5 | 5 | Scouts and boss electric; Gunners fire; Shield Troopers ice |

These enemies are part of the numbers in the stage table below, not extra ones.

## Stage walkthrough

Each stage has three zones and then a boss. Stages 1 to 4 and stage 12 each introduce one enemy; stages 5 to 11 mix the first four in new places. Enemies pick a free hideout at random, so no two attempts are the same. Snipers use only high hideouts, and Heavies only blast doors.

| Stage | New enemy | Enemies | Exposed at once, at most | Blaster shots needed, before the boss |
| --- | --- | --- | --- | --- |
| 1. Back Alley | Scout | 12 | 1 | 12 |
| 2. Dockyard | Gunner | 14 | 2 | 20 |
| 3. Jungle Camp | Sniper | 16 | 2 | 30 |
| 4. Desert Fort | Shield Trooper | 18 | 3 | 48 |
| 5. Frozen Outpost | None | 19 | 3 | 51 |
| 6. Pirate Cove | None | 19 | 3 | 54 |
| 7. Volcano Base | None | 19 | 3 | 60 |
| 8. Cargo Ship | None | 19 | 3 | 57 |
| 9. Rail Yard | None | 22 | 3 | 56 |
| 10. Office Tower | None | 21 | 3 | 61 |
| 11. Grand Hotel | None | 24 | 3 | 60 |
| 12. Enemy HQ | Heavy | 20 | 3 | 58 |

Back Alley is open from the start. Clearing a stage opens the next one.

### 1. Back Alley

A night street that teaches the game. Hideouts are crates, dumpsters and windows.

1. **Zone 1:** 3 Scouts, all behind crates at hero height. On-screen hints show move, aim and duck.
2. **Zone 2:** 4 Scouts. Dumpsters open from the top, so the player learns to aim up.
3. **Zone 3:** 5 Scouts across crates, dumpsters and first-floor windows.

### 2. Dockyard

Stacked containers at dusk. Hideouts are containers, barrels and cranes.

1. **Zone 1:** 4 Scouts behind barrels.
2. **Zone 2:** 2 Scouts and 2 Gunners. The first Gunner appears alone, so its burst can be learned.
3. **Zone 3:** 2 Scouts and 4 Gunners, with a crane cab as one of the hideouts.

### 3. Jungle Camp

A misty enemy camp. Hideouts are bushes, huts and watchtowers.

1. **Zone 1:** 3 Scouts and 2 Gunners. Most of the hideouts are bushes, which shake before an enemy pops out.
2. **Zone 2:** 2 Scouts, 2 Gunners and the first Sniper, who appears alone in a high hideout.
3. **Zone 3:** 1 Scout, 2 Gunners and 3 Snipers. Two towers cover the ground, so standing still is punished.

### 4. Desert Fort

A sun-baked ruin. Hideouts are sandbags, trenches and ruins.

1. **Zone 1:** 2 Scouts, 3 Gunners and 1 Sniper.
2. **Zone 2:** 2 Scouts, 1 Gunner, 1 Sniper and 2 Shield Troopers. The first Shield Trooper appears alone.
3. **Zone 3:** 2 Gunners, 2 Snipers and 2 Shield Troopers, with two trenches among the hideouts.

### 5. Frozen Outpost

A snowbound base held by snow troopers. Hideouts are snow walls, igloos and supply sleds.

1. **Zone 1:** 2 Scouts, 2 Gunners and 2 Snipers.
2. **Zone 2:** 2 Scouts, 2 Gunners, 1 Sniper and 1 Shield Trooper.
3. **Zone 3:** 2 Gunners, 2 Snipers and 3 Shield Troopers.

### 6. Pirate Cove

A hidden harbour held by pirates. Hideouts are rum barrels, rowboats and cannon walls. The rum barrels explode.

1. **Zone 1:** 2 Scouts, 3 Gunners, 1 Sniper and 1 Shield Trooper.
2. **Zone 2:** 2 Gunners, 2 Snipers and 1 Shield Trooper.
3. **Zone 3:** 1 Scout, 2 Gunners, 1 Sniper and 3 Shield Troopers.

### 7. Volcano Base

A base on a volcano, held by guards in heat suits. Hideouts are lava rocks, steel bunkers and pipes. Only the lava rocks break.

1. **Zone 1:** 1 Scout, 2 Gunners, 2 Snipers and 1 Shield Trooper.
2. **Zone 2:** 2 Gunners, 2 Snipers and 2 Shield Troopers.
3. **Zone 3:** 3 Gunners, 1 Sniper and 3 Shield Troopers.

### 8. Cargo Ship

The deck of a ship at sea, held by its crew. Hideouts are cargo nets, lifeboats and ship funnels. Only the cargo nets break.

1. **Zone 1:** 2 Scouts, 2 Gunners, 1 Sniper and 1 Shield Trooper.
2. **Zone 2:** 2 Gunners, 2 Snipers and 2 Shield Troopers.
3. **Zone 3:** 1 Scout, 2 Gunners, 1 Sniper and 3 Shield Troopers.

### 9. Rail Yard

The hero drives a vintage car beside a moving goods train, and railway workers fire from its wagons. Hideouts are coal carts, freight cars and signal boxes. Only the coal carts break.

1. **Zone 1:** 3 Scouts, 3 Gunners and 1 Shield Trooper.
2. **Zone 2:** 2 Scouts, 2 Gunners, 1 Sniper and 2 Shield Troopers.
3. **Zone 3:** 1 Scout, 3 Gunners, 2 Snipers and 2 Shield Troopers.

The move stick drives the car, and Jump makes it hop, lower than the hero can jump on foot. Ducking behind the car’s side stops bullets, and the car never breaks. There is no climbing here. Drops fall from the train to the road, and Zay races alongside on a hoverboard.

### 10. Office Tower

An office floor held by office workers. Hideouts are cubicles, photocopiers and filing cabinets. The cabinets don’t break.

1. **Zone 1:** 2 Scouts, 3 Gunners, 1 Sniper and 1 Shield Trooper.
2. **Zone 2:** 1 Scout, 2 Gunners, 2 Snipers and 2 Shield Troopers.
3. **Zone 3:** 3 Gunners, 1 Sniper and 3 Shield Troopers.

### 11. Grand Hotel

A grand hotel run by its staff. The Scouts here are waiters, who throw table knives instead of firing. A knife flies and hurts just as a Scout’s bullet does. The other enemies fire guns as usual, and the boss throws knives too. Hideouts are luggage trolleys, reception desks and dinner tables. The reception desks don’t break.

1. **Zone 1:** 4 Scouts, 1 Gunner, 1 Sniper and 1 Shield Trooper.
2. **Zone 2:** 3 Scouts, 2 Gunners, 1 Sniper and 2 Shield Troopers.
3. **Zone 3:** 3 Scouts, 1 Gunner, 2 Snipers and 3 Shield Troopers.

### 12. Enemy HQ

The final base, lit by alarm lights. Hideouts are desks, vents and blast doors.

1. **Zone 1:** 3 Scouts, 3 Gunners and 1 Sniper in an office.
2. **Zone 2:** 1 Scout, 1 Gunner, 2 Snipers, 2 Shield Troopers and the first Heavy, who steps out of a blast door alone.
3. **Zone 3:** 3 Gunners, 1 Sniper and 2 Shield Troopers. The Heavy then returns as the boss, and defeating him ends the game with a victory screen.

### Bonus stages

A bonus stage opens after stages 4, 8 and 12. Each lasts 40 seconds, nothing can hurt the hero, and everything in it pays coins. The stage-clear screen offers it, and a star on the map opens it again later.

| Bonus stage | Opens after | What happens | What it pays |
| --- | --- | --- | --- |
| Funfair | 4. Desert Fort | A shooting gallery of sliding and pop-up targets, balloons and two golden ducks. Hitting a clown pays nothing and breaks the streak. | Target 3, balloon 4, golden duck 25; doubled from the 5th hit in a row and tripled from the 10th |
| Cloud rush | 8. Cargo Ship | The hero jumps between clouds to catch falling treasure, without a gun. Zay and Ibu fly over twice and drop more. | Coin 4, gem 10, parachute chest 30 |
| Treasure vault | 12. Enemy HQ | Piñatas, drums and safes to smash. A giant piggy bank drops in for the last 15 seconds. | Drum 8, piñata 15, safe 30; piggy bank 2 a hit and 120 when it breaks after 30 damage |

The first finish pays everything won, and a replay pays a fifth. A bonus stage gives no points or stars, uses no chances, and has no power bombs or helper button. The hero wears the clothes of the stage before it.

## Bosses

Every stage ends with a boss, who walks in when zone 3 is clear. A health pack drops first, the view pulses red, and the hero and the boss trade a few spoken lines in speech bubbles. A tap skips a line.

- **In the open:** a boss never hides, so it can be hit for the whole fight.
- **Turns:** the boss takes turns between its special attack and a burst from its gun. It walks about for 0.9 to 1.6 seconds in between.
- **Special attack:** the boss shakes, glows red and shows a yellow exclamation mark for 0.9 seconds first.
- **Burst:** 3 bullets, 0.35 seconds apart. The Heavy fires 5.
- **Cover:** ducking behind it stops bullets, feathers, folders and knives. It doesn’t stop anything that rolls, falls or is lobbed, or a charging boss.
- **Continuing:** the boss keeps the damage it has taken.
- **Winning:** the boss falls, both say a last line, and the hero dances on the stage-clear screen.

### The twelve bosses

| Stage | Boss | Special attack | Special damage | Bullet damage | Blaster shots to defeat | Points | Coins |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1. Back Alley | Lidlock | Rolls a dustbin | 15 | 8 | 14 | 1,000 | 40 |
| 2. Dockyard | Foreman Clank | Lobs 2 explosive barrels | 18 | 8 | 18 | 1,200 | 50 |
| 3. Jungle Camp | General Coconut | Shakes down 4 coconuts | 15 | 8 | 22 | 1,400 | 60 |
| 4. Desert Fort | Baron Dune | Charges across the screen and back | 20 | 8 | 26 | 1,600 | 70 |
| 5. Frozen Outpost | Commander Brrr | Rolls a giant snowball | 16 | 8 | 28 | 1,800 | 80 |
| 6. Pirate Cove | Captain Squawkbeard | Sends Biscuit the parrot | See below | 10 | 30 | 2,000 | 90 |
| 7. Volcano Base | Professor Magma | Calls down 4 lava rocks | 15 | 8 | 32 | 2,200 | 100 |
| 8. Cargo Ship | Bosun Barnacle | Slides an anchor along the deck | 16 | 10 | 34 | 2,400 | 110 |
| 9. Rail Yard | Stationmaster Steam | Lobs 2 lumps of burning coal | 16 | 10 | 36 | 2,600 | 120 |
| 10. Office Tower | Director Deadline | Throws a fan of 5 folders | 12 | 10 | 38 | 2,800 | 130 |
| 11. Grand Hotel | Sir Silverspoon | Throws a fan of 5 knives | 12 | 10 | 40 | 3,000 | 140 |
| 12. Enemy HQ | The Heavy | Calls down 4 rockets | 15 | 8 | 43 | 4,000 | 200 |

- **Rolling, sliding or charging:** jump over it. Baron Dune comes back, so jump twice.
- **Lobbed or falling:** a mark on the ground shows where each one lands. Step away from it.
- **A fan of folders or knives:** duck behind cover.

### The parrots

Biscuit flies overhead and fires a feather every 1.6 seconds, for 6 damage each. Biscuit takes 3 shots and pays 300 points. If the captain calls again while Biscuit is flying, two smaller parrots come instead. They swoop at the hero for 10 damage, take 1 shot each and pay 100 points. Ducking lets them pass overhead. When the captain falls, every parrot leaves.

### The hero’s outfits

| Stage | What the hero wears |
| --- | --- |
| 1. Back Alley | The usual orange jacket and dark trousers |
| 2. Dockyard | Orange safety vest over a navy jumper, rubber boots |
| 3. Jungle Camp | Explorer hat, orange shirt, shorts and boots |
| 4. Desert Fort | Orange scarf, goggles pushed up on the head, sand-coloured clothes |
| 5. Frozen Outpost | Orange coat, blue woolly hat with a bobble, snow boots |
| 6. Pirate Cove | Orange sash and bandana, white loose shirt, boots |
| 7. Volcano Base | Silver heat suit with orange stripes, orange hard hat, heavy boots |
| 8. Cargo Ship | Orange life jacket over a navy jumper, sailor cap |
| 9. Rail Yard | Orange driving jacket, flat cap, driving goggles and scarf |
| 10. Office Tower | White shirt, orange tie and dark trousers |
| 11. Grand Hotel | Orange waistcoat, white shirt and black bow tie |
| 12. Enemy HQ | The orange jacket again, now with badges pinned on it |

### What they say

Open a stage to read its lines. The last two are said after the fight.

- 1\. Back Alley: Lidlock
  - **Lidlock:** Halt! This alley belongs to Lidlock!
  - **Hero:** Are you wearing a saucepan?
  - **Lidlock:** It’s a helmet! Mostly.
  - **Hero:** Time to take out the trash.
  - **Lidlock:** My lids! My beautiful lids!
  - **Hero:** Bin there, done that.
- 2\. Dockyard: Foreman Clank
  - **Foreman Clank:** You’re not on the delivery list.
  - **Hero:** I’m a surprise package.
  - **Foreman Clank:** Then I’m sending you back!
  - **Hero:** Sorry, no returns.
  - **Foreman Clank:** I should have read the label...
  - **Hero:** Signed, sealed, defeated.
- 3\. Jungle Camp: General Coconut
  - **General Coconut:** Who dares enter my jungle?
  - **Hero:** Someone with bug spray.
  - **General Coconut:** Attack! Release the coconuts!
  - **Hero:** Great, I forgot my lunch.
  - **General Coconut:** Who put a tree there?
  - **Hero:** That was a tough nut to crack.
- 4\. Desert Fort: Baron Dune
  - **Baron Dune:** I guard every bit of this sand!
  - **Hero:** All of it?
  - **Baron Dune:** Every grain! I named them all!
  - **Hero:** Then say hi to Sandy for me.
  - **Baron Dune:** I’ve got sand in everything...
  - **Hero:** And that’s how you win by a grain.
- 5\. Frozen Outpost: Commander Brrr
  - **Commander Brrr:** F-f-freeze!
  - **Hero:** Is that an order or a shiver?
  - **Commander Brrr:** B-b-both!
  - **Hero:** Somebody get this boss some soup.
  - **Commander Brrr:** At least I’m w-w-warm now.
  - **Hero:** Ice work, if I say so myself.
- 6\. Pirate Cove: Captain Squawkbeard
  - **Captain Squawkbeard:** Arr! Hand over your treasure!
  - **Hero:** I have two coins and a sandwich.
  - **Captain Squawkbeard:** Biscuit, get that sandwich!
  - **Hero:** Your parrot is called Biscuit?
  - **Captain Squawkbeard:** Biscuit, tell nobody about this.
  - **Hero:** Polly wants a rematch? No thanks.
- 7\. Volcano Base: Professor Magma
  - **Professor Magma:** Welcome to my hot new laboratory!
  - **Hero:** Your hair is on fire.
  - **Professor Magma:** It’s called style!
  - **Hero:** It’s called an emergency.
  - **Professor Magma:** My calculations were... toast.
  - **Hero:** Now that was a heated argument.
- 8\. Cargo Ship: Bosun Barnacle
  - **Bosun Barnacle:** All visitors must scrub the deck!
  - **Hero:** I only came for the sea view.
  - **Bosun Barnacle:** Then take my anchor!
  - **Hero:** No thanks, I travel light.
  - **Bosun Barnacle:** Abandon ship! Oh wait, it’s mine.
  - **Hero:** Smooth sailing from here.
- 9\. Rail Yard: Stationmaster Steam
  - **Stationmaster Steam:** You are four minutes late!
  - **Hero:** Traffic. I had to stop for a cow.
  - **Stationmaster Steam:** No ticket? Then have some coal!
  - **Hero:** That’s fine. I brought my own car.
  - **Stationmaster Steam:** This boss has been cancelled...
  - **Hero:** Right on time, for once.
- 10\. Office Tower: Director Deadline
  - **Director Deadline:** Do you have an appointment?
  - **Hero:** No, just a complaint.
  - **Director Deadline:** Then file it! File all of these!
  - **Hero:** I’ll skip to the last page.
  - **Director Deadline:** I’ll need that defeat in writing.
  - **Hero:** Meeting over. Any questions?
- 11\. Grand Hotel: Sir Silverspoon
  - **Sir Silverspoon:** Do you have a reservation?
  - **Hero:** Yes, table for one hero.
  - **Sir Silverspoon:** Tonight’s special is trouble!
  - **Hero:** I’ll take mine to go.
  - **Sir Silverspoon:** The service... was... terrible...
  - **Hero:** One star. The boss was rude.
- 12\. Enemy HQ: The Heavy
  - **The Heavy:** So. You beat all my bosses.
  - **Hero:** Yes. The parrot was the hardest.
  - **The Heavy:** Nobody gets past the Heavy!
  - **Hero:** I’ll go around you. It may take a while.
  - **The Heavy:** Even my armour... needs a nap.
  - **Hero:** Havoc over. Who wants to dance?

## Points and rewards

Points measure skill and never get spent. Coins buy guns and upgrades.

### Points

- **Defeating an enemy** gives its points times the combo multiplier.
- **Combo** counts defeats in a row: ×1 for the first 4, ×2 from the 5th, ×3 from the 10th. It resets when the hero is hit or 4 seconds pass without hitting an enemy. The timer pauses between zones.
- **Breaking a hideout** gives 50 points, with no multiplier.
- **Stage-clear bonus** is 10 points per health point left, plus 10 per percent of accuracy, so 2,000 at most with the starting 100 health. Shots that hit a drum or a breakable hideout don’t count as misses, and neither does a shot already in the air when its target falls.

### Stars

| Stars | What it takes |
| --- | --- |
| 1 | Clear the stage |
| 2 | Clear it with 50 or more health |
| 3 | Clear it with 50 or more health and 70% accuracy, without a continue in that stage |

Twelve stages make 36 stars in all.

Stars and the stage-clear bonus use the health left after the boss. Health refills at the start of zone 3, so damage taken in zones 1 and 2 doesn’t cost stars.

### Player awards

The Player awards tab on the Rewards screen ranks the top 100 players by score, which is the total of a player’s best score in each stage. It shows each player’s name, stars, score and awards, and marks your own row. A player joins the list after clearing a stage.

| Award | How to earn it |
| --- | --- |
| First Raid | Clear stage 1 |
| Hideout Hunter | Clear 6 stages |
| Coin Catcher | Finish every bonus stage |
| HQ Captured | Clear Enemy HQ |
| Master of Havoc | Earn all 36 stars |

### Coins

| Stage | Coins from enemies | Boss | Chest, first clear | Running total |
| --- | --- | --- | --- | --- |
| 1. Back Alley | 60 | 40 | 100 | 200 |
| 2. Dockyard | 100 | 50 | 150 | 500 |
| 3. Jungle Camp | 170 | 60 | 200 | 930 |
| 4. Desert Fort | 280 | 70 | 300 | 1,580 |
| 5. Frozen Outpost | 300 | 80 | 350 | 2,310 |
| 6. Pirate Cove | 315 | 90 | 400 | 3,115 |
| 7. Volcano Base | 355 | 100 | 450 | 4,020 |
| 8. Cargo Ship | 335 | 110 | 500 | 4,965 |
| 9. Rail Yard | 320 | 120 | 550 | 5,955 |
| 10. Office Tower | 355 | 130 | 600 | 7,040 |
| 11. Grand Hotel | 350 | 140 | 650 | 8,180 |
| 12. Enemy HQ | 350 | 200 | 700 | 9,430 |

Pirate Cove also pays 10 coins for each parrot, which the table leaves out. The bonus stages add about 300 coins at the Funfair, 280 in Cloud rush and 440 in the Treasure vault, so one full run earns about 10,450.

Replaying a cleared stage pays its enemy coins in full and a quarter of its chest. Coins are earned only by playing; nothing is sold for real money.

### Drums

Guns, power bombs, power rounds and health come out of drums. Each zone has two glowing drums, and each opens after 2 damage. The hero walks over what drops to pick it up.

- **First drum:** power rounds in zone 1, a health pack in zones 2 and 3.
- **Second drum:** a gun a third of the time, a power bomb a third of the time, otherwise power rounds or a health pack.
- **Health pack:** restores 40.
- **Power rounds:** the next 12 shots do 1 extra damage.
- **Gun:** one the hero isn’t carrying, kept until the end of that stage attempt. If the hero already has all five, the drum gives power rounds.

### Shop

The shop has a Guns tab and an Upgrades tab. A gun is bought once and kept.

| Gun | Price | Damage | Shots a second | Rounds | Reload (s) | Best for |
| --- | --- | --- | --- | --- | --- | --- |
| Blaster | Free | 1 | 4 | 12 | 1.2 | Steady all-round use |
| Scatter | 300 | 3 pellets of 1 | 1.8 | 6 | 1.4 | Close range |
| Rapid | 600 | 1 | 7 | 20 | 1.7 | Holding fire on one target |
| Longshot | 1,350 | 3 | 1.5 | 5 | 1.6 | Tough enemies |
| Boomer | 2,500 | 3, with a blast | 1 | 3 | 2.0 | Groups and breakable hideouts |

The hero starts a stage holding the gun marked “In use” and can switch to any other owned gun while playing.

| Upgrade | Each level gives | Prices for levels 1, 2, 3 |
| --- | --- | --- |
| Tougher vest | +10 maximum health | 150, 450, 1,200 |
| Quick hands | 0.2 seconds off every gun’s reload | 150, 450, 1,050 |
| Bigger magazine | One sixth more rounds in every gun: 2 on the Blaster | 200, 500, 1,300 |

The four guns cost 4,750 coins and all nine upgrade levels cost 5,450, so 10,200 in total. One run through the game, with the bonus stages, earns about 10,450, just enough for everything.

### Losing and continuing

The player has three chances to continue in each run, and they carry over from stage to stage. A continue is free. It restarts from the zone where the hero went down, with full health, full magazines and at least one power bomb. Defeated enemies stay down and the others keep their damage.

When the hero goes down with no chances left, it is game over. Giving up a stage (Restart, Quit, New run, or Map after going down) or finishing Enemy HQ also ends the run. The next run starts with three chances again. Leaving for the map after clearing a stage keeps the run going, with the chances that are left. Cleared stages, stars, coins and bought guns are always kept.

## Screens and sounds

The game has these sixteen screens, plus a Settings panel that opens from the title screen, and most of them reuse the same buttons and panels.

| Screen | What is on it | Music |
| --- | --- | --- |
| Title | Logo, hero, coin total, settings, and buttons for Play, How to play, Stages, Shop, Rewards, Author and Feedback | Menu theme |
| Join the game | Player name, email and age, with a note on who sees them; shown once, before the first game | Menu theme |
| How to play | An 18-second silent clip of the game that repeats, beside the list of controls for a phone or a computer | Menu theme, or the stage loop from Pause |
| Rewards | My rewards tab with stars, best scores and top five runs; Player awards tab with the ranking and the five awards | Menu theme |
| Feedback | One message box; the message is emailed to the developer with the player’s name and email address, so they can reply | Menu theme |
| Author | Portrait of Naveed Ahmed in the game’s cartoon style, named as the developer of Hideout Havoc; the line “IT Project Manager \| PMP® \| ITIL® \| CSM® \| AI Game Development Expert”; and a dedication to the national heroes of Pakistan | Menu theme |
| Stage map | 12 stages with stars earned, locks, a star for each open bonus stage, and a coin total that opens the shop when tapped | Menu theme |
| Shop | Guns tab with 5 guns, Upgrades tab with 3 upgrades, prices, coin total | Menu theme |
| New enemy card | Picture, name and one tip; shown before stages 1 to 4 and 12 until they are cleared | Menu theme |
| Gameplay | Health bar, chances left, score, combo, coins, magazine, current gun, power bombs left, the helper’s button once unlocked, the boss’s name and health bar, speech bubbles, controls | The stage’s own loop |
| Pause | Resume, Controls (opens How to play), Restart, sound, music and flashing-light switches, quit to map | Stage loop, quieter |
| Stage clear | The hero dancing, stars one by one, chest, score count-up, health left, accuracy, best combo, Replay, Map, Next stage | Victory tune |
| Hero down | Score, best score, chances left, Continue, New run, Map; with no chances left it says Game over and offers Try again and Map | Game-over tune |
| Final victory | Hero at the captured base, total score, stars out of 36, credits, Home | Victory tune |
| Bonus stage | Coins won, the seconds left, streak, current gun, controls | Bonus loop |
| Bonus done | The hero dancing, coins paid, Replay, Map, Next stage | Victory tune |

### Flashing lights

- **Warnings:** a hideout glows red as its enemy is about to pop out.
- **Shots and blasts:** each muzzle flash and explosion lights up the area around it.
- **Drums:** a slow yellow glow marks them.
- **Alarm:** the whole view pulses red three times when a boss arrives.

The alarm pulses once a second, and the hero blinks no more than three times a second after a continue. A switch in Settings and on the pause screen turns the light effects off.

### Sound and music

A round mute button sits on every screen, during play too. It silences music, effects and voices at once, the M key does the same on a computer, and the choice is saved. Settings still has separate switches for sound and music. The game has 46 effects, 17 music tracks and 91 spoken lines. The music is a menu theme, a loop for each of the 12 stages, one for the bonus stages, a victory tune, a dance tune and a game-over tune. The hero, every boss, Zay and Ibu have voices, and the music drops while the hero and a boss talk. Three sounds carry gameplay information, so they must be heard over the music:

- **Pop-up whoosh:** an enemy is leaving its hideout.
- **Sniper whine:** a laser line is on, so move.
- **Shield break:** the Shield Trooper can now be hurt.

The Gunner’s sound is a single bullet, so the game plays it three times, 0.35 seconds apart.

The audio files are in the `audio` folder of the `hideout-havoc` project folder. `sound-list.md` there says when each one plays, how loud, and which ones loop. The game plays OGG, which loops cleanly. iPhones older than iOS 18.4 get M4A copies instead, where the music may have a small gap at each repeat.

The characters have 925 pictures in `design/characters`: a folder for each of the hero’s 12 outfits, each enemy look and each boss, plus each style of Zay and Ibu, and the parrot. They include bodies without arms and separate arms with guns, which is how guns turn to the exact angle of the shot. All share one canvas size and ground point, listed in `poses.json`, so the game can swap poses without the character jumping. Enemy look folders are named after the enemy and the stage, such as scout-pirate. The backgrounds, hideouts, platforms and icons are separate pictures in the pieces folder beside it.

## How the game is built

The game uses Phaser 4.3, a 2D game engine for browsers, with TypeScript and Vite. It opens from a web link, so players don’t need an app store. The code is in the `game` folder of `hideout-havoc`, and its `README.md` lists the commands.

### How the project is organised

- **Balance numbers** are in `design/walkthrough/game-balance.json`: enemies, damage, timing, points, coins, prices and who appears in each zone. The game reads this file directly, so changing a number there changes the game.
- **Boss names and lines** are in `design/walkthrough/dialogue.json`. The game reads this file too, and each line names its voice recording. The helpers’ shouts are with the balance numbers.
- **Positions and speeds** are in `game/src/stages.ts`: where each hideout stands, and how fast the hero and the bullets move.
- **Scoring rules** are in `game/src/rules.ts`: stars, combo, chests and the shop. Automatic tests check them.
- **The local database** is IndexedDB, the storage built into the player’s browser. It keeps coins, stars, best scores, guns, upgrades, chances left, bonus results and settings, plus a list of every cleared stage. The game saves after each zone, chest, purchase and loss.

Progress stays on one device and is lost if the player clears the browser’s data. Saves from the five-stage and eight-stage versions still work: Enemy HQ’s stars and best score move to stage 12. The server keeps each player’s stars and best scores for Player awards, but it can’t bring progress back on another device.

Registration, Player awards and feedback run on a small server, in `game/server`. The [high-level design](https://claude.ai/artifact/5jfKW8mGTZ1b52hiyTKGYF) and [low-level design](https://claude.ai/artifact/XtPSHaXFGD5Q1FQcXo5jkJ) explain how it all works.

### What is done and what is next

The first version is finished: five stages, five enemies, the upgrade shop, saving, art, sound and music. The second version now works in the game: eight stages, guns, drums, climbing, breakable hideouts, accurate gun angles, three continues, flashing lights, the Companion and the author screen. The third version is finished too: four more stages, twelve bosses, spoken dialogue, the parrots, the car, outfits, the dance, new music, the mute button and Zay’s shouts. The fourth version adds the power bomb, the helpers’ six styles, flying and vanishing enemies, special shots, three bonus stages and full health on a new life. The live version adds registration, How to play, Player awards, the Feedback button and full health at the start of every zone.

1. **Try it on a real phone.** Done when the controls, speed and volume feel right. No test on a real phone has been reported yet.
2. **Playtest with people.** Done when five new players clear stage 1 and can say why they lost whenever they did. Players can now send comments with the Feedback button.
3. **Put it online.** Finished on December 28, 2026.
4. **Progress on every device, if wanted.** Done when a player can sign in on a second device and carry on. Scores are worked out on the player’s own device and can be faked, so the server would have to check them before any prizes are given.

### Quality bar

- Holds 60 frames a second on a mid-range phone.
- Buttons are at least 48 points across and clear of notches and rounded corners.
- Enemy warnings use shape, movement and sound, never colour alone.
- A phone call or app switch pauses the game.

## Decisions still open

The balance numbers started as proposals, and nobody has playtested them. The game is built in landscape.

- [ ] **Names:** keep the first five stage names and the enemy names, or change them? They are quick to change.
- [ ] **Bosses:** you said the 12 bosses are all good. Would you change any of their lines? A changed line also needs a new recording.
- [ ] **Difficulty:** how often should an average player win Enemy HQ? In the first version, an automatic player of average skill won it about one try in four.
- [ ] **Online play:** is single-player with a ranking of players enough, or should people play together? Playing together would be a large rebuild.
