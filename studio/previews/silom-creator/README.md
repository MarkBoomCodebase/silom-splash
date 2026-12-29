# Silom Splash · Cocos Creator 3.8.8

[เล่นเดโมบน Cloudflare](https://silom-splash-demo.pulse-arcade.workers.dev/?v=0274ef44) หรือสร้างเกมจาก [รากโปรเจกต์](../../../README.md) ก่อนเปิด **Play Silom Splash.cmd** เซิร์ฟเวอร์ในเครื่องใช้ Node.js และเปิดรับเฉพาะ 127.0.0.1

เกมเป็นเดโมเครดิตทดลอง เริ่มที่ 10,000 เครดิต ค่าหมุน 9 เครดิต กดตัวละครเพื่อฝึกโบนัสโดยไม่กระทบยอดหรือประวัติ BUY BONUS ใช้เครดิตทดลอง 720 หรือ 1,800 เครดิต ไม่มีการชำระเงินหรือแลกเงิน

## ตัวเกม

เปิดโฟลเดอร์นี้ใน Cocos Creator 3.8.8 แล้วเลือก `assets/Silom.scene` ตัวเกมใช้ Cocos Canvas, Sprite, Label, Mask, Graphics, AudioSource และ DragonBones ขนาดออกแบบ 750 × 1334 พิกัดใน Kit วัดจากซ้ายบน จุดวางแต่ละชิ้นอยู่กลางภาพ กล้องอยู่นิ่ง

| ส่วน | ไฟล์ใน assets |
| --- | --- |
| สร้างฉาก กล้อง และนาฬิกา | SilomSplash.ts |
| การหมุน คิวโบนัส การรับยอด และการเปลี่ยนฉาก | Game.ts |
| ตารางจ่าย 243 วิธี ยอดเครดิต และผลลัพธ์ | Rules.ts สร้างจาก Odds.mjs, Rules.mjs, BuyRules.mjs และ demo.mjs ใน ../silom โดย prepare.mjs |
| รีลห้าคอลัมน์ เหรียญเข้าขัน และแถบควบคุม | Reels.ts |
| หน้าช่วยเหลือ เมนู ตัวเลือกหมุน ประวัติ และตัวอย่างรางวัล | Panels.ts |
| การเลือกซื้อ การยืนยันราคารวม และกระดานโบนัส | Bonuses.ts |
| บทนำของแต่ละตัวละครและการรวมพลัง | Story.ts |
| หน้าเริ่ม ป้ายเข้าโบนัส รางวัล และม่านเปลี่ยนฉาก | Shows.ts |
| วาดภาพ รับการแตะ และจัดการอนุภาค | Kit.ts |
| ควบคุมโครง DragonBones ของตัวละคร ปืนฉีดน้ำ และ Festival | SilomCast.ts |
| โหลดคลิปใน Cocos และปรับเสียงแต่ละฉาก | Sound.ts |

## สร้างและตรวจงาน

รัน `node build.mjs` จากโฟลเดอร์นี้ ตัวสคริปต์เรียก prepare.mjs เพื่อรวมกติกาและแพ็กเสียง จากนั้นเปิด Creator ผ่าน `C:\ProgramData\cocos\editors\Creator\3.8.8\CocosCreator.exe` หรือตำแหน่งที่ระบุใน `COCOS_CREATOR_388` ใช้โฟลเดอร์ทำงาน `%TEMP%\SilomSplash-388\project` และเก็บบันทึกใน `%TEMP%\SilomSplash-388\creator-build.log` เมื่อได้รหัสสำเร็จ 36 แล้ว assemble.mjs ตรวจหน้า Cocos และเก็บสำเนาบิลด์ใน `build/web-mobile` เปิดตรวจด้วย `node serve.mjs` ได้

- เผยแพร่เฉพาะไฟล์บิลด์ Creator ที่เพิ่งสร้างจาก `%TEMP%\SilomSplash-388\project\build\web-mobile` รวมไฟล์สัญญาอนุญาต ตรวจว่าหน้ามี GameCanvas เดียวและไม่มี HUD ของเว็บรุ่นเก่า ใช้ Cloudflare Worker ชื่อ silom-splash-demo และส่ง X-Robots-Tag noindex, nofollow, noarchive ร่วมกับ Cache-Control no-cache
- ภาพและข้อมูลโครงทั้งหมดเก็บอยู่ใต้ `assets/resources` แล้ว สคริปต์ artwork.mjs และ festival-rig.mjs ใช้สร้างชิ้นส่วนจากภาพของโครงการตอนแก้งานศิลป์เท่านั้น
- สคริปต์ remix-coins.py ใช้ NumPy และ ffmpeg สร้างเสียงใหม่ใน coin-audio จากเอฟเฟกต์ Magnific เดิม ใช้ไฟล์ที่เตรียมไว้ได้โดยไม่ต้องรันซ้ำ เพลงสี่ฉากอยู่ใน ../silom/audio/bgm
- เปิดลิงก์พร้อม #review-buy, #review-pick, #review-free, #review-hold หรือ #review-super เพื่อตรวจเฉพาะฉาก เริ่มเกมผ่าน START เพื่อเปิดเสียงครบทุกช่วง
- ไฟล์ HTML และ CSS ใน ../silom ใช้เป็นต้นทางสำหรับเตรียมงานภาพ แก้หน้าจอที่ใช้เล่นจริงใน assets ของโปรเจกต์ Cocos นี้

### ทดสอบในเบราว์เซอร์

จากรากโปรเจกต์ที่มีโฟลเดอร์ studio ให้รัน `node studio/qa/native.mjs spin` ในสภาพแวดล้อมที่ Node.js หา Playwright ได้และติดตั้ง Chrome แล้ว เปลี่ยน spin เป็น practice, purchase, menus หรือ stress ได้ ใส่ URL เว็บต่อท้ายเพื่อทดสอบเว็บจริง เมื่อไม่ระบุ URL สคริปต์จะเปิดเซิร์ฟเวอร์ local แล้วปิดเมื่อจบการทดสอบ โหมด stress ใช้ Turbo และเร่งเวลาในฉากเพื่อตรวจยอด 400 รอบ โดยแตะข้ามช่วงโบนัสและรางวัล ส่วนโหมดอื่นใช้การแตะหน้าจอตามจังหวะจริง
