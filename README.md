# Silom Splash

เกมสงกรานต์บนถนนสีลม สร้างด้วย Cocos Creator 3.8.8 และ DragonBones ใช้เครดิตทดลอง มี 243 วิธีชนะและโบนัส Pick Bonus, Free Games และ Hold & Spin

[เล่นเกมบน Cloud](https://silom-splash-demo.jkripper62.workers.dev/?v=sunlight-bedd1aaa) · [ดาวน์โหลดเกมสำหรับเล่นในเครื่อง](https://github.com/MarkBoomCodebase/silom-splash/releases/latest) · [เปิดดูซอร์ส Cocos](studio/previews/silom-creator/)

## พัฒนาต่อด้วย Claude

เปิดรีโพซิทอรีนี้ที่โฟลเดอร์รากเพื่อให้ Claude เห็น [CLAUDE.md](CLAUDE.md) และ [คู่มือนักพัฒนา](docs/development.md) พร้อมกับไฟล์กติกาและโครงตัวละคร ใช้ [ZIP ซอร์สทั้งหมดจาก main](https://github.com/MarkBoomCodebase/silom-splash/archive/refs/heads/main.zip) หรือโคลนด้วย Git

```sh
git clone https://github.com/MarkBoomCodebase/silom-splash.git
cd silom-splash
npm test
```

ใช้ Node.js 22 ขึ้นไป ชุดทดสอบนี้ตรวจวิธีชนะ โบนัส เครดิต กติกาที่สร้างให้ Cocos เสียง และโครง DragonBones ได้ทันที เครื่องที่ไม่มี Cocos ก็ตรวจส่วนนี้ได้

### ความจำและสกิลของโปรเจกต์

อ่าน [ข้อตกลงปัจจุบัน](memory/silom/GAME-MEMORY.md) · [ประวัติการตัดสินใจ](memory/silom/history.md) · [ผลทดสอบและบันทึกการศึกษา](memory/silom/README.md) ไฟล์ที่ใช้ร่วมกันนี้แยกจากประวัติสนทนาส่วนตัว

เปิด Claude Code ที่รากโปรเจกต์ แล้วใช้คำสั่งตามงาน หากใช้ Claude แบบอ่านไฟล์ ให้เปิดคู่มือที่ลิงก์ไว้ในตาราง

| คำสั่ง | ใช้เมื่อ |
| --- | --- |
| [`/silom-splash`](.claude/skills/silom-splash/SKILL.md) | เริ่มงาน อ่านภาพรวม ตรวจสถานะ และระบุจุดที่ต้องแก้ |
| [`/grill-me`](.claude/skills/grill-me/SKILL.md) | ถามเฉพาะเรื่องที่ยังต้องตัดสินใจ พร้อมข้อแนะนำเป็นรอบ |
| [`/chinese-slot-art`](.claude/skills/chinese-slot-art/SKILL.md) | ปรับภาพ ตัวละคร กองทอง ปุ่ม และป้ายรางวัล โดยใช้ภาพจริงของเกมสีลม |
| [`/hold-and-spin-slot`](.claude/skills/hold-and-spin-slot/SKILL.md) | ตรวจ 243 วิธีชนะ โบนัส คิวรางวัล และเครดิต |
| [`/silom-motion`](.claude/skills/silom-motion/SKILL.md) | ปรับ DragonBones, แสง เอฟเฟกต์ ทรานซิชัน เพลง และ SFX |

แบ่งบทบาทเป็น [ผู้ศึกษา](.claude/agents/slot-research.md) [ผู้พัฒนา](.claude/agents/slot-dev.md) และ [ผู้ตรวจอิสระ](.claude/agents/slot-advisor.md) ทั้งสามใช้โมเดลของเซสชันหลัก สกิลสัมภาษณ์ดัดแปลงจากงานของ Matt Pocock พร้อม [MIT License](.claude/skills/grill-me/LICENSE)

ตัวอย่างคำสั่งสำหรับ Claude เมื่อเริ่มงาน

> อ่าน CLAUDE.md และ memory/silom/GAME-MEMORY.md แล้วรัน npm test ก่อนแก้ ตรวจฉากและไฟล์ต้นทางของส่วนที่ต้องแก้ รักษากติกาเดิมและข้อความในเกมเป็นภาษาอังกฤษ เมื่อเสร็จให้สรุปไฟล์ที่เปลี่ยน ผลทดสอบ และส่วนที่ยังไม่ได้ตรวจจากบิลด์จริง

## เล่นในเครื่อง

ดาวน์โหลดไฟล์ `Silom-Splash-web-mobile.zip` ในหน้า Releases แล้วแตกไฟล์ ติดตั้ง Node.js และเปิด `Play Silom Splash.cmd` บน Windows หรือใช้ `node serve.mjs` จากโฟลเดอร์ที่แตกไฟล์แล้วเปิด URL ที่แสดงในเทอร์มินัล กด Ctrl+C เพื่อหยุดเซิร์ฟเวอร์

## เปิดโปรเจกต์และสร้างเกม

โคลนทั้งรีโพซิทอรี เปิด `studio/previews/silom-creator` ด้วย Cocos Creator 3.8.8 แล้วเลือก `assets/Silom.scene` ไฟล์เกมมีภาพ เสียง ฟอนต์ และโครง DragonBones ที่สร้างไว้แล้ว

สร้างเว็บจากรากรีโพซิทอรีด้วย Node.js บน Windows หากติดตั้ง Creator ไว้นอกตำแหน่งมาตรฐาน ให้กำหนดตัวแปร `COCOS_CREATOR_388` เป็นพาธเต็มไปยัง `CocosCreator.exe`

```sh
npm run build
npm start
```

บิลด์จะอยู่ใน `studio/previews/silom-creator/build/web-mobile` การสร้างบิลด์จะรวมกติกาและเสียงใหม่อัตโนมัติ แก้กติกาใน `studio/previews/silom` ที่ไฟล์ Odds.mjs, Rules.mjs, BuyRules.mjs และ demo.mjs เพราะระบบสร้าง Rules.ts ใหม่ทุกครั้ง

## ตรวจเกมในเบราว์เซอร์

หลังสร้างบิลด์แล้ว ให้ติดตั้งเครื่องมือทดสอบที่รากรีโพซิทอรีและใช้ Chrome เพื่อทดสอบการเปิดเกม หมุนรีล แสง และเสียง

```sh
npm ci
npm run qa -- spin
```

เปลี่ยน `spin` เป็น `practice` เพื่อลองโบนัสทั้งสามแบบ หรือ `purchase` เพื่อลองซื้อโบนัสด้วยเครดิตทดลอง ดู [วิธีสร้างภาพและท่าทาง](docs/development.md#asset-workflow) และ [แผนผังไฟล์ Cocos](studio/previews/silom-creator/README.md)

## ไฟล์ประกาศสิทธิ์

เก็บประกาศสิทธิ์ [DragonBones](studio/previews/dragonbones-lab/LICENSE-DragonBones.txt), [Lilita One](studio/previews/dragonbones-lab/LICENSE-LilitaOne.txt) และ [Kanit](studio/previews/dragonbones-lab/LICENSE-Kanit.txt) ไว้กับส่วนที่เกี่ยวข้อง เจ้าของโปรเจกต์ยังไม่ได้กำหนดไลเซนส์รวมสำหรับซอร์สและงานสร้างสรรค์ของเกม
