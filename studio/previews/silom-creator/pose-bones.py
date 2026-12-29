"""Joints for every painted pose, in pixels of assets/resources/art/<pose>.webp.

name  parent  x y (pivot)  x y (tip)  reach. L and R are the viewer's left and
right. A trailing number continues a chain. Eyes and mouths are ellipses:
name  parent  x y  rx ry. pose-rig.py turns the list into skinned meshes.
"""
POSES = {
'pose-mali-act': '''
hip - 230 340 235 300 45
chest hip 245 290 320 205 34
head chest 330 190 315 60 48
arms chest 345 215 455 245 34
bowl arms 480 245 545 260 42
water1 bowl 565 275 635 345 20
water2 water1 635 345 670 440 24
water3 water2 670 440 600 530 22
water4 water3 600 530 460 585 16
hair1 head 250 190 175 205 24
hair2 hair1 175 205 90 235 30
sash1 hip 190 300 115 320 20
sash2 sash1 115 320 50 365 24
tassel1 hip 265 335 275 430 18
shinL hip 150 470 90 490 20
legR hip 225 420 240 640 45
mouth head 337 147 26 18
''',
'pose-mali-big': '''
hip - 400 370 405 320 40
chest hip 405 300 400 210 34
head chest 375 185 345 60 48
armL chest 320 215 235 125 18
foreL armL 235 125 165 65 18
armR chest 440 185 500 105 18
foreR armR 500 105 570 40 18
hair1 head 270 180 215 220 26
hair2 hair1 215 220 180 280 28
sash1 hip 320 345 230 340 24
sash2 sash1 230 340 110 365 30
tassel1 hip 430 335 455 420 18
shinL hip 250 450 180 415 22
legR hip 370 450 330 540 50
footR legR 270 600 215 690 20
eyeL head 332 126 20 18
eyeR head 374 110 18 18
mouth head 370 146 22 16
''',
'pose-mali-close': '''
hip - 260 390 290 350 45
chest hip 310 320 370 250 36
head chest 370 215 345 70 58
armL chest 310 265 350 350 28
foreL armL 355 350 375 460 28
armR chest 470 230 580 265 24
foreR armR 590 265 640 340 26
bowl chest 500 330 510 480 80
water1 bowl 540 420 590 500 45
water2 water1 590 500 560 600 48
water3 water2 560 600 500 690 34
hair1 head 270 180 200 190 30
hair2 hair1 200 190 110 200 40
sash1 hip 230 340 140 340 22
sash2 sash1 140 340 35 370 32
tassel1 hip 300 390 290 465 20
shinL hip 130 460 55 490 20
legR hip 220 470 200 570 50
footR legR 150 570 45 670 18
eyeL head 332 176 24 22
eyeR head 395 150 22 22
mouth head 383 203 28 20
''',
'pose-mali-dance': '''
hip - 400 350 400 310 40
chest hip 395 290 380 200 34
head chest 360 175 335 60 46
armL chest 315 215 240 280 18
foreL armL 215 310 130 320 18
armR chest 455 175 510 145 18
foreR armR 512 140 450 50 18
hair1 head 270 180 240 240 26
hair2 hair1 240 240 270 310 28
sash1 hip 310 355 210 375 22
sash2 sash1 210 375 150 460 32
drape1 hip 450 325 540 315 20
drape2 drape1 540 315 600 390 28
tassel1 hip 435 335 438 420 18
legL hip 360 450 290 580 45
footL legL 270 600 230 680 18
legR hip 400 460 380 600 40
eyeL head 338 116 17 16
eyeR head 370 98 16 16
mouth head 366 133 20 14
''',
'pose-mali-nice': '''
hip - 430 340 430 310 36
chest hip 425 290 410 200 32
head chest 400 160 370 50 46
armL chest 340 230 365 270 18
foreL armL 360 270 375 170 18
armR chest 490 190 510 245 18
foreR armR 510 245 465 140 18
hair1 head 330 170 290 220 28
hair2 hair1 290 220 300 290 30
sash1 hip 370 345 290 340 20
sash2 sash1 290 340 220 370 24
drape1 hip 340 360 260 430 14
tassel1 hip 455 330 460 410 18
shinL hip 350 470 270 480 22
legR hip 410 440 400 560 40
footR legR 385 570 375 690 20
eyeL head 377 116 18 17
eyeR head 414 97 17 17
mouth head 411 130 20 15
''',
'pose-mali-run': '''
hip - 410 380 420 350 45
chest hip 430 320 440 240 34
head chest 460 195 430 80 50
armL chest 370 260 280 290 20
foreL armL 270 295 130 320 18
armR chest 520 250 590 215 18
foreR armR 590 210 620 110 18
bowl foreR 640 115 640 60 34
water1 bowl 590 60 480 40 16
water2 water1 480 40 350 40 16
water3 water2 350 40 180 95 18
hair1 head 340 180 250 180 28
hair2 hair1 250 180 140 220 36
sash1 hip 330 350 210 370 22
sash2 sash1 210 370 40 350 26
drape1 hip 330 400 200 450 22
drape2 drape1 200 450 60 460 28
tassel1 hip 435 385 400 460 24
legL hip 350 480 240 530 50
footL legL 200 555 50 600 20
legR hip 470 450 530 510 45
footR legR 540 520 660 680 26
eyeL head 450 156 17 16
eyeR head 490 142 14 15
mouth head 482 183 20 15
''',
'pose-mali-super': '''
hip - 420 360 420 320 40
chest hip 350 260 345 210 34
head chest 325 170 290 50 48
arms chest 350 250 470 285 26
bowl arms 500 270 480 150 80
hair1 head 240 170 180 200 28
hair2 hair1 180 200 150 260 38
sash1 hip 330 365 230 350 24
sash2 sash1 230 350 130 330 34
tassel1 hip 430 335 445 420 22
shinL hip 280 450 190 435 24
legR hip 380 450 300 570 50
footR legR 270 590 215 690 20
eyeL head 303 134 19 18
eyeR head 341 115 17 17
mouth head 340 150 22 15
''',
'pose-chang-act': '''
hip - 380 520 380 470 60
ring - 380 640 380 600 60
chest hip 390 440 390 370 50
head chest 390 310 370 180 85
trunk1 head 420 210 490 210 30
trunk2 trunk1 490 210 515 110 26
water1 trunk2 512 95 430 45 20
water2 water1 430 45 270 45 22
water3 water2 270 45 60 130 32
earL head 280 210 190 270 45
earR head 520 210 560 240 34
armL chest 260 350 180 320 30
foreL armL 180 320 100 285 34
armR chest 470 370 540 400 30
foreR armR 545 405 630 440 26
legL hip 270 500 210 480 40
footL legL 200 490 130 470 45
legR hip 460 520 480 550 34
footR legR 470 560 445 625 45
tassel1 hip 370 500 355 600 24
eyeL head 330 215 28 26
eyeR head 434 188 24 24
mouth head 408 285 30 34
''',
'pose-chang-big': '''
hip - 390 550 390 520 60
chest hip 390 480 390 400 55
head chest 350 360 330 220 85
trunk1 head 350 270 420 260 30
trunk2 trunk1 430 260 435 160 26
water1 trunk2 437 145 370 65 20
water2 water1 370 65 260 110 24
spray1 trunk2 440 145 500 55 20
spray2 spray1 500 55 610 105 24
earL head 230 280 140 300 45
earR head 450 260 500 230 34
armL chest 270 400 190 380 32
foreL armL 185 375 125 350 36
armR chest 460 390 520 340 28
foreR armR 520 335 575 295 30
sash1 hip 440 540 540 490 22
sash2 sash1 540 490 625 490 20
drape1 hip 440 555 570 565 20
tassel1 hip 380 560 315 660 30
legL hip 310 580 200 600 45
footL legL 190 610 140 620 36
legR hip 430 640 500 650 45
footR legR 510 650 555 640 36
eyeL head 292 270 26 26
eyeR head 383 240 22 24
mouth head 360 338 28 26
''',
'pose-chang-close': '''
hip - 450 420 440 440 45
chest hip 380 480 340 500 55
head chest 300 430 260 280 110
trunk1 head 260 370 130 370 45
trunk2 trunk1 120 350 70 220 28
water1 trunk2 70 200 95 115 18
water2 water1 95 115 190 100 26
earL head 120 350 50 390 40
earR head 390 310 450 290 55
armL chest 220 500 170 520 34
foreL armL 165 530 70 560 45
armR chest 420 460 470 510 45
foreR armR 480 520 560 560 55
legL hip 480 260 500 170 45
footL legL 510 130 540 80 30
legR hip 550 290 620 240 40
footR legR 640 230 690 190 28
sash1 hip 540 360 600 310 24
sash2 sash1 600 310 680 320 24
drape1 hip 550 370 660 390 20
tassel1 hip 550 370 590 440 24
wave1 - 200 620 350 670 45
wave2 wave1 350 670 540 650 40
wave3 wave2 540 650 680 520 40
eyeL head 206 338 30 28
eyeR head 326 305 30 30
mouth head 285 435 32 30
''',
'pose-chang-dance': '''
hip - 330 480 330 440 55
chest hip 330 410 320 340 55
head chest 290 280 260 130 85
trunk1 head 320 165 410 160 30
trunk2 trunk1 410 160 495 85 24
water1 trunk2 500 80 560 45 18
water2 water1 560 45 640 80 30
earL head 190 190 100 240 45
earR head 390 130 430 140 40
garland1 chest 400 300 520 320 28
armL chest 230 350 170 390 32
foreL armL 160 400 80 440 28
armR chest 390 270 460 240 28
foreR armR 470 235 530 170 30
sash1 hip 400 460 490 540 34
sash2 sash1 490 540 570 510 28
tassel1 hip 350 490 335 570 28
legL hip 280 520 270 610 50
legR hip 420 420 520 420 45
footR legR 560 420 630 380 38
eyeL head 242 172 25 24
eyeR head 341 128 18 21
mouth head 325 235 26 26
''',
'pose-chang-nice': '''
hip - 400 530 400 490 60
chest hip 400 430 400 360 55
head chest 390 300 370 130 85
trunk1 head 400 190 470 180 30
trunk2 trunk1 480 180 530 90 28
trunk3 trunk2 530 80 450 40 24
earL head 240 190 140 230 50
earR head 520 190 600 180 45
armL chest 270 350 230 340 34
foreL armL 230 340 265 260 32
armR chest 510 350 550 340 34
foreR armR 550 340 490 255 32
sash1 hip 460 490 480 580 34
sash2 hip 510 510 580 500 20
tassel1 hip 390 520 380 600 28
legL hip 310 570 270 590 50
footL legL 250 610 200 630 34
legR hip 420 600 415 690 50
eyeL head 325 187 26 27
eyeR head 432 158 20 24
mouth head 388 265 28 30
''',
'pose-chang-run': '''
hip - 310 560 320 530 55
chest hip 350 490 370 440 50
head chest 420 390 430 270 75
trunk1 head 480 340 560 340 28
trunk2 trunk1 570 335 625 270 24
water1 trunk2 635 265 680 230 20
water2 water1 680 230 580 195 24
earL head 330 330 200 330 50
armL chest 270 430 200 415 28
foreL armL 190 415 125 400 30
armR chest 480 450 540 445 28
foreR armR 550 445 630 425 30
sash1 hip 290 510 180 500 24
sash2 sash1 180 500 60 460 26
drape1 hip 290 540 130 545 18
tassel1 hip 290 560 230 620 26
legL hip 230 600 160 600 45
footL legL 150 600 80 615 28
legR hip 370 600 430 630 50
footR legR 470 640 530 640 40
eyeL head 424 331 25 25
eyeR head 512 311 13 20
mouth head 467 402 24 26
''',
'pose-chang-super': '''
hip - 400 470 400 440 50
wave1 - 400 640 300 640 60
wave2 wave1 250 620 100 520 50
wave3 wave2 90 500 110 390 45
wave4 wave1 450 640 650 580 50
chest hip 400 400 400 340 50
head chest 390 290 390 180 70
trunk1 head 400 210 470 215 26
trunk2 trunk1 480 210 535 130 22
water1 trunk2 545 120 550 60 18
water2 water1 550 60 470 40 22
water3 water2 470 40 370 65 22
earL head 290 220 220 230 40
earR head 490 190 530 180 34
armL chest 310 330 230 330 24
foreL armL 210 320 150 295 28
armR chest 470 320 540 300 24
foreR armR 550 295 620 255 28
sash1 hip 450 430 560 385 26
sash2 sash1 560 385 650 390 28
tassel1 hip 430 450 400 530 24
legL hip 330 470 250 470 40
legR hip 460 490 490 580 40
eyeL head 362 208 22 21
eyeR head 446 185 18 19
mouth head 424 267 26 26
''',
'pose-ton-act': '''
hip - 270 520 270 480 70
chest hip 260 420 240 300 80
head chest 250 220 230 90 75
arms chest 170 300 330 300 45
gun arms 340 280 480 170 45
water1 gun 510 165 600 125 22
water2 water1 600 125 700 135 30
watch arms 400 330 460 330 45
sash1 hip 210 510 180 620 30
legL hip 200 590 160 670 50
footL legL 90 600 45 660 36
legR hip 380 480 490 450 55
footR legR 500 580 540 680 50
mouth head 287 182 30 22
''',
'pose-ton-big': '''
hip - 370 510 370 470 65
chest hip 360 420 360 320 70
head chest 370 270 360 160 75
armL chest 240 310 180 280 36
foreL armL 170 270 160 200 32
gun foreL 155 190 260 80 45
water1 gun 290 75 400 45 20
water2 water1 400 45 530 60 34
armR chest 490 300 540 250 38
foreR armR 545 230 520 130 38
sash1 hip 250 460 170 420 24
sash2 sash1 170 420 95 420 24
drape1 hip 240 485 120 480 18
legL hip 290 560 200 590 50
footL legL 170 580 115 620 34
legR hip 480 490 550 480 55
footR legR 550 530 590 620 50
mouth head 387 233 30 24
''',
'pose-ton-close': '''
hip - 350 520 350 480 60
chest hip 360 420 360 320 70
head chest 360 270 340 130 90
armL chest 260 310 200 310 40
gunL armL 150 290 110 160 70
armR chest 470 300 520 310 34
gunR armR 570 290 610 160 70
pendant chest 440 320 465 380 26
sash1 hip 210 430 80 440 34
legL hip 270 520 200 540 60
footL legL 180 590 150 660 45
legR hip 430 540 500 560 45
footR legR 520 580 555 630 34
mouth head 382 212 44 30
''',
'pose-ton-dance': '''
hip - 350 480 350 440 60
chest hip 330 390 320 280 75
head chest 330 210 310 90 75
armL chest 210 290 130 290 42
foreL armL 125 260 130 150 36
armR chest 470 230 540 230 40
foreR armR 550 200 510 80 36
pendant chest 440 240 475 290 24
sash1 hip 230 430 110 430 26
sash2 hip 230 460 160 510 24
legL hip 270 510 260 640 50
footL legL 265 660 260 690 34
legR hip 430 440 530 440 45
footR legR 540 520 600 500 36
mouth head 337 160 32 24
''',
'pose-ton-nice': '''
hip - 340 500 340 460 65
chest hip 330 410 320 290 75
head chest 320 220 290 80 72
armL chest 190 290 110 270 38
foreL armL 110 250 215 160 34
armR chest 440 240 520 210 38
foreR armR 540 190 670 110 36
pendant chest 330 270 365 340 26
sash1 hip 260 480 200 550 28
legL hip 260 530 140 570 50
footL legL 120 640 75 690 34
legR hip 430 530 480 580 50
footR legR 470 650 510 690 38
mouth head 335 178 30 24
''',
'pose-ton-run': '''
hip - 300 550 310 520 60
chest hip 330 460 340 370 65
head chest 390 310 360 190 70
armL chest 230 290 130 270 34
foreL armL 100 290 95 380 32
armR chest 440 380 500 410 34
foreR armR 520 400 560 370 32
gun foreR 560 350 620 280 55
pendant chest 380 370 430 440 26
sash1 hip 220 480 120 450 24
sash2 sash1 120 450 40 450 24
drape1 hip 210 520 90 525 20
legL hip 230 600 150 620 50
footL legL 100 590 40 640 34
legR hip 380 580 480 620 50
footR legR 500 640 590 620 45
mouth head 398 273 28 24
''',
'pose-ton-super': '''
hip - 370 480 370 440 60
chest hip 350 380 340 290 65
head chest 350 220 340 120 65
armL chest 240 280 180 280 32
foreL armL 170 260 175 200 30
gunL foreL 175 190 200 130 36
water1 gunL 175 105 120 50 24
water2 water1 120 50 40 90 30
armR chest 470 310 530 300 30
foreR armR 545 280 540 220 30
gunR foreR 530 200 540 145 36
spray1 gunR 555 125 590 50 24
spray2 spray1 590 50 680 90 30
pendant chest 390 270 410 325 22
sash1 hip 320 450 290 520 26
legL hip 300 510 220 580 40
footL legL 190 640 170 690 34
legR hip 430 500 460 600 45
footR legR 440 650 510 680 34
mouth head 366 197 28 20
''',
'trio-mega': '''
hip - 480 500 480 470 60
wave1 - 200 650 100 560 34
wave2 - 700 650 860 600 40
malihip hip 230 400 240 360 40
malichest malihip 245 340 240 260 30
malihead malichest 230 205 200 100 48
malihair1 malihead 150 250 110 330 26
malihair2 malihair1 110 330 90 380 24
maliarmL malichest 190 310 130 320 20
malibowl maliarmL 90 300 75 240 40
maliarmR malichest 300 220 325 140 20
malicup maliarmR 335 100 320 85 34
maliwater1 malicup 290 65 200 35 20
maliwater2 maliwater1 200 35 90 40 22
malisash1 malihip 180 390 80 460 28
malilegL malihip 150 500 90 550 24
malilegR malihip 230 500 160 680 36
changhip hip 500 510 500 480 50
changchest changhip 490 420 490 380 45
changhead changchest 480 350 460 250 62
changtrunk1 changhead 490 290 550 280 24
changtrunk2 changtrunk1 560 280 575 220 22
changwater1 changtrunk2 580 205 540 110 20
changwater2 changwater1 540 110 440 110 26
changearL changhead 390 290 340 310 34
changearR changhead 590 270 610 260 26
changarmL changchest 410 400 360 390 26
changforeL changarmL 345 385 310 365 28
changarmR changchest 570 370 620 340 26
changtassel1 changhip 500 510 460 570 28
changlegL changhip 420 540 360 580 40
changlegR changhip 460 600 435 660 34
tonhip hip 790 430 790 400 45
tonchest tonhip 780 360 770 290 50
tonhead tonchest 780 230 770 140 52
tonarmL tonchest 680 260 640 230 28
tonforeL tonarmL 640 210 650 150 26
tongun tonforeL 655 130 740 60 40
tonwater1 tongun 765 55 820 40 18
tonwater2 tonwater1 820 40 900 50 24
tonarmR tonchest 850 270 910 240 28
tonforeR tonarmR 915 220 880 130 30
tonsash1 tonhip 730 430 680 480 26
tonlegL tonhip 700 480 650 560 36
tonfootL tonlegL 640 600 610 670 28
tonlegR tonhip 850 440 890 480 40
tonfootR tonlegR 860 530 830 590 34
malieyeL malihead 179 184 18 17
malieyeR malihead 226 166 16 17
malimouth malihead 215 200 22 16
changeyeL changhead 439 284 21 21
changeyeR changhead 515 263 16 18
changmouth changhead 492 335 24 24
tonmouth tonhead 788 210 26 20
''',
'trio-story': '''
hip - 480 560 480 520 60
hands - 480 470 480 470 60
malihip hip 220 480 240 440 45
malichest malihip 250 380 270 310 36
malihead malichest 290 240 260 90 62
malihair1 malihead 190 240 140 280 28
malihair2 malihair1 140 280 70 340 34
maliarm malichest 270 350 380 430 26
malisash1 malihip 170 420 90 430 28
malisash2 malisash1 90 430 30 520 28
malitassel1 malihip 245 445 215 540 24
malileg malihip 170 550 120 640 50
changchest hip 480 340 480 280 45
changhead changchest 490 230 480 110 68
changtrunk1 changhead 500 150 570 150 24
changtrunk2 changtrunk1 580 140 590 50 20
changear changhead 390 150 375 190 24
changarm changchest 420 320 460 400 34
changtassel1 hip 490 520 480 600 34
tonhip hip 800 480 800 440 60
tonchest tonhip 770 380 760 300 65
tonhead tonchest 720 220 690 110 72
tonarm tonchest 640 340 560 420 36
tonarmR tonchest 880 250 910 310 26
tonpendant tonchest 760 280 818 340 22
tonlegL tonhip 700 560 660 660 45
tonlegR tonhip 860 560 870 660 45
malieyeL malihead 268 193 21 20
malieyeR malihead 326 166 18 19
malimouth malihead 322 224 24 18
changeyeL changhead 449 143 22 22
changeyeR changhead 546 113 15 19
changmouth changhead 525 206 26 26
tonmouth tonhead 700 205 38 28
''',
'trio-super': '''
bowl - 480 640 480 560 110
wave1 bowl 480 480 300 480 24
wave2 wave1 200 470 60 430 30
wave3 bowl 650 480 780 470 24
wave4 wave3 780 470 910 430 30
malichest bowl 260 440 270 350 34
malihead malichest 260 270 230 120 58
malihair1 malihead 160 290 90 350 34
maliarm malichest 180 320 120 240 22
malifore maliarm 105 210 60 110 24
changchest bowl 500 450 500 380 45
changhead changchest 480 320 470 210 64
changtrunk1 changhead 490 250 560 240 24
changtrunk2 changtrunk1 570 230 595 160 20
changwater1 changtrunk2 600 145 550 70 20
changwater2 changwater1 550 70 420 70 28
changearL changhead 390 260 330 270 34
changearR changhead 600 230 630 230 28
changarmL changchest 410 340 330 330 28
changarmR changchest 590 340 650 310 24
tonchest bowl 740 440 740 340 60
tonhead tonchest 730 280 720 150 66
tonarm tonchest 830 330 900 270 30
tonfore tonarm 910 240 860 120 34
tonpendant tonchest 720 310 765 390 24
malieyeL malihead 243 222 18 17
malieyeR malihead 295 199 16 17
malimouth malihead 288 244 22 16
changeyeL changhead 442 230 20 19
changeyeR changhead 531 207 14 16
changmouth changhead 502 285 26 24
tonmouth tonhead 745 246 32 26
''',
'spirit': '''
hip - 440 500 560 440 90
chest hip 600 480 740 450 80
head chest 770 400 780 280 100
trunk1 head 880 300 1000 300 45
trunk2 trunk1 1020 300 1060 220 34
trunk3 trunk2 1060 210 1018 125 28
water1 trunk3 1015 110 940 65 20
water2 water1 940 65 740 95 30
earL head 650 290 380 230 90
earR head 890 210 950 200 40
wave1 hip 390 345 290 370 24
wave2 wave1 280 370 150 290 30
wave3 wave2 150 290 40 330 34
armL chest 610 560 700 610 70
footL armL 690 620 720 700 80
armR chest 890 520 950 520 60
footR armR 960 530 1030 570 70
legL hip 380 480 280 490 50
shinL legL 260 490 180 520 40
legR hip 430 580 350 600 40
shinR legR 330 600 290 640 40
garland1 chest 480 430 470 530 30
pendant1 chest 800 540 810 600 24
eyeL head 768 272 34 34
eyeR head 888 262 20 26
mouth head 808 390 32 45
''',
'tuktuk': '''
cart - 480 470 480 400 130
wheelL - 240 560 240 560 60
wheelR - 870 560 870 560 60
malichest cart 300 320 295 260 34
malihead malichest 290 215 260 90 50
malihair1 malihead 190 250 140 300 30
maliarm malichest 260 250 180 210 18
malibowl maliarm 140 210 120 190 34
maliwater1 malibowl 120 160 70 125 20
maliwater2 maliwater1 70 125 20 160 20
changchest cart 480 320 480 270 40
changhead changchest 460 210 440 110 60
changtrunk1 changhead 470 150 520 145 20
changtrunk2 changtrunk1 525 140 535 95 16
changwater1 changtrunk2 540 80 600 30 20
changwater2 changwater1 600 30 770 50 34
changarm changchest 420 250 370 215 24
changear changhead 390 160 355 160 20
tonchest cart 620 350 625 280 50
tonhead tonchest 640 230 620 120 58
tonarm tonchest 570 280 650 330 26
malieyeL malihead 272 173 17 16
malieyeR malihead 309 154 15 16
malimouth malihead 311 186 20 14
changeyeL changhead 425 148 18 17
changeyeR changhead 488 132 13 16
changmouth changhead 471 192 22 20
tonmouth tonhead 662 205 26 20
''',
}
# Lines that weights may not cross, where a limb passes close to another part.
CUTS = {
'pose-chang-close': [[(625, 470), (642, 530), (642, 620), (590, 648), (500, 642), (420, 590)]],
'spirit': [[(680, 130), (780, 105), (900, 135), (1000, 150)], [(1010, 420), (900, 420), (880, 470)], [(640, 330), (560, 425), (470, 400), (400, 345)]],
'pose-mali-big': [[(205, 150), (300, 230)]],
'pose-mali-dance': [[(300, 250), (330, 285), (300, 320), (240, 310)], [(400, 100), (450, 150)]],
'pose-chang-nice': [[(210, 280), (300, 300)], [(470, 300), (570, 290)]],
'pose-ton-big': [[(255, 150), (290, 260)], [(470, 150), (480, 250)], [(300, 92), (360, 90), (450, 98), (485, 86), (565, 90)]],
'pose-ton-close': [[(215, 100), (225, 235), (300, 290)], [(490, 120), (485, 215)]],
'pose-ton-dance': [[(195, 60), (220, 215)], [(420, 90), (425, 190)]],
'pose-ton-act': [[(290, 260), (310, 200), (360, 165)], [(110, 385), (300, 380), (400, 385), (480, 385)]],
'pose-mali-super': [[(395, 60), (385, 170)]],
'pose-chang-act': [[(80, 400), (200, 390)], [(490, 440), (600, 470)], [(180, 118), (260, 92), (300, 82), (340, 92), (430, 76), (485, 98)]],
'pose-mali-run': [[(250, 112), (300, 85), (345, 62), (390, 39), (440, 37), (500, 52), (565, 80)], [(90, 346), (180, 366), (240, 346), (340, 336)]],
'pose-chang-run': [[(80, 446), (150, 456), (235, 470)]],
'pose-chang-super': [[(300, 100), (345, 90), (440, 88), (505, 106)], [(120, 350), (235, 372)]],
}
