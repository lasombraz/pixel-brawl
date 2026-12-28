<p align="center"><img src="docs/banner.png" width="100%" alt="Pixel Brawl: a slime, a samurai, an archer, a mage, a knight and a skeleton attack in a night forest"></p>

<p align="center"><b>Describe a fighter. Get every frame, weapon and engine file.</b><br>An agent skill for pixel-art characters that are ready for combat. &nbsp;·&nbsp; <a href="README.tr.md">Türkçe</a></p>

```bash
npx skills add lasombraz/pixel-brawl
```

<p align="center"><img src="docs/demo.gif" width="100%" alt="A wish is typed. Grey pose figures appear, are painted as a samurai, and get weapons and effects."></p>

## Say this, get this

> *"A young samurai with a black topknot, a white headband, a crimson kimono and navy hakama."*

<p align="center"><img src="docs/ronin.png" width="880" alt="The samurai runs, swings a sword, shoots a bow and casts with a staff"></p>

That is one character with ten moves and three weapons. It took ten pictures from an image model, which cost about 0.65 US dollars in December 2026.

No image model? The skill also draws characters **with code alone, for free**:

| | | | |
|:-:|:-:|:-:|:-:|
| <img src="docs/wish-ninja.png" width="185" alt="Ninja"> | <img src="docs/wish-frost.png" width="185" alt="Frost mage"> | <img src="docs/wish-guard.png" width="185" alt="Golden guard"> | <img src="docs/wish-lava.png" width="185" alt="Lava slime"> |
| *"A ninja in dark blue with a red scarf and a sword"* | *"An ice mage in a light blue robe"* | *"A golden knight with a red plume and an axe"* | *"A big lava slime"* |

## Ten moves

| Idle | Run | Jump | Slash | Shoot |
|:-:|:-:|:-:|:-:|:-:|
| <img src="docs/move-idle.png" width="160" alt="Idle"> | <img src="docs/move-run.png" width="160" alt="Run"> | <img src="docs/move-jump.png" width="160" alt="Jump"> | <img src="docs/move-slash.png" width="160" alt="Slash"> | <img src="docs/move-shoot.png" width="160" alt="Shoot"> |
| **Cast** | **Block** | **Roll** | **Hurt** | **Die** |
| <img src="docs/move-cast.png" width="160" alt="Cast"> | <img src="docs/move-block.png" width="160" alt="Block"> | <img src="docs/move-roll.png" width="160" alt="Roll"> | <img src="docs/move-hurt.png" width="160" alt="Hurt"> | <img src="docs/move-die.png" width="160" alt="Die"> |

Slimes have five moves of their own: idle, run, bite, hurt and die.

## Swap the weapon, keep the body

<p align="center"><img src="docs/weapons.png" width="880" alt="The same hero with a sword, an axe, a bow and a staff"></p>

Body, weapon and effect are separate sheets with the same layout. Change one sheet and the hero holds another weapon.

<p align="center"><img src="docs/layers.png" width="880" alt="Body, sword, effect, and all three together"></p>

## How painting works

An image model alone changes the size, the pose and the face from frame to frame. Here the skill decides the poses, and the model only paints.

<p align="center"><img src="docs/painted.png" width="880" alt="Grey pose figures above, the painted samurai in the same poses below"></p>

1. **Pose cards.** Code draws a grey figure in every frame.
2. **Painting.** Any model that edits pictures paints your character over the cards.
3. **Clean-up.** Code finds the pixel grid, removes the background, moves each figure onto its pose and gives all frames one palette.
4. **Checks.** A wrong pose, background or picture size is reported by card and frame, so you paint only that card again.
5. **Weapons and effects.** Code adds them in the right hand of every frame.

The cards, prompts and finished sheets of the samurai are in [`examples`](examples).

## Install

You need Node 18 or newer. There are no packages to install. One command works for Claude Code, Cursor and other agents:

```bash
npx skills add lasombraz/pixel-brawl
```

Then ask:

> Use pixel-brawl. Make a ninja with a dark blue hood, a red scarf and a bow, for Godot.

You can also copy this folder into the skills folder of your agent. For Claude Code that is `~/.claude/skills/pixel-brawl`.

For painted characters your agent also needs an image tool. The skill tells it to name the price and wait for your yes.

To use it without an agent, clone the repository and run:

```bash
# drawn by code
node src/cli.mjs new ninja --from archer
node src/cli.mjs build ninja.json --out art

# painted by a model
node src/cli.mjs paint ninja.json --look "a ninja with a dark blue hood and a red scarf"
node src/cli.mjs collect ninja-paint --out art
```

## What lands in your project

| | |
|---|---|
| **Godot 4** | `SpriteFrames` files for body, weapons and effects |
| **Phaser 3** | one atlas and all animations |
| **Anything else** | PNG sheets, and JSON with frame times, damage frames, hand and weapon tip |
| **To look at** | a moving preview, and an arrow and a magic bolt as separate pictures |

[SKILL.md](SKILL.md) explains every field and file.

## State

Version 0.1. Painting was tested with one character on Nano Banana 3. Making a character from a photo has not been tested yet. The Phaser files were tested with Phaser 3.90. The Godot files have not been opened in Godot yet. Side view only.

## License

The code is under the [MIT License](LICENSE). The example pictures are free for any use under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). For characters you paint, the terms of your image model apply too.
