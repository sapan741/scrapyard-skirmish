# Hero Design Sheets: Eight Warriors

All 8 characters share the core arena jetpack physics (`PHYS.MOVE = 210 px/s`, `PHYS.JUMP_V = 470`, `PHYS.FUEL = 100`, base unit `HP = 100`), adapted by each character's movement style, signature weapon, ability cooldown, passive trait, and custom 2D body rig. Characters wear secular Indian-style and nomadic bronze, steel, and patterned cloth armour; no religious figures or emblems appear anywhere in the roster.

In solo modes against bots, the human player's base HP scales uniformly with the game's existing durability tuning (`3x` of base HP shown below in FFA/Survival, `1x` parity in Online PvP and hero-vs-hero duels) so match pacing stays crisp while preserving every inter-hero durability ratio.

## Roster Overview & Balance Matrix

| Character | Role | Movement Style | HP | Move Speed | Flight Fuel | Signature Weapon | Special Ability (CD) |
|---|---|---|---:|---:|---:|---|---|
| **Langur** | Agile Skirmisher | High Leap | 100 | 240 (1.14x) | 65 | Iron Gada (62 / 110 close) | Vault Slam (8s) |
| **Bear** (Jambavan) | Anchor Tank | Hover | 145 | 175 (0.83x) | 80 | War Chakra (34 bouncing) | Earthen Brace (11s) |
| **Tiger** | Close Assassin | Fly | 95 | 235 (1.12x) | 90 | Katar Twin-Claws (28x2) | Pounce Dash (6.5s) |
| **Elephant** | Heavy Bruiser | Ground Charge | 140 | 185 (0.88x) | 55 | Bronze Mortar Cannon (95) | Tusk Stampede (9s) |
| **Dragon** | Aerial Pyromancer | Fly (True) | 90 | 215 (1.02x) | 150 | Dragonfire Stream (flame + burn) | Cinder Swoop (8.5s) |
| **Scorpion King** | Venom Warlord | Glide | 100 | 220 (1.05x) | 75 | Venom Stinger Repeater (15 + 14 DoT) | Pincer Snare (10s) |
| **Centaur Warlord** | Nomad Rally Support | Bound / Glide | 110 | 225 (1.07x) | 105 | Nomad War-Bow (19x2 + Trishul bolts) | War-Horn Flash (10s) |
| **Rhino** | Armoured Charger | Ground Charge | 135 | 180 (0.86x) | 60 | Horn Spike Cannon (26) | Bulwark Rush (9s) |

## Ecosystem Counter Rules

- **Verticality vs Heavy Ground**: **Dragon** and **Langur** exploit vertical shafts in *Stepwell* and open sky in *Village* against slow-climbing **Elephant** and **Rhino**, whose low fuel (`55`–`60`) limits vertical chases.
- **Range & Armour vs Flame/Burst**: **Dragon**'s flamethrower stream dominates inside `340 px`, but **Bear** (bouncing `780 px` Chakra) and **Rhino** (frontal armour + `540 px` Horn Cannon) punish Dragon before it closes range.
- **Sustain & Traps vs Burst**: **Bear** and **Rhino** survive **Tiger**'s short-range combo; **Scorpion King** punishes heavy tanks (**Bear**) and greedy divers (**Tiger**) with poison that ignores thick hide.
- **Anti-Air & Rushdown vs Control**: **Tiger** and **Dragon** dive **Centaur Warlord** before rally heals compound; **Elephant** tramples straight through **Scorpion King** snares and breaks **Rhino**'s shield line.
- No character combines high HP (`>= 135`), high speed (`>= 230`), and high fuel (`>= 110`). Every tank sacrifices flight/speed; every flyer/assassin sacrifices durability.

---

## 1. Langur — The Sky-Vault Skirmisher

- **Role**: Vertical Flanker / Skirmisher
- **Movement Style**: **High Leap** — Explosive jump impulse (`1.45x` ground jump) paired with a compact thruster pack (`65` fuel) built for crisp micro-corrections between ledges rather than sustained hovering.
- **Stats**:
  - Health: `100` (1.00x)
  - Ground Speed: `240 px/s` (1.14x)
  - Flight Fuel: `65` (0.65x capacity, `1.20x` ground recharge)
  - Body Rig: Lean agile silhouette with curved prehensile tail for mid-air visual balance
- **Signature Weapon — Iron Gada**:
  - Damage: `62` mid-range / `110` up close (within `140 px`) + crisp impact knockback
  - Fire Rate: `0.48s` per swing-bolt (`mag 8`, `reload 0.85s`)
  - Range: `320 px` (`speed 980 px/s`, wide blunt arc shock)
  - How it feels: Punishing rhythmic heavy swings launched cleanly from a wrist-flick mace arc; lethal when crashing down onto an unsuspecting roof target, harmless at rifle distances unless closing the gap.
- **Special Ability — Vault Slam (`8s` cooldown)**:
  - Launches Langur upward and forward (`+480` impulse) along aim or movement, then triggers a downward mace shockwave on impact (`55` splash damage + `240` upward pop to enemies in `110 px` radius). Doubles as an escape vault or finisher combo into an Iron Gada close hit.
- **Passive Trait — Acrobat**:
  - Pushing off or grazing a wall/platform mid-air refreshes `22` fuel (`1.2s` internal cooldown) and grants `+45%` higher base jump height without spending jet fuel.
- **Matchups**:
  - **Strong against**: **Bear** (hops cleanly over War Chakra angles), **Rhino** (vaults behind frontal armour), **Scorpion King** (jumps cleanly above floor snares in *Jungle Kingdom* and *Stepwell*).
  - **Weak against**: **Dragon** (predictable jump arcs get ignited mid-sky if caught inside flame stream), **Tiger** (intercepted in narrow stone corridors of *Waterfall Caves*).
- **Colour Palette**:
  - Crown & Limb Fur: `#e2d4bc` / `#9d8968`
  - Face Mask & Palms: `#4e4249` / `#282024`
  - Beard Ruff: `#fcf8f0`
  - Headband & Trim: `#ab2618` (crimson cloth), `#e09a24` (brass), `#58ffe8` (clasp gem)
  - Outline: `#141216`
- **Silhouette Notes**: Tufted triple crown spike, flared monkey ears with gold cuffs, jagged white cheek-and-chin beard ruff, and a long sweeping tail in gameplay rig.
- **Backstory**: A roof-running messenger from the canyon watchtowers who traded scroll satchels for a weighted iron club. No stone wall or palace ledge stays above reach for long.

---

## 2. Bear (Jambavan) — The Bastion Elder

- **Role**: Anchor Tank / Corridor Controller
- **Movement Style**: **Hover** — Heavy, steady thruster suspension (`80` fuel, soft vertical ascent, extra-stable horizontal air drift while firing) suited to locking down mid-level platforms and bridge choke points.
- **Stats**:
  - Health: `145` (1.45x)
  - Ground Speed: `175 px/s` (0.83x)
  - Flight Fuel: `80` (0.80x capacity, steady hover drain)
  - Body Rig: Broad torso (`1.18x` width), stout stance, short stub tail
- **Signature Weapon — War Chakra**:
  - Damage: `34` per hit (single ricochet preserves `26` damage on bounced second hit)
  - Fire Rate: `0.38s` (`mag 6`, `reserve 36`, `reload 1.35s`)
  - Range: `780 px` (`speed 1150 px/s`, `bounce 1`)
  - How it feels: A whistling spinning bronze disc with clean predictability; banking discs off *Waterfall Caves* walls or *Golden City* roofs catches retreating enemies safely from cover.
- **Special Ability — Earthen Brace (`11s` cooldown)**:
  - Plants shoulder plates forward for `3.5s`, reducing all incoming weapon and explosive damage by `45%` and cancelling enemy knockback. Moving above walking pace or using jetpack thrust ends the brace early.
- **Passive Trait — Ironpelt**:
  - Thick pelts and bronze shoulder pauldrons reduce explosive splash and trap damage by `12%`, and halve distance pushed by explosions or melee lunges.
- **Matchups**:
  - **Strong against**: **Tiger** (survives pounce combo and wins the brawl), **Dragon** (zones shorter `340 px` flame reach with `780 px` bouncing Chakra), **Centaur Warlord** (out-tanks volley poke).
  - **Weak against**: **Elephant** (Tusk Stampede knocks Bear out of braced positions), **Scorpion King** (venom ignores damage resistance), **Langur** (gets circled vertically before heavy arms turn).
- **Colour Palette**:
  - Fur Coat: `#6b5c62` / `#3f3539` / `#1e181a`
  - Muzzle & Layered Beard: `#fbf6eb` / `#e2d7c4`
  - Gorget & Sash: `#d8702e` (terracotta), `#9c4616`
  - Armour Band: `#f7ba66` / `#b86c22` (aged bronze)
  - Outline: `#141216`
- **Silhouette Notes**: Broadest dome cranium of the roster with chunky twin circular bear ears at the top corners, a thick squared cheek-and-beard jaw, and hammered bronze headband.
- **Backstory**: Veteran quarry warden and siege instructor who has held more mountain passes than he cares to count. His weathered bronze discs rebound around pillars with geometric precision.

---

## 3. Tiger — The Canyon Prowler

- **Role**: Close-Range Assassin / Interceptor
- **Movement Style**: **Fly** — Balanced jetpack thrust (`90` fuel) tuned for snappy directional changes and aggressive vertical drops onto wounded targets.
- **Stats**:
  - Health: `95` (0.95x)
  - Ground Speed: `235 px/s` (1.12x)
  - Flight Fuel: `90` (0.90x capacity, fast burst recovery on kills)
  - Body Rig: Lean athletic build, sleek striped tail
- **Signature Weapon — Katar Twin-Claws**:
  - Damage: `28 x 2` paired razor bolts (`56` combined close burst; `1.35x` crit inside `150 px`)
  - Fire Rate: `0.36s` (`mag 8`, `reload 1.15s`)
  - Range: `280 px` (`speed 1350 px/s`, narrow twin parallel spread)
  - How it feels: Fast double-punches of kinetic steel from twin wrist-katars; devastates squishier targets inside ambush range, then drops off sharply beyond courtyard width.
- **Special Ability — Pounce Dash (`6.5s` cooldown)**:
  - Surges instantaneously along aim vector (`580 px/s` for `0.22s`), dealing `30` claw impact damage (`claws.mp3`) to the first enemy brushed past and resetting `50%` of its cooldown if Tiger scores a kill within `2.0s`.
- **Passive Trait — Stalker's Scent**:
  - Reloads and swaps weapons `20%` faster, and senses subtle directional glint markers toward enemies below `50%` HP within `260 px`.
- **Matchups**:
  - **Strong against**: **Dragon** (closes distance and erases `90 HP` frame before burn stacks), **Centaur Warlord** (bursted before rally heals tick), **Langur** (punishes predictable vault landings).
  - **Weak against**: **Rhino** (frontal shield absorbs pounce and katar burst cold), **Bear** (cannot burn `145` HP quickly enough), **Scorpion King** (blind pounces trigger buried pincer snares).
- **Colour Palette**:
  - Pelt: `#ff993b` (saffron amber) / `#e26816`
  - Jaw & Belly: `#fbf2de` / `#e5d4b4`
  - Stripes & Ears: `#1a1514`
  - Armour Wrap: `#c2342e` (deep crimson), `#ffda70`
  - Outline: `#141216`
- **Silhouette Notes**: Pointed feline ears above flared jagged two-tier cheek ruffs, notched warrior ear, and bared fangs giving an unmistakable jagged predator silhouette.
- **Backstory**: Former scout commander of the river borderlands who mastered silent ledge-to-ledge intercepts. She strikes once from shadow corridors and vanishes before squads turn around.

---

## 4. Elephant — The Siege Breaker

- **Role**: Heavy Bruiser / Disruptor
- **Movement Style**: **Ground Charge** — Undersized backup jump-jets (`55` fuel) built mainly to hop onto bridges, paired with heavy ground acceleration that turns sprints into rolling battering rams.
- **Stats**:
  - Health: `140` (1.40x)
  - Ground Speed: `185 px/s` (0.88x base; surges up to `420 px/s` in stampede)
  - Flight Fuel: `55` (0.55x capacity, sluggish vertical climb)
  - Body Rig: Tall massive torso (`1.22x` size), thick bronze shoulder plate
- **Signature Weapon — Bronze Mortar Cannon**:
  - Damage: `95` direct / up to `70` splash (`95 px` blast radius, `0.65x` bot scaling)
  - Fire Rate: `1.05s` (`mag 2`, `reserve 10`, `reload 1.95s`)
  - Range: `820 px` (`speed 860 px/s`, gentle gravity lob arc)
  - How it feels: Thumping low-frequency shoulder cannon that arcs heavy bronze shells over sandbags and battlements; rewards leading moving targets and flushing roof campers.
- **Special Ability — Tusk Stampede (`9s` cooldown)**:
  - Trumpets (`elephant.mp3`), lowers tusks, and charges straight across ground platforms (`420 px/s` for `0.60s`), trampling targets for `60` damage plus violent horizontal launch (`+15` bonus stun damage if slammed against a solid wall). Stops at lethal pit edges (`bots obey pit safety`) unless propelled past mid-air.
- **Passive Trait — Juggernaut**:
  - Completely immune to enemy knockback while standing on solid ground; heavy footfalls shake loose and prematurely detonate enemy traps within `55 px` for reduced self-damage (`50%`).
- **Matchups**:
  - **Strong against**: **Rhino** (mortar splash bypasses shield and Stampede breaks guard), **Bear** (dislodges braced anchor from cover), **Scorpion King** (tramples straight over Pincer Snares).
  - **Weak against**: **Dragon** (flies right above mortar arc and burns bulky hitbox), **Langur** (vaults cleanly over Stampede), **Centaur Warlord** (blinding war-horn flash sends Elephant stampeding off hazards).
- **Colour Palette**:
  - Hide: `#99a0ab` / `#6c727d` / `#434852`
  - Tusks & Nails: `#fcf5e3` / `#e2d3ae`
  - Helm & Bands: `#ffdc75` / `#c88224` (hammered brass)
  - Crimson Inlay: `#c83c30`
  - Outline: `#141216`
- **Silhouette Notes**: Giant semi-circular fan ears with bronze rim guards, domed stepped brass chanfron helm, sweeping curved trunk, and dual upward ivory tusks visible at every scale.
- **Backstory**: Gate-breacher from the old sandstone forts who carries an artillery barrel like a walking stick. Once his shoulders lock into a charge, stone pillars shudder before he slows down.

---

## 5. Dragon — The Ember Wing

- **Role**: Aerial Pyromancer / True Flyer
- **Movement Style**: **Fly (True Flyer)** — Full winged drake silhouette (`150` fuel, lowest fuel drain per second, rapid upward lift and mid-air dives) built to rule high airspace and swoop through upper shafts.
- **Stats**:
  - Health: `90` (0.90x)
  - Ground Speed: `215 px/s` (1.02x)
  - Flight Fuel: `150` (1.50x capacity, `-30%` hover drain)
  - Body Rig: Winged horned drake silhouette with sweeping spiked tail and wide thruster wings
- **Signature Weapon — Dragonfire Breath (Flamethrower)**:
  - Damage: `7` direct flame hit per tick + **Ignite Burn** (`18` fire damage over `2.0s`, refreshes while bathed in fire; `0.75x` bot scaling)
  - Fire Rate: `0.042s` continuous flame jet (`mag 90`, `reserve 180`, `reload 1.55s`)
  - Range: `340 px` (`speed 560 px/s`, `proj: 'flame'`, wide billowing fire stream)
  - How it feels: Swoop overhead and hose down foes like a blazing flamethrower — melts clustered enemies, shuts down passive healing with afterburn, and fills tight caves with fire, but must get inside `340 px` to scorch targets.
- **Special Ability — Cinder Swoop (`8.5s` cooldown)**:
  - Snaps into a blazing 360-degree wing-jet burst (`520 px/s` for `0.24s`), shedding slow/toxin ticks and scorching nearby targets within `90 px` for `28` damage + Ignite Burn.
- **Passive Trait — Furnace Scales**:
  - Jetpack consumes `30%` less fuel and begins regenerating `40%` faster even mid-air between bursts; immune to flame-stream afterburn.
- **Matchups**:
  - **Strong against**: **Elephant** (roasts massive slow body safely above Stampede line), **Scorpion King** (flies right above ground snares and burns him out of cover), **Centaur Warlord** (out-dives ground skirmishes from overhead).
  - **Weak against**: **Bear** (ricochet `780 px` War Chakra punishes Dragon long before `340 px` flame reach), **Rhino** (frontal plate shrugs flame chip while Horn Cannon zones airspace), **Tiger** (pounces onto `90 HP` light frame inside low tunnels).
- **Colour Palette**:
  - Drake Scales: `#d9442b` / `#992216` / `#520d08`
  - Underjaw & Belly Plates: `#f5c058` / `#c48224`
  - Horns & Snout Armour: `#34323b` / `#1c1a20` (obsidian) + `#e6aa3e` (brass ridge)
  - Flame Eyes: `#ffe966`
  - Outline: `#141216`
- **Silhouette Notes**: Sleek horned dragon skull facing 3/4 forward-right with dual curved obsidian-bronze horns, cheek fin spines, jagged snout fangs, and sweeping wings in the body rig.
- **Backstory**: High-crag fire-drake fitted with bronze flight harnesses from the mountain foundries. She drops from sunlit arches in a roar of embers and leaves only scorched stone behind.

---

## 6. Scorpion King — The Venom Chieftain

- **Role**: Trap & Venom Trickster / Area Denial
- **Movement Style**: **Glide** — Segmented dorsal vents (`75` fuel, crisp controlled descent `240 px/s` max glide fall with zero glide fuel burn) suited for stalking ledges and dropping silently behind cover.
- **Stats**:
  - Health: `100` (1.00x)
  - Ground Speed: `220 px/s` (1.05x)
  - Flight Fuel: `75` (0.75x capacity)
  - Body Rig: Heavy armoured chitin chest & jagged shoulder plates with a **curving segmented scorpion tail curling high over the back ending in a glowing venom stinger**.
- **Signature Weapon — Venom Stinger Repeater**:
  - Damage: `15` impact + `14` toxin over `2.5s` (stops enemy passive regeneration while poisoned, refreshes up to 2x)
  - Fire Rate: `0.26s` (`mag 10`, `reserve 40`, `reload 1.35s`)
  - Range: `660 px` (`speed 1420 px/s`, fast flat dart burst)
  - How it feels: Venom-tipped repeating bolts launched from a forearm gauntlet; wears down high-HP tanks behind walls and shuts off mid-fight health regen.
- **Special Ability — Pincer Snare (`10s` cooldown)**:
  - Buries a mechanical-chitin pincer trap (`2` max active, `25s` lifetime). When an enemy enters `65 px`, jagged jaws clamp them (`-55%` speed for `0.7s`) and vent a `90 px` poison cloud dealing `40` damage over `3s`.
- **Passive Trait — Chitin Carapace**:
  - Immune to poison/gas clouds (own and enemy), and regenerates `4 HP/s` while gliding untouched down shafts.
- **Matchups**:
  - **Strong against**: **Bear** (venom melts `145 HP` pool and blocks regeneration), **Tiger** (pincer traps guard flank tunnels cleanly), **Rhino** (poison bypasses frontal bullet resistance).
  - **Weak against**: **Elephant** (Juggernaut passive tramples right through snares), **Langur** (high leaps sail over floor mines), **Dragon** (airborne pyromancer roasts above traps).
- **Colour Palette**:
  - Carapace & Crown: `#4d385e` / `#2c1e38` / `#160e1f`
  - Bronze Chitin Trim: `#e8a83e` / `#9c6216`
  - Mandible Claws & Crown Spikes: `#d8ceb4`
  - Venom Glow: `#7cff4a` / `#3aa822`
  - Outline: `#141216`
- **Silhouette Notes**: Jagged three-spiked obsidian-gold crown crest, flaring horned brow plates, heavy segmented mandible cheek-guards, and an unmistakable curling segmented tail with glowing stinger in the full body rig.
- **Backstory**: Undisputed sovereign of the deep sandstone tunnels who forged chitin armour around a venomous tail rig. Every bridge crossing turns into an ambush once his pincers snap shut.

---

## 7. Centaur Warlord — The Nomad Rider

- **Role**: Warlord Skirmisher / Rally Support
- **Movement Style**: **Bound / Glide** — Powerful four-legged equine surge (`105` fuel) pairing brisk ground gallops with buoyant long horizontal air-glides across gaps and courtyards.
- **Stats**:
  - Health: `110` (1.10x)
  - Ground Speed: `225 px/s` (1.07x)
  - Flight Fuel: `105` (1.05x capacity)
  - Body Rig: **Half-human braided warrior torso** in studded leather & bronze harness seamlessly fused onto a **compact 4-legged warhorse body (`~38 px` capsule length so all map tunnels & doors stay smoothly passable) with braided horsehair tail**.
- **Signature Weapon — Nomad War-Bow**:
  - Damage: `19 x 2` paired war-arrows (`38` combined double burst; reuses `trishul`-tipped heavy arrows on pickup synergy)
  - Fire Rate: `0.46s` (`mag 8`, `reserve 32`, `reload 1.35s`)
  - Range: `660 px` (`speed 1520 px/s`, tight dual horizontal stagger)
  - How it feels: Fast rhythmic horse-archer double-volleys fired effortlessly while galloping or bounding through mid-air; punishes strafing brawlers across courtyards.
- **Special Ability — War-Horn Flash (`10s` cooldown)**:
  - Blows a resonant bronze battle-horn (`horn.mp3`) triggering a blinding `280 px` forward solar-brass shockwave (`1.5s` dazzle — heavy screen flash + bot aim/fire disruption) while healing Centaur (`+20 HP`) and nearby allies (`+35 HP` within `240 px`).
- **Passive Trait — Warband Momentum**:
  - Nearby allies within `220 px` gain `+10%` movement speed and `+20%` faster fuel regen; hitting enemies with War-Horn Flash restores `25` fuel to Centaur immediately.
- **Matchups**:
  - **Strong against**: **Elephant** (blinds Stampede cleanly and kites along elevated paths), **Scorpion King** (war-horn rally heals neutralize slow venom attrition), **Rhino** (agile bounds + double volley angle past frontal guard).
  - **Weak against**: **Tiger** (pounce + katar bursts delete isolated Centaur quickly), **Dragon** (drops straight from above out of horizontal arrow rhythm), **Bear** (high `145 HP` outlasts mid-range chip).
- **Colour Palette**:
  - Warrior Skin: `#c9885b` / `#995c36`
  - Equine Coat & Braids: `#4a3228` / `#261812`
  - Leather Harness & War-Paint: `#7a3420` / `#e8b848` (bronze studs & gold)
  - Crimson Sash: `#b82e26`
  - Outline: `#141216`
- **Silhouette Notes**: Braided warrior topknot + swept dark war-mane locks, curved jawline beard & nose-bridge scar, plus an unmistakable four-legged centaur silhouette in the full-body rig preview.
- **Backstory**: Plains war-leader who rides with an iron war-horn strapped beside a compound horse-bow. When his horn echoes across the courtyard, allies surge forward while enemies stagger blind.

---

## 8. Rhino — The Bastion Charger

- **Role**: Armoured Charger / Frontline Vanguard
- **Movement Style**: **Ground Charge** — Heavy plated boots and short sprint thrusters (`60` fuel, rapid horizontal burst speed paired with modest low hops), built for owning flat stone causeways and doorways.
- **Stats**:
  - Health: `135` (1.35x)
  - Ground Speed: `180 px/s` (0.86x base; surges up to `340 px/s` during charge)
  - Flight Fuel: `60` (0.60x capacity, fast ground recharge `1.25x`)
  - Body Rig: Low wide armoured frame (`1.15x` width) with bronze fore-shield
- **Signature Weapon — Horn Spike Cannon**:
  - Damage: `26` heavy iron slug (`0.8x` drop beyond `420 px`)
  - Fire Rate: `0.26s` (`mag 12`, `reserve 48`, `reload 1.55s`)
  - Range: `540 px` (`speed 1580 px/s`, thick straight riveted slug)
  - How it feels: Mechanical punchy slug repeater with stout recoil and heavy metallic impact clanks; reliable suppression fire at bridge distances, lacks sniper reach.
- **Special Ability — Bulwark Rush (`9s` cooldown)**:
  - Raises a forward bronze shield arc for `2.2s` while charging forward (`340 px/s` controllable ground sprint). Reduces incoming frontal damage from the facing hemisphere by `70%` (including flame stream hits) and bashes contacted foes for `45` damage + pushback.
- **Passive Trait — Front Plate**:
  - Passive `20%` frontal projectile resistance whenever facing an attacker while not actively firing or reloading; rear/top hits deal full `100%` damage.
- **Matchups**:
  - **Strong against**: **Tiger** (frontal plate stops katar burst + pounce cold), **Dragon** (blocks flame approach while firing `540 px` heavy slugs), **Scorpion King** (pushes cleanly past dart pressure along straight lanes).
  - **Weak against**: **Centaur Warlord** (bounds over charge lines & blinds with war-horn), **Elephant** (Tusk Stampede & mortar blast punch straight through frontal guard), **Langur** (vaults directly behind Rhino's exposed back).
- **Colour Palette**:
  - Hide Plates: `#8b959e` / `#5d666e` / `#363c44`
  - Nasal Horn: `#f7efe0` / `#d4c6aa`
  - Riveted Armour: `#de9644` / `#9e5d1e` (bronze) + `#909ca8` (steel barding)
  - Outline: `#141216`
- **Silhouette Notes**: Riveted steel forehead & cheek barding plates fused into heavy bronze collar and topped by an unmistakable battle-notched curved ivory nasal horn + stub rear horn.
- **Backstory**: Foundry smith of the steel yards whose riveted apron became battle armour. Point his shoulder down a narrow bridge and even point-blank bursts ricochet off his brow.
