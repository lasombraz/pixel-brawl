---
name: pixel-brawl
description: Make combat-ready pixel-art characters and monsters for 2D side-view games. Either an image model paints any look over exact pose cards, or code draws the figure for free. Makes sprite sheets with idle, run, jump, slash, shoot, cast, block, roll, hurt and die, weapons as separate layers (sword, axe, bow, staff), slash and spell effects, hit frames, and ready files for Godot 4 and Phaser 3. Use it when the user wants a fighting sprite, an enemy, a slime, a skeleton, a knight, a mage, an archer, attack animations or a weapon that can be swapped. Also for Turkish requests such as "piksel karakter yap", "dövüş animasyonu", "canavar çiz", "oyunum için düşman".
---

# Pixel Brawl

A character is one small JSON file. The skill turns it into sheets, engine files and a moving preview. Needs Node 18 or newer and no packages.

`<skill>` below is the folder that holds this file. Write the user's files into their own project, never into `<skill>`.

## Choose the way

| | Painted | Drawn |
|---|---|---|
| Look | anything the user can describe, or a person from a photo | the heads, outfits and colours listed below |
| Needs | an image model that edits pictures, such as Nano Banana, GPT Image or Seedream | nothing |
| Cost | about 10 pictures for a full humanoid | none |

Paint when the user wants a look of their own and an image tool is available. Draw when there is no such tool, when it must be free, or for a quick first version. Both ways give the same files, poses and weapons.

## Painted

1. Make the character file: `node <skill>/src/cli.mjs new ronin --from hero`. Its colours do not matter for a humanoid, except `effect` and `weaponColors`. `weapons` and `actions` decide how many pictures are needed, so leave out what the game does not use.
2. Write the look in one or two English sentences: hair, face, clothes, colours. Do not mention a weapon, because weapons are added as layers.
   `node <skill>/src/cli.mjs paint ronin.json --look "a young samurai, black topknot, white headband, crimson kimono, navy hakama"`
   Add `--photo` when the user gives a picture of the character. Add `--key green` or `cyan` if the look contains pink or purple.
3. The command lists every picture with its shape, sources and prompt file. **Tell the user the number of pictures and the price, and wait for a yes before you pay for anything.**
4. Paint `look` first, from `cards/look.png` and `prompts/look.txt`. Save it as `raw/look.png`. Show it to the user. Everything else copies it, so change it now if it is wrong.
5. Paint the other cards, several at a time. Picture 1 is `raw/look.png`, picture 2 is the card. Send the prompt file unchanged, ask for the listed shape and for PNG. 2K is safe for all cards. 1K is enough while one card pixel gets 6 or more pixels.
6. `node <skill>/src/cli.mjs collect ronin-paint --out art`. It finds the pixel grid, removes the background, moves each figure onto its pose, gives all frames one palette and adds weapons and effects.
7. A line with `!` names a card that must be painted again. A line with `?` names a frame to look at.
8. **Look at the pictures in `ronin-paint/check` yourself.** The guide is above, the painted frame below. Look for a changed face, a missing limb, or a hand that holds something. Paint only the bad card again, and ask first if that costs more than the user agreed to.

`collect` also works with a part of the cards. The missing ones are listed.

## Drawn

1. Run `node <skill>/src/cli.mjs list` to see the heads, outfits, weapons, actions and examples.
2. Choose the nearest example (`hero`, `knight`, `mage`, `archer`, `skeleton`, `slime`) and copy it: `node <skill>/src/cli.mjs new ninja --from archer`. This writes `ninja.json` in the current folder.
3. Edit the JSON to fit what the user described. If the wish is vague, pick something sensible and show it. A new try is free and takes about a second.
4. Run `node <skill>/src/cli.mjs build ninja.json --out art`.
5. Fix every line that begins with `!`. It names the action and the frame.
6. **Look at the result yourself** before you show it. Open `art/ninja/ninja_<weapon>_flat.png`, or `art/ninja/ninja.png` if there is no weapon. Check that the face is readable, that the clothes stand out from the skin and that the outline is visible on the background of the game.
7. Show the user `ninja_preview.png`. It is an animated PNG and moves in a browser.

## Character file

| Field | Values |
|---|---|
| `name` | small letters, digits, `-`, `_` |
| `rig` | `humanoid` or `slime` |
| `head` | `spiky`, `long`, `hood`, `helm`, `skull`, `plain` |
| `outfit` | `tunic` (bare forearms), `armor` (metal and shoulder plate), `robe` (long hem), `plain` |
| `body` | `flesh` or `bones` |
| `build` | 0.8 thin to 1.2 broad. For a slime this is its size |
| `weapons` | any of `sword`, `axe`, `bow`, `staff`. Each one adds its attack |
| `actions` | leave it out for all of them, or list the ones you need |
| `colors` | `skin`, `hair`, `cloth`, `trim`, `legs`, `boots`, `metal`, `scarf`, `eyes`. A slime uses `body`. `"scarf": null` removes the scarf |
| `weaponColors` | `blade`, `wood`, `gold`, `orb` |
| `effect` | colour of slashes and spells |

Give base colours only, as `#rrggbb`. Shade, light and ink are worked out from them. Middle brightness works best: near-black and near-white leave no room for shading. For bones, `skin` is the bone colour.

## What comes out

| File | Use |
|---|---|
| `<name>.png` | the body without a weapon |
| `<name>_<weapon>.png` | only the weapon, already cut where the hand or body covers it |
| `<name>_fx.png` | slashes, sparks and glow |
| `<name>_<weapon>_flat.png` | everything on one sheet, for games that need no layers |
| `<name>.tres`, `<name>_<weapon>.tres`, `<name>_fx.tres` | `SpriteFrames` for Godot 4 |
| `<name>.atlas.json`, `<name>.anims.json` | atlas and animations for Phaser 3 |
| `<name>.json` | rows, frame times, hit frames, grip and weapon tip of every frame |
| `arrow.png`, `bolt.png` | shots for the bow and the staff |

All sheets of a character share one layout. Draw body, weapon and effect on top of each other with the same frame. To change the weapon, change only the middle sheet.

## In the game

- Figures look right. Mirror them for left.
- `origin` in `<name>.json` is the point on the ground between the feet. Put it on the position of the character.
- `hit` holds the first and last frame that does damage. `shoot` and `cast` send their shot in that frame, from the `tip` of the weapon.
- `jump` has four frames: crouch, rise, top, fall. Choose the frame by vertical speed instead of time.
- `block` is held on frame 1. Frame 2 is the moment a blow is stopped.
- `die` ends lying down. Stay on the last frame.
- `die` and `hurt` push the figure backwards, away from a blow that comes from the front.

**Godot 4:** copy the PNG and `.tres` files into one folder. Add one `AnimatedSprite2D` for each layer, give it the matching `.tres`, and play the same animation on all. Set the texture filter to Nearest.

**Phaser 3:** load every sheet with the same atlas file, then the animations.

```js
this.load.atlas('ninja', 'ninja.png', 'ninja.atlas.json')
this.load.atlas('ninja_bow', 'ninja_bow.png', 'ninja.atlas.json')
this.load.atlas('ninja_fx', 'ninja_fx.png', 'ninja.atlas.json')
this.load.json('ninja_anims', 'ninja.anims.json')
// in create(). Leave out animations of sheets you did not load.
const { anims } = this.cache.json.get('ninja_anims')
this.anims.fromJSON({ anims: anims.filter(a => this.textures.exists(a.key.split('/')[0])) })
body.play('ninja/shoot'); weapon.play('ninja_bow/shoot'); fx.play('ninja_fx/shoot')
```

## Going further

- **New move:** add an entry to `src/poses.mjs`. A pose gives the hip, the feet, both hands and the weapon angle. Knees and elbows follow by themselves. Add its damage frames to `hits`.
- **New head or weapon:** add a letter drawing to `src/stamps.mjs`. For a weapon, also add it to `weaponKinds` and the tip length in `src/humanoid.mjs`.
- **New monster shape:** copy the structure of `src/slime.mjs` and register it in `rigs` in `src/build.mjs`.
- Run `npm test` after such a change and look at the sheet.

## Limits

Painted figures keep the size and the build of the guide: a big head and a short body. Very wide clothes, wings and tails do not fit. Side view only. No top-down or isometric directions, no scenes and no tiles. Say so when the user asks for them.
