# Mini Games

Standalone portrait 3D H5 games organized by brief. Each game includes its own WebGL scene, English controls, sound and replay. Run `python3 -m http.server 8000` from the repository root, then open a game directory at `http://localhost:8000`.

## Codex Skill

Use `$mini-game-production` to turn a game brief into tested 3D H5 games, commit them to GitHub, and import a pinned build as editable drafts on the requested game platform. [安装和使用说明](docs/mini-game-production.md)

### Loopit 逐款制作与验收

克隆或更新本仓库，在 Codex 中打开仓库目录，然后在新对话里输入 `$loopit-game-production`，附上 brief 链接或正文。要在其他项目中调用，可让 Codex 用 `$skill-installer` 安装 `LRyanX/mini-game` 的 `main` 分支下的 `.agents/skills/loopit-game-production`。

制作和试玩以 Fazbear After Hours 的五款游戏为质量参照。每款先做能验证核心玩法的竖屏场景，再按素材、画面、空间、玩法和音效五项检查。 [质量标准与案例](.agents/skills/loopit-game-production/references/spatial-game-casebook.md)

**首次消息**

~~~text
用 $loopit-game-production 读取这份 brief：<链接或正文>。
先用中文做第一款，完成手机竖屏通关和音画验收后给我本地试玩入口。
我说「做下一款」后，先把当前款改成全英文并复测，再开始下一款中文版。
等我确认整批并说「提交」后，把最后一款也改成全英文并复测，再统一推送到 LRyanX/mini-game，并在 https://lab.loopit.me 为每款生成草稿。
~~~

1. **中文试玩和返修**。收到本地预览后，直接发修改意见。每轮复测后继续试玩当前这款的中文版。
2. **转英文并切换到下一款**。满意后发「这款通过，做下一款」。Codex 会先把当前款的界面、场景文字、提示和对白等全面改成英文，竖屏复测通过后才开始下一款中文版。
3. **整批提交**。全部验收后发「所有游戏都没问题，提交」。Codex 会先把最后一款转成全英文并复测，再统一推送整批英文版到 GitHub，逐款生成 Loopit 可编辑草稿，并验证竖屏通关和保存重开。

[查看 $loopit-game-production 源文件](.agents/skills/loopit-game-production/SKILL.md)

## Christmas Prep

[Open the Christmas Prep brief folder](christmas-prep/)

| Game | What you do |
| --- | --- |
| [Wreath Atelier](christmas-prep/wreath-atelier/) | Balance twelve ornaments across the fir wreath, align the lantern ring and finish the velvet bow |
| [Roofline Glow](christmas-prep/roofline-glow/) | Route a limited cable across both roof slopes, unclip the ridge collar and light three lanterns |
| [Parcel Fold](christmas-prep/parcel-fold/) | Pack four Christmas toys into the crate, fold the foil paper and tie it at the right tension |
| [Cookie Icing](christmas-prep/cookie-icing/) | Pipe two icing layers, then match pearl, holly and heart decorations to the copper outlines |
| [Santa's Sleigh Run](christmas-prep/mantel-express/) | Choose routes across two 3D valleys and time gift drops into five chimneys |
| [Evergreen Hoist](christmas-prep/evergreen-hoist/) | Hoist a Christmas tree past the market gantry, then pull the lever to light it |
| [Snowplow Eve](christmas-prep/snowplow-eve/) | Plow a route through the snowbound village and deliver four Christmas parcels |
| [Reindeer Supper](christmas-prep/reindeer-supper/) | Time nine servings for the reindeer, then ring the bell to send off Santa’s sleigh |
| [Star Window](christmas-prep/star-window/) | Turn the prisms and lift a shutter to light a Christmas star, tree and wrapped gift |
| [Nutcracker Workshop](christmas-prep/nutcracker-workshop/) | Match eight wooden parts on both sides, then wrap the finished Christmas nutcracker |
| [Jingle Spire](christmas-prep/jingle-spire/) | Cross climbing gift shelves, time the sleigh lifts and collect three bells to light the loft tree |

## 3D ASMR

[Open the 3D ASMR brief folder](3d-asmr/)

| Game | What you do |
| --- | --- |
| [Riverstone Polish](3d-asmr/riverstone-polish/) | Expose eight jade seams, remove their deposits, rinse the grit and buff each face |
| [Velvet Press](3d-asmr/velvet-press/) | Match brass dies and press to depth, then brush along the velvet nap |
| [Chime Bench](3d-asmr/chime-bench/) | Tune three bronze chimes, replay two melodies and strike the closing chords |
| [Quiet Pour](3d-asmr/quiet-pour/) | Pour blue and rose layers and let the meniscus settle at the etched marks |
| [Cedar Turn](3d-asmr/cedar-turn/) | Shape the cedar with flat and V blades, sand along the grain and work in the oil |
| [Glaze Run](3d-asmr/glaze-run/) | Run through three connected areas of a glaze factory. Tap to hop over gaps and swipe at forks to change the route, material and stereo landing sounds |
| [Lagoon Ribbon](3d-asmr/lagoon-ribbon/) | Steer down a continuous lagoon channel, align with six resonators and hear three surfaces while the pads stay intact |
| [Cocoa Helix](3d-asmr/cocoa-helix/) | Climb thirty layered chocolate wafers in a mint-lit shaft and hold to reach higher steps |
| [Mochi Windline](3d-asmr/mochi-windline/) | Hold and release twenty-four lantern loops to swing through a silk garden |
| [Fold Current](3d-asmr/fold-current/) | Fold a paper glider to slow down through tight turns and open its wings for the gold lifts |
| [Pawprint Pantry](3d-asmr/pawprint-pantry/) | Follow a kitten along high biscuit, knitted and jam-covered shelves to a warm window basket |

## Black Friday

[Open the Black Friday brief folder](black-friday/)

| Game | First space | Second task | Third task |
| --- | --- | --- | --- |
| [Checkout Courier](black-friday/checkout-courier/) | Wait for the right doorbuster barcode under the moving scan beam | Match the barcode, then check the seal | Seal the outbound parcels |
| [Markdown Detective](black-friday/markdown-detective/) | Compare shelf prices after coupons and buy the lowest deal within budget | Flag the price card that breaks the posted rules | Route rebate claims to their processing bins |
| [Cart Stack](black-friday/cart-stack/) | Pack a Black Friday curbside order into one cart and scan its pickup tag | Secure the pickup order so it rides safely | Check in and deliver the cart to pickup |
| [Coupon Switchyard](black-friday/coupon-switchyard/) | Flip conveyor junctions to route live coupons into the right registers | Rotate the three cutouts to make a readable strip | Slide the packages to unblock the feed |
| [Aisle Drift](black-friday/aisle-drift/) | Steer a rolling cart around shoppers and collect the golden sale items | Catch the marked sale boxes as they drop | Wait for gaps in the crossing traffic |
| [Price Pulse](black-friday/price-pulse/) | Watch live sale price drops and build a basket your budget can afford | Trade eligible gear for a camera you can afford | Lock the printed offer at the pressure mark |
| [Doorbuster Dispatch](black-friday/doorbuster-dispatch/) | Pick live sale stock and carry the correct product to each pickup order | Release each parcel above its marked truck | Flag the parcel that breaks the manifest |
| [Queue Captain](black-friday/queue-captain/) | Balance Black Friday shoppers between cashiers with limited service time | Bag each purchase when its register lights up | Restock the right service bins |
| [Shelf Sweep](black-friday/shelf-sweep/) | Watch the sale display and collect its shopping list in the same order | Spin the carousel to reveal the hidden product | Pull the label that describes the wrong product |
| [Bundle Builder](black-friday/bundle-builder/) | Assemble the right seasonal product kit and apply its checkout discount | Fold the wrapping so the seams overlap in order | Match each ribbon, then choose its knot |

## 3D Treasure Hunt

[Open the 3D Treasure Hunt brief folder](treasure-hunt/)

| Game | First space | Second task | Third task |
| --- | --- | --- | --- |
| [Echo Reef](treasure-hunt/echo-reef/) | Ping two hydrophones and follow the strongest underwater echo to buried shells | Adjust buoyancy to sample the three reef ledges | Steer through the clear reef channel |
| [Amber Dig](treasure-hunt/amber-dig/) | Match field specimens to excavation pits and brush away layers of sand | Fit the fossil pieces to their outlines | Sample each stratum without crushing the core |
| [Prism Atlas](treasure-hunt/prism-atlas/) | Switch on a projector and turn two mirrors to unlock each crystal archive | Join two shadows at the seal | Tune the colored lamps for both lenses |
| [Tide Vault](treasure-hunt/tide-vault/) | Read the carved gauge and raise or drain each cistern to access a floating cache | Turn the channel sections to carry water to the gate | Counter the current before bringing the raft ashore |
| [Resonant Ruins](treasure-hunt/resonant-ruins/) | Hear a stone chord and tune a row of bells to its pitches | Tap in time with the gold pulse | Listen to the tone from each plinth |
| [Tilt Relic](treasure-hunt/tilt-relic/) | Tilt a three-dimensional shrine track to roll a relic ball into its socket | Choose the clear rail and set its brake | Slide the marked blocks into the door pattern |
| [Aurora Archive](treasure-hunt/aurora-archive/) | Walk to the right viewing ring or orbit to align a 3D silhouette and open its archive | Navigate around the ice fissure markers | Align the linked ice rings with their markers |
| [Lodestone Mine](treasure-hunt/lodestone-mine/) | Push and pull a metal key across a magnetic rail to unlock a mine vault | Sort the ore by whether a magnet can pull it | Turn the contacts to bridge the live circuit |
| [Gearwood Canopy](treasure-hunt/gearwood-canopy/) | Read spindle marks and physically fit the right gear sizes into a canopy lift | Fit planks to gaps and reinforce the long span | Trim the glider against the wind and reach the ledge |
| [Footprint Tomb](treasure-hunt/footprint-tomb/) | Read engraved coordinates and cross neighboring stone tiles along safe routes | Rotate the three glyphs into their carved sockets | Cross each slab while its spikes retract |


## Limited Edition Sprint Series

[Open the racing brief and desktop or phone controls](racing/)

| Game | Challenge |
| --- | --- |
| [Suzuka Rush](racing/suzuka-pass/) | Draft, pull out, and boost past rivals. |
| [Eau Rouge Attack](racing/spa-attack/) | Beat the blue ghost in two sectors and on total time. |
| [Canyon Air](racing/skyline-stunt/) | Flip over canyon gaps and land on offset bridges. |
| [Impact Arena](racing/ring-drift/) | Wreck rivals and survive a shrinking demolition arena. |
| [Monza Launch](racing/monza-launch/) | Release on green, time clean shifts, and win the sprint. |

## 3D Rhythm Games

[Five English music games](rhythm-3d/) · Starship Overdrive, Blade Symphony, Whale Song, Thunderwake and Midnight Brass.

## Happy New Year

[Five New Year games](happy-new-year/) · Midnight Drop, Shatter the Year, Midnight Parade, Midnight Symphony and Midnight Relay.

## After School Party

[Five English party games](party-games/) · Crown Crash, Snack Rivals, Strike Duel, Wave Clash and Disco Heist.
