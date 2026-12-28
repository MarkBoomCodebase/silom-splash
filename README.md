# Silom Splash

เกมสงกรานต์บนถนนสีลม สร้างด้วย Cocos Creator 3.8.8 และ DragonBones ใช้เครดิตทดลอง มี 243 วิธีชนะและโบนัส Pick Bonus, Free Games และ Hold & Spin

[เล่นเกมบน Cloud](https://silom-splash-demo.jkripper62.workers.dev/?v=sunlight-bedd1aaa) · [ดาวน์โหลดเกมสำหรับเล่นในเครื่อง](https://github.com/MarkBoomCodebase/silom-splash/releases/latest) · [เปิดดูซอร์ส Cocos](studio/previews/silom-creator/)

## เล่นในเครื่อง

ดาวน์โหลดไฟล์ `Silom-Splash-web-mobile.zip` ในหน้า Releases แล้วแตกไฟล์ ติดตั้ง Node.js และเปิด `Play Silom Splash.cmd` บน Windows หรือใช้ `node serve.mjs` จากโฟลเดอร์ที่แตกไฟล์แล้วเปิด URL ที่แสดงในเทอร์มินัล กด Ctrl+C เพื่อหยุดเซิร์ฟเวอร์

## เปิดโปรเจกต์และสร้างเกม

โคลนทั้งรีโพซิทอรี เปิด `studio/previews/silom-creator` ด้วย Cocos Creator 3.8.8 แล้วเลือก `assets/Silom.scene` ไฟล์เกมมีภาพ เสียง ฟอนต์ และโครง DragonBones ที่สร้างไว้แล้ว

สร้างเว็บจากรากรีโพซิทอรีด้วย Node.js บน Windows หากติดตั้ง Creator ไว้นอกตำแหน่งมาตรฐาน ให้กำหนดตัวแปร `COCOS_CREATOR_388` เป็นพาธเต็มไปยัง `CocosCreator.exe`

```powershell
node studio/previews/silom-creator/build.mjs
node studio/previews/silom-creator/serve.mjs
```

บิลด์จะอยู่ใน `studio/previews/silom-creator/build/web-mobile` การสร้างบิลด์จะรวมกติกาและเสียงใหม่อัตโนมัติ แก้กติกาใน `studio/previews/silom` ที่ไฟล์ Odds.mjs, Rules.mjs, BuyRules.mjs และ demo.mjs เพราะระบบสร้าง Rules.ts ใหม่ทุกครั้ง

## ตรวจสอบ

```powershell
node --test studio/previews/silom/ways.test.mjs studio/previews/silom/buy.test.mjs
```

การทดสอบหน้าจอเพิ่มเติมใช้ Chrome และ Playwright หลังสร้างบิลด์แล้วให้รัน `node studio/qa/native.mjs spin` ส่วน `studio/previews/dragonbones-lab` และ `studio/tools/motion-kit` ใช้เตรียมงานภาพและท่าทาง ดูรายละเอียดใน [คู่มือโครงการ](studio/previews/silom-creator/README.md)
