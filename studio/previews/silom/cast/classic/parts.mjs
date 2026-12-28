// Sprite masks overlap at the joints. The colored inner caps are drawn
// behind the cutouts so a pivot never exposes a hole in the character.
function glint(part,n,parent,x,y,r) {
  part(n,parent,x,y,null,({path,b,radial})=>{
    b.translate(x,y)
    b.scale(r/25,r/25)
    b.fillStyle=radial(0,0,38,'#fff','#fff48bb0','#ffb81000')
    b.fillRect(-38,-38,76,76)
    path('M0-29Q3-2 25 0Q2 3 0 29Q-3 3 -24 0Q-3-3 0-29','#fffdeb')
  },0)
}
function eyes(part,elephant) {
  const lids = elephant?[
    [913,273,-.05,51,54,'#ffc024','#ffe47c','#ffa614'],
    [1113,260,-.12,43,49,'#ffc422','#ffe37b','#ffab18']
  ]:[
    [296,306,-.105,51,38,'#f89261','#ffe2bd','#f7a06c'],
    [449,278,-.34,51,41,'#f98b5f','#ffdbb2','#f89a69']
  ]
  lids.forEach(([x,y,rot,w,h,top,middle,bottom],i)=>{
    part(i?'LidR':'LidL','Head',x,y,null,({b,path,grad})=>{
      b.translate(x,y);b.rotate(rot);b.scale(w/50,h/40)
      const skin=grad(0,-42,0,42,top,middle,bottom)
      path('M-55 -4 Q-50-53 0-44 Q54-49 55-9 Q60 32 34 37 Q-1 47 -34 37 Q-57 33 -55-4Z',skin)
      if(i)b.scale(-1,1)
      path('M-49 12 Q-10-27 39 11Q3-6 -33 13 Q-48 19 -59 5 Q-54 8 -49 7L-57 -3Z','#411608','#341107',1)
      path('M-34 14 Q1 2 30 14',null,'#fff1cf',3)
    },0)
  })
}
function water(part,n,parent,x,y,r) {
  part(n,parent,x,y,null,({b,path,radial})=>{
    b.translate(x,y);b.scale(r/13,r/13)
    path('M0-17 C-4-7 -12-2 -12 6 A12 12 0 0 0 12 6 Q12 0 0-17Z',radial(-4,2,18,'#efffff','#42e3ff','#008beb','#0250ba'),'#d9ffff',2)
    path('M-7 7Q-9 4 -4 0',null,'#fff',3)
    path('M0 14 Q7 13 8 9',null,'#7effff',2.5)
  },0)
}
function spray(part,p,x,y,angle) {
  part('Stream',p,x,y,null,({b,path,grad})=>{
    b.translate(x,y);b.rotate(angle)
    path('M-1-5 Q36-15 58-8 Q85-6 89-21 Q89-2 80-1 Q93-4 100 6 Q87 0 77 7 Q90 11 82 27 Q76 11 61 9 Q30 0-1 5Z',
      grad(0,-12,0,15,'#edffff','#4cfaff','#04a6ff','#0053ca'),'#e3ffff',2)
    path('M0-2Q25-10 64-4',null,'#fff',3)
  },0)
  for(let k=0;k<5;k++)water(part,'Droplet'+k,p,x,y,6+k%3*3)
}
function mali({part,bone}) {
  bone('Torso','Root',341,744)
  bone('Neck','Torso',359,472)
  part('HairShade','Neck',338,348,null,({path,grad})=>{
    path('M123 297 Q36 489 119 676 L269 556 409 511 549 508 Q606 450 470 290Z',grad(128,500,542,435,'#37170f','#1d0c10','#331410'))
  })
  part('HairL','Neck',192,332,'M212 312 Q143 332 83 388L-2 450V792H187L225 557L318 442Z')
  part('HairR','Neck',490,314,'M451 322 L525 267L646 362V536L552 535L480 494Z')
  part('Shirt','Torso',342,677,'M100 605L178 486L302 449L324 437L441 439L510 468L575 469L638 610L619 657L552 726L566 799H180L218 694L131 645Z',({path,grad,trim})=>{
    trim('M295 399L467 395L448 443Q393 479 317 448Z')
    trim('M108 615Q201 650 237 675L278 678L284 638Q391 609 518 640L532 676L554 681L631 613L640 769L530 781L251 784L106 755Z')
    path('M333 423L426 431L432 475Q393 499 337 469Z',grad(360,434,376,480,'#8b2716','#eb9766','#f59b6d'))
    path('M192 637L259 624 L284 698L535 644L553 773L198 776Z',grad(385,600,385,777,'#d20c10','#67000a'))
  })
  part('Head','Neck',364,424,'M24-20H611V308L537 358L481 408 Q416 489 321 449 Q274 438 248 408L189 402L89 338L39 286Z')
  part('GoldL','Head',249,392,'M247 388L254 398Q229 432 253 435Q277 438 269 411L276 419Q287 461 249 462Q205 458 218 417Q226 399 247 388Z')
  part('GoldR','Head',505,356,'M506 350 Q546 356 546 400Q544 441 492 429L473 409L485 393Q492 412 510 404Q531 395 506 364Z')
  part('Hibiscus','Head',203,200,'M82 227Q68 143 152 127 Q176 44 249 90L248 118Q285 104 303 146 Q312 198 262 206 Q280 247 238 277 Q204 288 180 252 Q162 319 121 290 Q86 271 111 223Z')
  eyes(part,false)
  part('Offering','Torso',380,657,'M111 616 Q201 650 237 675L276 675 Q281 644 285 627 Q316 594 408 599 Q509 600 521 637 L536 675L558 678Q592 626 629 613L645 761L548 781L413 783L309 785L157 763L108 714Z')
  glint(part,'Gleam','Offering',380,616,25)
  glint(part,'Jewelry','GoldL',234,428,17)
  for(let k=0;k<5;k++)water(part,'Droplet'+k,'Offering',400,634,7+k%3*3)
}
function chang({part,bone}) {
  bone('Torso','Root',989,753)
  bone('Neck','Torso',992,485)
  part('EarL','Neck',845,306,'M633 114L760 162 L827 179L888 290L799 445L750 474L674 453L635 350Z',({path,radial})=>{
    path('M755 205Q855 177 885 267L869 410Q780 477 751 412Z',radial(786,306,126,'#ffb265','#dd681a','#ffcf2e'))
  })
  part('EarR','Neck',1157,297,'M1141 168L1199 116H1347V441L1226 464L1120 412Z',({path,radial,trim})=>{
    trim('M1140 313Q1167 253 1198 207Q1260 182 1281 262Q1290 316 1169 385L1137 374Z')
    path('M1140 313Q1167 250 1196 202Q1263 178 1285 260Q1295 319 1170 393L1136 378Z',radial(1248,211,151,'#ae421d','#f08243','#ffb672'))
    path('M1172 216Q1257 154 1296 275Q1315 348 1243 398 L1141 384Z',radial(1232,319,127,'#ffc16c','#dd6221','#ffc733'))
  })
  part('Shirt','Torso',990,685,'M650 622L731 497L858 430L1022 468L1143 443L1249 498L1306 596L1224 713L1246 793H728L751 710Z',({path,grad,trim})=>{
    trim('M648 600L691 573Q752 561 806 593Q899 533 919 616 Q943 710 834 725L750 738H650ZM1097 628Q1121 557 1208 599Q1252 565 1280 573L1310 713L1224 732L1143 720Q1081 710 1097 628Z')
    path('M710 585Q746 730 770 762L902 692L917 602Z M1086 604L1260 577L1210 739H1120Z',grad(763,594,801,710,'#1250c2','#00236d'))
    path('M751 688Q950 660 1205 682L1223 759H757Z','#043288')
    path('M872 451 Q949 411 1117 447L1008 534Z',grad(990,430,990,530,'#cc4a00','#ffb918','#ffdf55'))
  })
  part('Head','Neck',998,437,'M711 32H1183L1165 161Q1155 194 1157 233L1188 319Q1214 411 1129 448L1047 475Q1006 510 961 470 Q841 456 805 395 Q772 334 815 281L836 220L797 194L749 194L731 151Z',({path})=>{path('M783 141L841 146L865 249L821 190Z','#1940a0')})
  part('Garland','Torso',1005,557,'M934 581L978 575 Q1006 542 1042 579L1071 585L1070 632 L1050 637 Q1004 691 966 633L937 628Z')
  part('ArmL','Torso',746,598,'M672 578Q739 549 804 589 Q899 533 919 616 Q944 697 849 716 Q669 764 672 578Z')
  part('ArmR','Torso',1220,596,'M1099 628 Q1121 557 1208 599 Q1252 565 1280 573 Q1314 737 1165 724 Q1081 710 1099 628Z')
  part('Trunk','Head',996,311,'M964 319 Q971 251 1026 251 Q1072 245 1094 307 Q1135 322 1172 266 Q1219 192 1250 252 Q1265 275 1230 288 Q1197 391 1129 402 Q1131 369 1111 382 Q1040 429 964 350Z')
  part('Flower','Head',809,148,'M748 153 Q760 118 789 122 Q804 79 832 105 L830 124Q873 121 847 156Q859 187 824 183 Q794 211 781 172Z')
  eyes(part,true)
  glint(part,'Gleam','Head',930,79,29)
  glint(part,'Jewelry','Garland',1002,627,20)
  spray(part,'Trunk',1233,249,-.76)
}
function ton({part,bone}) {
  bone('Torso','Root',1640,753)
  bone('Neck','Torso',1650,474)
  part('Shirt','Torso',1640,690,'M1298 644 L1380 446L1504 395L1721 418L1807 400L1936 447L1981 635 L1925 695L1889 793H1389L1402 690Z',({path,grad,trim})=>{
    trim('M1482 371H1835L1796 408Q1756 466 1658 470Q1548 471 1499 406Z')
    trim('M1312 633Q1409 547 1534 658L1554 650 Q1477 559 1593 541L1679 541L1700 553L1808 546L1840 556L1880 556L1898 600L1956 599L1970 751L1815 780L1743 779L1717 727L1721 695L1693 704L1638 718L1605 780L1486 778L1350 759Z')
    path('M1547 428 Q1602 385 1760 424 L1747 474Q1653 580 1575 478Z',grad(1660,406,1664,517,'#742505','#dd6c38','#ffac68'))
    path('M1352 602Q1402 548 1595 550L1872 545L1944 610L1875 781H1418Z',grad(1670,532,1670,730,'#04663a','#005534','#057641'))
  })
  part('Head','Neck',1659,423,'M1409-10H1887V393L1826 364 Q1782 473 1658 471 Q1520 466 1498 376L1463 382L1414 389Z')
  part('Glasses','Head',1640,111,'M1509 130L1515 85Q1581 39 1642 70 Q1690 38 1769 66L1780 145L1760 116Q1712 152 1655 87L1630 91Q1592 169 1516 131Z')
  part('Necklace','Torso',1652,490,'M1571 458 Q1643 576 1751 457L1742 493Q1666 611 1579 485Z')
  part('BlasterHands','Torso',1652,665,'M1316 620Q1409 552 1534 658L1545 650 Q1481 544 1593 541L1679 541L1700 553L1808 546L1840 556L1880 556L1898 600L1956 599L1974 735L1815 780L1743 779L1717 727L1721 695L1693 704L1638 718L1605 780L1486 778L1343 756Z')
  glint(part,'Gleam','Glasses',1572,87,26)
  glint(part,'Jewelry','BlasterHands',1582,573,22)
  spray(part,'BlasterHands',1893,586,-.14)
}
export const characters=[mali,chang,ton]
