# Hero Design Sheets: Eight Animal Warriors

All 8 characters share the core arena jetpack physics (`PHYS.MOVE = 210 px/s`, `PHYS.JUMP_V = 470`, `PHYS.FUEL = 100`, base unit `HP = 100`), adapted by each character's movement style, signature weapon, ability cooldown, and passive trait. Characters wear secular Indian-style bronze, steel, and patterned cloth armour; no religious figures or emblems appear anywhere in the roster.

In solo modes against bots, the human player's base HP scales uniformly with the game's existing durability tuning (`3x` of base HP shown below in FFA/Survival, `1x` parity in Online PvP and hero-vs-hero duels) so match pacing remains crisp while preserving every inter-hero durability ratio.

## Roster Overview & Balance Matrix

| Character | Role | Movement Style | HP | Move Speed | Flight Fuel | Signature Weapon | Special Ability (CD) |
|---|---|---|---:|---:|---:|---|---|
| **Langur** | Agile Skirmisher | High Leap | 100 | 240 (1.14x) | 65 | Iron Gada (62 / 110 close) | Vault Slam (8s) |
| **Bear** (Jambavan) | Anchor Tank | Hover | 145 | 175 (0.83x) | 80 | War Chakra (34 bouncing) | Earthen Brace (11s) |
| **Tiger** | Close Assassin | Fly | 95 | 235 (1.12x) | 90 | Katar Twin-Claws (28x2) | Pounce Dash (6.5s) |
| **Elephant** | Heavy Bruiser | Ground Charge | 140 | 185 (0.88x) | 55 | Bronze Mortar Cannon (95) | Tusk Stampede (9s) |
| **Eagle** | Aerial Marksman | Fly (True) | 85 | 215 (1.02x) | 150 | Wind Trishul (72 pierce) | Gale Dive (8s) |
| **Cobra** | Trap Trickster | Glide | 95 | 220 (1.05x) | 75 | Fang Repeater (14 + 12 DoT) | Venom Snare (10s) |
| **Peacock** | Support / Dazzler | Glide | 105 | 210 (1.00x) | 110 | Plume Prism Scepter (18x3) | Sunburst Fan (10s) |
| **Rhino** | Armoured Charger | Ground Charge | 135 | 180 (0.86x) | 60 | Horn Spike Cannon (26) | Bulwark Rush (9s) |

## Ecosystem Counter Rules

- **Verticality vs Heavy Ground**: **Eagle** and **Langur** exploit vertical shafts in *Stepwell* and open sky in *Village* against slow-climbing **Elephant** and **Rhino**, whose flight fuel (`55`–`60`) limits long vertical chases.
- **Sustain & Traps vs Burst**: **Bear** and **Rhino** survive **Tiger**'s short-range combo; **Cobra** punishes slow tanks (**Bear**) and greedy divers (**Tiger**) with poison that ignores frontal guards and raw health cushions.
- **Anti-Air & Rushdown vs Control**: **Tiger** and **Eagle** catch **Peacock** outside team cover before heals compound; **Elephant** tramples straight through **Cobra** snares and breaks **Rhino**'s shield line.
- No character combines high HP (`>= 135`), high speed (`>= 230`), and high fuel (`>= 110`). Every tank sacrifices flight/speed; every flyer/assassin sacrifices durability.

---

## 1. Langur — The Sky-Vault Skirmisher

- **Role**: Vertical Flanker / Skirmisher
- **Movement Style**: **High Leap** — Explosive jump impulse (`1.45x` ground jump) paired with a compact thruster pack (`65` fuel) built for crisp micro-corrections between ledges rather than sustained hovering.
- **Stats**:
  - Health: `100` (1.00x)
  - Ground Speed: `240 px/s` (1.14x)
  - Flight Fuel: `65` (0.65x capacity, `1.20x` ground recharge)
  - Body Hitbox / Profile: Lean, long prehensile tail for mid-air visual balance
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
  - **Strong against**: **Bear** (hops cleanly over War Chakra angles), **Rhino** (vaults behind frontal armour), **Cobra** (jumps straight above ground traps in *Jungle Kingdom* and *Stepwell*).
  - **Weak against**: **Eagle** (predictable parabolic jump arcs get tagged mid-sky by Trishul), **Tiger** (caught in cramped stone corridors of *Waterfall Caves*).
- **Colour Palette**:
  - Crown & Limb Fur: `#c7b698` / `#9c896a`
  - Dark Mask & Palms: `#2d272a` / `#1b1719`
  - Chin Beard & Cheek Ruff: `#f4efe4`
  - Waist Sash & Band: `#c93f2b` (vermilion cloth), `#e2ac3b` (brushed brass)
  - Outline: `#161214`
- **Silhouette Notes**: Rounded cranium framed by a puffy light lower jaw ruff, protruding dark cupped monkey ears, slim forehead band, and a long sweeping curved tail during traversal.
- **Backstory**: A roof-running messenger from the canyon watchtowers who traded scroll satchels for a weighted iron club. No stone wall or palace ledge stays above reach for long.

---

## 2. Bear (Jambavan) — The Bastion Elder

- **Role**: Anchor Tank / Corridor Controller
- **Movement Style**: **Hover** — Heavy, steady thruster suspension (`80` fuel, soft vertical ascent, extra-stable horizontal air drift while firing) suited to locking down mid-level platforms and bridge choke points.
- **Stats**:
  - Health: `145` (1.45x)
  - Ground Speed: `175 px/s` (0.83x)
  - Flight Fuel: `80` (0.80x capacity, steady hover drain)
  - Body Hitbox / Profile: Broad torso (`1.18x` width), stout stance, short stub tail
- **Signature Weapon — War Chakra**:
  - Damage: `34` per hit (single richochet preserves `26` damage on bounced second hit)
  - Fire Rate: `0.38s` (`mag 6`, `reserve 36`, `reload 1.35s`)
  - Range: `780 px` (`speed 1150 px/s`, `bounce 1`)
  - How it feels: A whistling spinning bronze disc with clean predictability; banking discs off *Waterfall Caves* walls or *Golden City* roofs catches retreating enemies safely from cover.
- **Special Ability — Earthen Brace (`11s` cooldown)**:
  - Plants shoulder plates forward for `3.5s`, reducing all incoming weapon and explosive damage by `45%` and cancelling enemy knockback. Moving above walking pace or using jetpack thrust ends the brace early.
- **Passive Trait — Ironpelt**:
  - Thick pelts and bronze shoulder pauldrons reduce explosive splash and trap damage by `12%`, and halve distance pushed by explosions or melee lunges.
- **Matchups**:
  - **Strong against**: **Tiger** (survives pounce combo and wins the brawl), **Peacock** (out-tanks prism chip while holding objective zones), **Eagle** (forces flyers out of tight arches via bounced discs).
  - **Weak against**: **Elephant** (Tusk Stampede knocks Bear out of braced positions), **Cobra** (percent-threatening poison clouds melt high HP pools), **Langur** (gets circled vertically before heavy arms turn).
- **Colour Palette**:
  - Fur Coat: `#55484c` / `#372e31` / `#1e181a`
  - Muzzle & Layered Beard: `#f8f2e6` / `#e0d6c4`
  - Dhoti & Sash: `#c46224` (burnt terracotta), `#7e3a10`
  - Armour Trim & Band: `#d88c3e` / `#945218` (aged bronze)
  - Outline: `#161214`
- **Silhouette Notes**: Broadest dome cranium of the roster with chunky twin circular bear ears at the top corners, a thick squared cheek-and-beard jaw, and a plain bronze brow band.
- **Backstory**: Veteran quarry warden and siege instructor who has held more mountain passes than he cares to count. His weathered bronze discs rebound around pillars with geometric precision.

---

## 3. Tiger — The Canyon Prowler

- **Role**: Close-Range Assassin / Interceptor
- **Movement Style**: **Fly** — Balanced jetpack thrust (`90` fuel) tuned for snappy directional changes and aggressive vertical drops onto wounded targets.
- **Stats**:
  - Health: `95` (0.95x)
  - Ground Speed: `235 px/s` (1.12x)
  - Flight Fuel: `90` (0.90x capacity, fast burst recovery on kills)
  - Body Hitbox / Profile: Lean athletic build, sleek whip-like striped tail
- **Signature Weapon — Katar Twin-Claws**:
  - Damage: `28 x 2` paired razor bolts (`56` combined close burst; `1.35x` crit inside `150 px`)
  - Fire Rate: `0.36s` (`mag 8`, `reload 1.15s`)
  - Range: `280 px` (`speed 1350 px/s`, narrow twin parallel spread)
  - How it feels: Fast double-punches of kinetic steel from twin wrist-katars; devastates squishier targets inside ambush range, then drops off sharply beyond courtyard width.
- **Special Ability — Pounce Dash (`6.5s` cooldown)**:
  - Surges instantaneously along aim vector (`580 px/s` for `0.22s`), dealing `30` claw impact damage to the first enemy brushed past and resetting `50%` of its cooldown if Tiger scores a kill within `2.0s`.
- **Passive Trait — Stalker's Scent**:
  - Reloads and swaps weapons `20%` faster, and senses subtle directional glint markers toward enemies below `50%` HP within `260 px`.
- **Matchups**:
  - **Strong against**: **Eagle** (closes airspace fast once Eagle hovers low), **Peacock** (erases support before burst heals tick), **Langur** (punishes predictable vault landings).
  - **Weak against**: **Rhino** (frontal shield absorbs pounce and katar burst cold), **Bear** (cannot burn `145` HP quickly enough), **Cobra** (blind pounces trigger coiled proximity snares).
- **Colour Palette**:
  - Pelt: `#e87822` (saffron amber) / `#ba5312`
  - Jaw & Belly: `#f7ecd8` / `#d8c7ab`
  - Stripes & Ears: `#1e1918`
  - Armour Wrap: `#7d2224` (deep crimson), `#d6a348`
  - Outline: `#161214`
- **Silhouette Notes**: Pointed feline ears set wide above bold triangular flared cheek ruffs, giving a unmistakable jagged predator contour even in pure silhouette.
- **Backstory**: Former scout commander of the river borderlands who mastered silent ledge-to-ledge intercepts. She strikes once from shadow corridors and vanishes before squads turn around.

---

## 4. Elephant — The Siege Breaker

- **Role**: Heavy Bruiser / Disruptor
- **Movement Style**: **Ground Charge** — Undersized backup jump-jets (`55` fuel) built mainly to hop onto bridges, paired with heavy ground acceleration that turns sprints into rolling battering rams.
- **Stats**:
  - Health: `140` (1.40x)
  - Ground Speed: `185 px/s` (0.88x base; surges up to `420 px/s` in stampede)
  - Flight Fuel: `55` (0.55x capacity, sluggish vertical climb)
  - Body Hitbox / Profile: Tall massive torso (`1.22x` size), thick bronze shoulder plate
- **Signature Weapon — Bronze Mortar Cannon**:
  - Damage: `95` direct / up to `70` splash (`95 px` blast radius, `0.65x` bot scaling)
  - Fire Rate: `1.05s` (`mag 2`, `reserve 10`, `reload 1.95s`)
  - Range: `820 px` (`speed 860 px/s`, gentle gravity lob arc)
  - How it feels: Thumping low-frequency shoulder cannon that arcs heavy bronze shells over sandbags and battlements; rewards leading moving targets and flushing roof campers.
- **Special Ability — Tusk Stampede (`9s` cooldown)**:
  - Lowers tusks and charges straight across ground platforms (`420 px/s` for `0.60s`), trampling targets for `60` damage plus violent horizontal launch (`+15` bonus stun damage if slammed against a solid wall). Stops at lethal pit edges (`bots obey pit safety`) unless propelled past mid-air.
- **Passive Trait — Juggernaut**:
  - Completely immune to enemy knockback while standing on solid ground; heavy footfalls shake loose and prematurely detonate enemy traps within `55 px` for reduced self-damage (`50%`).
- **Matchups**:
  - **Strong against**: **Rhino** (mortar splash bypasses shield and Stampede breaks guard), **Bear** (dislodges braced anchor from cover), **Cobra** (walks straight over Venom Snares).
  - **Weak against**: **Eagle** (virtually unable to chase airborne flyers up high *Golden City* roofs), **Langur** (leaps right over Stampede), **Peacock** (blinding flash makes Elephant charge blindly into hazards).
- **Colour Palette**:
  - Hide: `#7c8089` / `#5a5e68` / `#3e424b`
  - Tusks & Nails: `#f6eed8` / `#d4c49c`
  - Headpiece & Pauldrons: `#c8842e` (hammered brass), `#8e5516`
  - Cloth Trim: `#a62b2b`
  - Outline: `#161214`
- **Silhouette Notes**: Giant semi-circular fan ears extending wide from both sides, domed brass forehead plate, sweeping curved trunk, and two upward ivory tusks visible at every scale.
- **Backstory**: Gate-breacher from the old sandstone forts who carries an artillery barrel like a walking stick. Once his shoulders lock into a charge, stone pillars shudder before he slows down.

---

## 5. Eagle — The Sky-Sovereign

- **Role**: Aerial Marksman / Recon
- **Movement Style**: **Fly (True Flyer)** — Full winged thruster silhouette (`150` fuel, lowest fuel burn per second, agile mid-air glides and rapid climbs) designed to own high airspace above every arena.
- **Stats**:
  - Health: `85` (0.85x)
  - Ground Speed: `215 px/s` (1.02x)
  - Flight Fuel: `150` (1.50x capacity, `-30%` hover drain)
  - Body Hitbox / Profile: Compact featherweight frame with spread back-wings
- **Signature Weapon — Wind Trishul**:
  - Damage: `72` body / `115` headshot (`1.6x` precision multiplier; `0.65x` bot scaling)
  - Fire Rate: `0.85s` (`mag 4`, `reserve 16`, `reload 1.75s`)
  - Range: `1350 px` (`speed 2100 px/s`, fast flat spear bolt, slight pierce on kill)
  - How it feels: Crisp silver-tipped thrown lance with featherlight travel time and generous headshot reward; dominates long outdoor angles, punishes missed shots indoors.
- **Special Ability — Gale Dive (`8s` cooldown)**:
  - Snaps into a razor-sharp aerial wing-dash (`520 px/s` burst in any 360-degree air direction for `0.25s`), purging slow/dazzle debuffs and releasing a brief gust ring that deflects nearby non-hitscan bullets off-axis.
- **Passive Trait — Thermals**:
  - Jetpack consumes `30%` less fuel and begins regenerating `40%` faster even while airborne between bursts.
- **Matchups**:
  - **Strong against**: **Elephant** (kites safely outside mortar reach above wide shafts), **Langur** (snipes high predictable leaps cleanly), **Rhino** (fires downward over frontal shield arc).
  - **Weak against**: **Tiger** (low `85` HP melts immediately to Pounce Dash + Katar), **Bear** (ricochet Chakra discs clip Eagle inside *Waterfall Caves*), **Cobra** (poison ticks keep low HP in perpetual danger).
- **Colour Palette**:
  - Head & Wing Plumage: `#5c3924` / `#3d2415`
  - Throat Collar & Chest: `#f4ead2` / `#d6c8a8`
  - Beak & Talons: `#f0b636` / `#ba7a14`
  - Flight Harness: `#2e6e7e` (slate teal), `#e0ad42`
  - Outline: `#161214`
- **Silhouette Notes**: Swept-back three-plume head crest paired with an unmistakably hooked golden raptor beak curving cleanly past the brow silhouette.
- **Backstory**: High-cliff lookout raised along the waterfall updrafts who charts wind currents instead of tunnels. From rooftop altitude, every skirmish below unfolds in slow motion.

---

## 6. Cobra — The Venom Tactician

- **Role**: Area Denial / Trickster
- **Movement Style**: **Glide** — Wide ribbed cowl acts as a natural airfoil (`75` fuel, modest upward thrust but very slow controlled descent `240 px/s` max glide fall), ideal for silently drifting down multi-tier shafts in *Stepwell*.
- **Stats**:
  - Health: `95` (0.95x)
  - Ground Speed: `220 px/s` (1.05x)
  - Flight Fuel: `75` (0.75x capacity, zero fuel burned while gliding down)
  - Body Hitbox / Profile: Lithe hooded silhouette with sinuous trailing tail
- **Signature Weapon — Fang Repeater**:
  - Damage: `14` direct impact + `12` venom over `2.5s` (stacks up to 2x refresh)
  - Fire Rate: `0.24s` (`mag 10`, `reserve 40`, `reload 1.35s`)
  - Range: `680 px` (`speed 1420 px/s`, fast flat dart burst)
  - How it feels: Quiet rapid dart-carbine whose poison saps enemies behind cover and prevents passive health regeneration while venom ticks down.
- **Special Ability — Venom Snare (`10s` cooldown)**:
  - Drops a coiled bronze floor trap (max `2` active, `25s` lifetime). When an enemy crosses within `65 px`, it snaps shut, slowing movement by `55%` for `0.7s` and venting a `90 px` poison cloud dealing `40` damage over `3s`.
- **Passive Trait — Scaleskin**:
  - Immune to gas and poison clouds (own and enemy), and regenerates `4 HP/s` while gliding downward without taking fire.
- **Matchups**:
  - **Strong against**: **Bear** (poison bypasses damage resistance and stops regeneration), **Tiger** (snares guard doorways and punish blind dives), **Eagle** (chip poison drains light `85` HP across air duels).
  - **Weak against**: **Elephant** (ignores traps via Juggernaut passive), **Langur** (vaults smoothly over floor traps), **Peacock** (burst team heals erase poison attrition).
- **Colour Palette**:
  - Scales & Hood: `#2d7e5a` / `#1b523b` / `#103425`
  - Belly & Cheek Plates: `#dcd084` / `#aea25a`
  - Hood Eye-Marks: `#f0c446` (gold) & `#151214`
  - Bracers: `#9c6a2e`
  - Outline: `#161214`
- **Silhouette Notes**: Broad curved spectacled cobra hood flaring outward around a slender pointed viper snout, unmistakable from both full size and tiny minimap icon sizes.
- **Backstory**: Night-watch chemist of the overgrown jungle ruins who distills swamp toxins into pocket darts. Those who chase her down dark stairs usually notice the trap only as it springs.

---

## 7. Peacock — The Sun-Plume Tactician

- **Role**: Support / Crowd Disrupter
- **Movement Style**: **Glide** — Expansive feathered tail-fan gives buoyant aerial control (`110` fuel, smooth slow fall and wide horizontal air steering) ideal for shadowing teammates from mid-air vantage points.
- **Stats**:
  - Health: `105` (1.05x)
  - Ground Speed: `210 px/s` (1.00x)
  - Flight Fuel: `110` (1.10x capacity, gentle glide efficiency)
  - Body Hitbox / Profile: Upright proud posture with iridescent spread tail-fan
- **Signature Weapon — Plume Prism Scepter**:
  - Damage: `18 x 3` tri-fan bolts (`54` point blank, `36` mid-range)
  - Fire Rate: `0.52s` (`mag 6`, `reserve 30`, `reload 1.45s`)
  - Range: `620 px` (`speed 1550 px/s`, wide crisp three-bolt chevron fan)
  - How it feels: Sweeping mid-range burst staff that fans three bright bolts across doorway height, making dodging difficult at medium range without sniper-level single-target spikes.
- **Special Ability — Sunburst Fan (`10s` cooldown)**:
  - Flashes iridescent tail plumes in a `280 px` forward cone (`90 deg`), dazzling enemies for `1.6s` (heavy golden vignette on player screens, `-45%` accuracy and paused fire on bots) while simultaneously mending Peacock (`+20 HP`) and nearby allies (`+35 HP` within `240 px`).
- **Passive Trait — Tailwind**:
  - Allies within `220 px` gain `+10%` move speed and `+20%` jetpack fuel regeneration; in Solo FFA, hitting enemies with Sunburst briefly refunds `25` fuel.
- **Matchups**:
  - **Strong against**: **Elephant** (blinds stampede cleanly and kites above), **Cobra** (burst heal neutralizes venom ticks for self and squad), **Rhino** (multi-bolt spread and flash force shield errors).
  - **Weak against**: **Tiger** (caught isolated and deleted cleanly before burst heals matter), **Bear** (`145` HP shrugs off prism poke), **Eagle** (sniped cleanly across open lanes outside `280 px` flash range).
- **Colour Palette**:
  - Crest & Neck: `#1e5cb3` / `#133b7a` (cobalt)
  - Iridescent Teal Accent: `#20a89c` / `#14756d`
  - Plume Gold & Beak: `#ebb638` / `#a67416`
  - Eye Patch: `#f5efe2`
  - Outline: `#161214`
- **Silhouette Notes**: Three tall stemmed fan-plumes sprouting vertically like a fanned tiara above a slim crested bird profile with crisp cheek patch and neat pointed beak.
- **Backstory**: Ceremonial herald of the walled courtyard who adapted mirror-polished brass and prism fans for live battle. One snap of his tail blinds charging heavyweights and rallies wavering squads.

---

## 8. Rhino — The Bastion Charger

- **Role**: Armoured Charger / Frontline Vanguardsman
- **Movement Style**: **Ground Charge** — Heavy plated boots and short sprint thrusters (`60` fuel, rapid horizontal burst speed paired with modest low hops), built for owning flat stone causeways and doorways.
- **Stats**:
  - Health: `135` (1.35x)
  - Ground Speed: `180 px/s` (0.86x base; surges up to `340 px/s` during charge)
  - Flight Fuel: `60` (0.60x capacity, fast ground recharge `1.25x`)
  - Body Hitbox / Profile: Low wide armoured frame (`1.15x` width) with bronze fore-shield
- **Signature Weapon — Horn Spike Cannon**:
  - Damage: `26` heavy iron slug (`0.8x` drop beyond `420 px`)
  - Fire Rate: `0.26s` (`mag 12`, `reserve 48`, `reload 1.55s`)
  - Range: `540 px` (`speed 1580 px/s`, thick straight riveted slug)
  - How it feels: Mechanical punchy slug repeater with stout recoil and heavy metallic impact clanks; reliable suppression fire at bridge distances, lacks sniper reach.
- **Special Ability — Bulwark Rush (`9s` cooldown)**:
  - Raises a forward bronze shield arc for `2.2s` while charging forward (`340 px/s` controllable ground sprint). Reduces incoming frontal non-explosive projectile damage from the facing hemisphere by `70%` and bashes contacted foes for `45` damage + pushback.
- **Passive Trait — Front Plate**:
  - Passive `20%` frontal projectile resistance whenever facing an attacker while not actively firing or reloading; rear/top hits deal full `100%` damage.
- **Matchups**:
  - **Strong against**: **Tiger** (frontal plate stops katar burst + pounce cold), **Cobra** (pushes cleanly past dart pressure along straight lanes), **Peacock** (walks right through prism fan suppression).
  - **Weak against**: **Eagle** (vertical angles hit clean over the shield hemisphere), **Elephant** (Tusk Stampede & mortar blast punch straight through frontal guard), **Langur** (vaults directly behind Rhino's exposed back).
- **Colour Palette**:
  - Hide Plates: `#6d757d` / `#4e555c` / `#33383e`
  - Nasal Horn: `#ebe2cd` / `#b8ad94`
  - Riveted Armour: `#b87632` / `#7d4a18` (bronze)
  - Accent Belt: `#3f7f94`
  - Outline: `#161214`
- **Silhouette Notes**: Angular squared jaw plate fused into heavy neck folds and topped by an unmistakable thick upward-curving dark rhino horn + stub rear horn.
- **Backstory**: Foundry smith of the steel yards whose riveted apron became battle armour. Point his shoulder down a narrow bridge and even point-blank bursts ricochet off his brow.
