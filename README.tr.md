<p align="center"><img src="docs/banner.png" width="100%" alt="Pixel Brawl: gece ormanında saldıran slime, samuray, okçu, büyücü, şövalye ve iskelet"></p>

<p align="center"><b>Dövüşçünü tarif et. Bütün kareleri, silahları ve oyun dosyalarını al.</b><br>Dövüşe hazır piksel karakterler yapan bir yapay zekâ skill'i. &nbsp;·&nbsp; <a href="README.md">English</a></p>

```bash
npx skills add lasombraz/pixel-brawl
```

<p align="center"><img src="docs/demo.gif" width="100%" alt="Bir istek yazılıyor. Gri duruş figürleri çıkıyor, samuraya boyanıyor, silah ve efekt alıyor."></p>

## Şunu de, bunu al

> *"Siyah topuzlu, beyaz alın bantlı, kızıl kimonolu, lacivert hakamalı genç bir samuray."*

<p align="center"><img src="docs/ronin.png" width="880" alt="Samuray koşuyor, kılıç savuruyor, ok atıyor ve asayla büyü yapıyor"></p>

Bu tek bir karakter: on hareketi ve üç silahı var. Görsel modelinden on resim istedi, Aralık 2026'da yaklaşık 0,65 dolar tuttu.

Görsel modelin yok mu? Skill, karakterleri **yalnızca kodla ve ücretsiz** de çizer:

| | | | |
|:-:|:-:|:-:|:-:|
| <img src="docs/wish-ninja.png" width="185" alt="Ninja"> | <img src="docs/wish-frost.png" width="185" alt="Buz büyücüsü"> | <img src="docs/wish-guard.png" width="185" alt="Altın muhafız"> | <img src="docs/wish-lava.png" width="185" alt="Lav slime'ı"> |
| *"Lacivert giyimli, kırmızı atkılı, kılıçlı bir ninja"* | *"Açık mavi cübbeli bir buz büyücüsü"* | *"Kırmızı sorguçlu, baltalı altın bir şövalye"* | *"Büyük bir lav slime'ı"* |

## On hareket

| Bekleme | Koşma | Zıplama | Savurma | Ok atma |
|:-:|:-:|:-:|:-:|:-:|
| <img src="docs/move-idle.png" width="160" alt="Bekleme"> | <img src="docs/move-run.png" width="160" alt="Koşma"> | <img src="docs/move-jump.png" width="160" alt="Zıplama"> | <img src="docs/move-slash.png" width="160" alt="Savurma"> | <img src="docs/move-shoot.png" width="160" alt="Ok atma"> |
| **Büyü** | **Blok** | **Yuvarlanma** | **Hasar alma** | **Ölme** |
| <img src="docs/move-cast.png" width="160" alt="Büyü"> | <img src="docs/move-block.png" width="160" alt="Blok"> | <img src="docs/move-roll.png" width="160" alt="Yuvarlanma"> | <img src="docs/move-hurt.png" width="160" alt="Hasar alma"> | <img src="docs/move-die.png" width="160" alt="Ölme"> |

Slime'ların kendine özgü beş hareketi var: bekleme, ilerleme, ısırma, hasar alma ve ölme.

## Silahı değiştir, karakter aynı kalsın

<p align="center"><img src="docs/weapons.png" width="880" alt="Aynı kahraman kılıç, balta, yay ve asayla"></p>

Vücut, silah ve efekt aynı düzende ayrı sayfalardır. Tek sayfayı değiştirince kahramanın eline başka bir silah gelir.

<p align="center"><img src="docs/layers.png" width="880" alt="Vücut, kılıç, efekt ve üçü bir arada"></p>

## Boyama nasıl çalışıyor

Görsel modeli tek başına bırakılınca boy, duruş ve yüz kareden kareye değişir. Burada duruşlara skill karar verir, model yalnızca boyar.

<p align="center"><img src="docs/painted.png" width="880" alt="Üstte gri duruş figürleri, altta aynı duruşlarda boyanmış samuray"></p>

1. **Duruş kartları.** Kod her karede gri bir figür çizer.
2. **Boyama.** Resim düzenleyebilen bir model, karakterini kartların üstüne boyar.
3. **Temizlik.** Kod piksel ızgarasını bulur, arka planı siler, her figürü duruşuna oturtur ve bütün karelere tek renk paleti verir.
4. **Kontrol.** Yanlış duruş, arka plan ya da resim boyutu, kartı ve karesiyle bildirilir. Yalnızca o kartı yeniden boyarsın.
5. **Silah ve efekt.** Kod bunları her karede doğru ele yerleştirir.

Samurayın kartları, tarifleri ve bitmiş sayfaları [`examples`](examples) klasöründe.

## Kurulum

Node 18 veya üstü gerekir. Kurulacak paket yok. Claude Code, Cursor ve diğer araçlar için tek komut yeter:

```bash
npx skills add lasombraz/pixel-brawl
```

Sonra şöyle iste:

> pixel-brawl kullan. Lacivert kapüşonlu, kırmızı atkılı, yaylı bir ninja yap, Godot için.

İstersen bu klasörü aracının skill klasörüne kendin de kopyalayabilirsin. Claude Code için bu `~/.claude/skills/pixel-brawl` klasörüdür.

Boyanmış karakterler için aracının bir görsel modeline de erişmesi gerekir. Skill ona önce fiyatı söylemesini ve onayını beklemesini söyler.

Yapay zekâ aracı olmadan kullanmak için depoyu indirip şunları çalıştır:

```bash
# kodla çizim
node src/cli.mjs new ninja --from archer
node src/cli.mjs build ninja.json --out art

# modelle boyama
node src/cli.mjs paint ninja.json --look "a ninja with a dark blue hood and a red scarf"
node src/cli.mjs collect ninja-paint --out art
```

## Projene ne geliyor

| | |
|---|---|
| **Godot 4** | vücut, silah ve efektler için `SpriteFrames` dosyaları |
| **Phaser 3** | tek atlas ve bütün animasyonlar |
| **Diğerleri** | PNG sayfaları; kare süreleri, hasar kareleri, el ve silah ucu konumlarını içeren JSON |
| **Bakmak için** | hareketli önizleme, ayrı resim olarak ok ve büyü topu |

Bütün alanlar ve dosyalar [SKILL.md](SKILL.md) içinde anlatılıyor (İngilizce).

## Durum

Sürüm 0.1. Boyama, Nano Banana 3 ile tek karakterde denendi. Fotoğraftan karakter yapma henüz denenmedi. Phaser dosyaları Phaser 3.90 ile denendi. Godot dosyaları henüz Godot'ta açılmadı. Yalnızca yandan görünüm var.

## Lisans

Kod [MIT lisanslı](LICENSE). Örnek resimler [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/deed.tr) ile her kullanıma açık. Kendi boyattığın karakterlerde görsel modelinin koşulları da geçerlidir.
