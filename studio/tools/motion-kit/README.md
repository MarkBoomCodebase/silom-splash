# Motion Kit: เครื่องมือขยับตัวละคร DragonBones

## ใช้กับ Silom Splash

สำหรับโปรเจกต์นี้ให้เริ่มที่ [ขั้นตอนสร้างท่าตัวละคร](../../../docs/development.md#asset-workflow) ชุดบน GitHub มีเครื่องมือที่ใช้กับเกม ส่วนตัวอย่างแมว มังกร โปรแกรมพรีวิว และ game-player ที่กล่าวถึงด้านล่างอยู่ในชุด Motion Kit ต้นฉบับ

หลังติดตั้งแพ็กเกจ Python จาก `requirements.txt` และรัน `npm run setup:art` แล้ว ให้ตรวจจากรากรีโพซิทอรีด้วยคำสั่งต่อไปนี้

```sh
python studio/tools/motion-kit/test_motion.py
python studio/previews/silom/cast/bake.py --check
npm run rig:check
```

## เอกสารชุดต้นฉบับ

คำนวณท่าใน Python แล้วเขียนเป็นคีย์ DragonBones 5.5 ธรรมดา เกมเล่นได้โดยไม่ต้องเพิ่มโค้ด (ยกเว้น Clipping) โค้ดเขียนเองทั้งหมด

## เริ่มใช้

    pip install -r requirements.txt
    python test_motion.py                     # ต้องได้ 0 failed
    python examples/cat.py out                # แมว: ยืน และ ดีใจ
    python preview.py out/cat_ske.json samples/cat_tex.json samples/cat_tex.webp idle out/idle.gif

`preview.py` วาดภาพให้ดูโดยไม่ต้องมีเกม ได้ GIF และแผ่นภาพนิ่ง

## บอก GPT แบบนี้ได้เลย

> แตกไฟล์ zip นี้ อ่าน README.md และส่วนหัวของ motion.py ก่อน รัน test_motion.py ให้ผ่าน แล้วรัน examples/cat.py กับ preview.py ดูผล
> จากนั้นทำท่าใหม่ชื่อ "wave" ให้แมวโบกมือ ใช้ samples/cat เป็นตัวละคร เขียนผลลงโฟลเดอร์ out เท่านั้น
> ห้ามเปลี่ยนภาพหรือลายเส้น ห้ามทำจอสั่น เปลี่ยนได้แค่การเคลื่อนไหว ตรวจด้วย clip.check() และส่ง GIF มาให้ดู

## เครื่องมือ

| หมวด | คำสั่ง | DragonBones มีเองไหม |
|---|---|---|
| Mesh / Deform | remesh, deform, turn | มีพื้นฐาน เพิ่มสร้างตาข่ายตามขอบภาพ และหันหน้าแบบมีมิติ |
| Weights | auto_weights, paint, clean, soft | มีพื้นฐาน เพิ่มคำนวณอัตโนมัติ |
| IK | ik, aim, pin | มีพื้นฐาน เพิ่มยืดสุดแบบนุ่มและตรึงเท้า |
| Path | path, swim | มีพื้นฐาน เพิ่มลำตัวยาวเลื้อย มีใกล้ไกล |
| Transform constraint | follow, copy_world | ไม่มี |
| Physics | physics, jiggle | ไม่มี (ของเราคำนวณไว้ล่วงหน้า ไม่ตอบสนองสดในเกม) |
| Clipping | game-player/ClipFrame.ts | ไม่มี (ตัดทั้งตัวละคร เลือกทีละชั้นภาพไม่ได้) |

ตัวอย่าง: `examples/all_tools.py` (ท่าละเครื่องมือ), `examples/cat.py`, `examples/loong.py` (มังกรบินลงเมฆ ท่า swoop)

## ข้อควรรู้

- หน่วยเป็นหน่วยของไฟล์โครง แกน y ชี้ลง มุมเป็นองศา เวลาเป็นเฟรม (30 ต่อวินาที)
- กระดูกท่าตั้งต้นต้องตั้งตรง ไม่หมุน ไม่ย่อขยาย และเรียงแม่ก่อนลูก
- ตัวเล่นรับข้อมูลดัดภาพได้จำกัด (ตำแหน่งเริ่มไม่เกิน 32767) `save` จัดลำดับให้ และหยุดพร้อมบอกเหตุผลถ้ามากเกิน
- นาฬิกาของ DragonBones เดินตามเวลาจริง ถ้าเร่งฉากในโค้ดต้องตั้ง `timeScale` ของตัวละครตาม
- ใช้ `check()` ก่อน `save()` ทุกครั้ง มันจับรอยต่อกระตุก ภาพพับ และภาพยืดเกิน

## โฟลเดอร์ game-player (ใช้เฉพาะเมื่อมีเกม Cocos Creator 3.8 ที่ build แล้ว)

`look.js` เปิดเกมแบบไม่โชว์หน้าจอ `play.js` เล่นไฟล์ท่าในเกม `compare.py` เทียบกับที่คำนวณ `clip_test.js` กับ `clip_check.py` ทดสอบ Clipping
สคริปต์พวกนี้ต้องมี Windows, Node และ Edge และเกมต้องเปิด `window.slot.game` แบบเกมของเรา `clip_test.js` ตั้งที่อยู่ typescript ของ Cocos ด้วยตัวแปร `TS` เกมไม่ได้แถมมาในชุดนี้

`samples/` เป็นตัวละครจริงของเกม ใช้ทดลองเท่านั้น
