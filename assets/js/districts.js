'use strict';

// PA Department of Education, same school year as enrollment.
// Staff = LEA_FT+PT (PP) + Support (Total FT + Total PT). CT is a subset of PP.
// https://www.pa.gov/agencies/education/data-and-reporting/school-staff/professional-and-support-personnel
const DISTRICTS = [
  {
    "id": "philadelphia",
    "staff": 19713,
    "teachers": 8504,
    "name": "School District of Philadelphia",
    "county": "Philadelphia",
    "year": "2024–2025",
    "total": 116230,
    "schools": 220,
    "source": "https://www.k12transparency.com/district/pa/4218990",
    "rows": [
      {
        "name": "Adaire Alexander Sch",
        "count": 447
      },
      {
        "name": "Allen Dr Ethel Sch",
        "count": 322
      },
      {
        "name": "Allen Ethan Sch",
        "count": 957
      },
      {
        "name": "Anderson Add B Sch",
        "count": 339
      },
      {
        "name": "Bache-Martin Sch",
        "count": 614
      },
      {
        "name": "Barry Comm John Sch",
        "count": 467
      },
      {
        "name": "Barton Clara Sch",
        "count": 490
      },
      {
        "name": "Bethune Mary McLeod Sch",
        "count": 433
      },
      {
        "name": "Blaine James G Sch",
        "count": 332
      },
      {
        "name": "Blankenburg Rudolph Sch",
        "count": 278
      },
      {
        "name": "Bregy F Amedee Sch",
        "count": 264
      },
      {
        "name": "Bridesburg Sch",
        "count": 525
      },
      {
        "name": "Brown Henry A Sch",
        "count": 333
      },
      {
        "name": "Brown Joseph Sch",
        "count": 441
      },
      {
        "name": "Bryant William C Sch",
        "count": 338
      },
      {
        "name": "Carnell Laura H Sch",
        "count": 639
      },
      {
        "name": "Catharine Joseph Sch",
        "count": 437
      },
      {
        "name": "Cayuga School",
        "count": 360
      },
      {
        "name": "Childs George W Sch",
        "count": 471
      },
      {
        "name": "Comegys Benjamin B Sch",
        "count": 252
      },
      {
        "name": "Comly Watson Sch",
        "count": 618
      },
      {
        "name": "Cook-Wissahickon Sch",
        "count": 432
      },
      {
        "name": "Cooke Jay MS",
        "count": 369
      },
      {
        "name": "Cramp William Sch",
        "count": 374
      },
      {
        "name": "Crossan Kennedy C Sch",
        "count": 327
      },
      {
        "name": "Day Anna B Sch",
        "count": 314
      },
      {
        "name": "DeBurgos Bilingual Magnet MS",
        "count": 550
      },
      {
        "name": "Decatur Stephen Sch",
        "count": 1028
      },
      {
        "name": "Dick William Sch",
        "count": 343
      },
      {
        "name": "Disston Hamilton Sch",
        "count": 737
      },
      {
        "name": "Dobson James Sch",
        "count": 229
      },
      {
        "name": "Duckrey Tanner Sch",
        "count": 418
      },
      {
        "name": "Dunbar Paul L Sch",
        "count": 224
      },
      {
        "name": "Elkin Lewis Sch",
        "count": 455
      },
      {
        "name": "Ellwood Sch",
        "count": 292
      },
      {
        "name": "Emlen Eleanor C Sch",
        "count": 301
      },
      {
        "name": "Fanny Jackson Coppin Sch",
        "count": 547
      },
      {
        "name": "Farrell Louis H Sch",
        "count": 1187
      },
      {
        "name": "Fell D Newlin Sch",
        "count": 530
      },
      {
        "name": "Feltonville Intermediate School",
        "count": 517
      },
      {
        "name": "Finletter Thomas K Sch",
        "count": 607
      },
      {
        "name": "Fitler Academics Plus",
        "count": 159
      },
      {
        "name": "Fitzpatrick Aloysius L Sch",
        "count": 906
      },
      {
        "name": "Forrest Edwin Sch",
        "count": 841
      },
      {
        "name": "Fox Chase Sch",
        "count": 507
      },
      {
        "name": "Frank Anne Sch",
        "count": 1622
      },
      {
        "name": "Franklin Benjamin Sch",
        "count": 570
      },
      {
        "name": "Franklin S Edmonds Sch",
        "count": 391
      },
      {
        "name": "Gideon Edward Sch",
        "count": 221
      },
      {
        "name": "Girard Stephen Sch",
        "count": 296
      },
      {
        "name": "Greenberg Joseph Sch",
        "count": 925
      },
      {
        "name": "Greenfield Albert M Sch",
        "count": 742
      },
      {
        "name": "Guidon S Bluford El Sch",
        "count": 476
      },
      {
        "name": "Hackett Horatio B Sch",
        "count": 413
      },
      {
        "name": "Hamilton Andrew Sch",
        "count": 348
      },
      {
        "name": "Harrington Avery D Sch",
        "count": 274
      },
      {
        "name": "Hartranft John F Sch",
        "count": 310
      },
      {
        "name": "Henry Charles W Sch",
        "count": 518
      },
      {
        "name": "Heston Edward Sch",
        "count": 245
      },
      {
        "name": "Holme Thomas Sch",
        "count": 850
      },
      {
        "name": "Hopkinson Francis Sch",
        "count": 569
      },
      {
        "name": "Houston Henry E Sch",
        "count": 458
      },
      {
        "name": "Howe Julia Ward Sch",
        "count": 229
      },
      {
        "name": "Hunter William H Sch",
        "count": 414
      },
      {
        "name": "Jenks Abram Sch",
        "count": 278
      },
      {
        "name": "John Hancock Demonstration Sch",
        "count": 895
      },
      {
        "name": "John Story Jenks Academy for the Arts and Sciences",
        "count": 394
      },
      {
        "name": "Juniata Park Academy",
        "count": 854
      },
      {
        "name": "Kearny Gen Philip Sch",
        "count": 189
      },
      {
        "name": "Kelley William D Sch",
        "count": 211
      },
      {
        "name": "Kelly John B Sch",
        "count": 365
      },
      {
        "name": "Kenderton El Sch",
        "count": 300
      },
      {
        "name": "Key Francis Scott Sch",
        "count": 370
      },
      {
        "name": "Kirkbride Eliza B Sch",
        "count": 522
      },
      {
        "name": "Lamberton Robert E Sch",
        "count": 341
      },
      {
        "name": "Lawton Henry W Sch",
        "count": 571
      },
      {
        "name": "Lea Henry C Sch",
        "count": 503
      },
      {
        "name": "Lewis C Cassidy Academics Plus Sch",
        "count": 303
      },
      {
        "name": "Lingelbach Anna L Sch",
        "count": 363
      },
      {
        "name": "Locke Alain Sch",
        "count": 264
      },
      {
        "name": "Loesche William H Sch",
        "count": 1263
      },
      {
        "name": "Logan James Sch",
        "count": 264
      },
      {
        "name": "Longstreth William C Sch",
        "count": 314
      },
      {
        "name": "Lowell James R Sch",
        "count": 503
      },
      {
        "name": "Ludlow James R Sch",
        "count": 215
      },
      {
        "name": "Marian Anderson Neighborhood Academy",
        "count": 338
      },
      {
        "name": "Marshall John Sch",
        "count": 250
      },
      {
        "name": "Marshall Thurgood",
        "count": 639
      },
      {
        "name": "Mayfair Sch",
        "count": 1763
      },
      {
        "name": "McCall Gen George A Sch",
        "count": 629
      },
      {
        "name": "McCloskey John F Sch",
        "count": 228
      },
      {
        "name": "McClure Alexander K Sch",
        "count": 437
      },
      {
        "name": "McDaniel Delaplaine Sch",
        "count": 229
      },
      {
        "name": "McKinley William Sch",
        "count": 306
      },
      {
        "name": "McMichael Morton Sch",
        "count": 285
      },
      {
        "name": "Meade Gen George C Sch",
        "count": 314
      },
      {
        "name": "Meredith William M Sch",
        "count": 556
      },
      {
        "name": "Mifflin Thomas Sch",
        "count": 393
      },
      {
        "name": "Mitchell El Sch",
        "count": 283
      },
      {
        "name": "Moffet John Sch",
        "count": 215
      },
      {
        "name": "Moore J Hampton Sch",
        "count": 1192
      },
      {
        "name": "Morris Robert Sch",
        "count": 215
      },
      {
        "name": "Morrison Andrew J Sch",
        "count": 508
      },
      {
        "name": "Morton Thomas G Sch",
        "count": 356
      },
      {
        "name": "Munoz-Marin Luis",
        "count": 519
      },
      {
        "name": "Nebinger George W Sch",
        "count": 391
      },
      {
        "name": "Northeast Community Propel Academy",
        "count": 1783
      },
      {
        "name": "Olney El Sch",
        "count": 654
      },
      {
        "name": "Overbrook Edu Ctr",
        "count": 259
      },
      {
        "name": "Overbrook Elementary School",
        "count": 201
      },
      {
        "name": "Patterson John M Sch",
        "count": 391
      },
      {
        "name": "Peirce Thomas M Sch",
        "count": 270
      },
      {
        "name": "Penn Alexander Sch",
        "count": 595
      },
      {
        "name": "Pennell Joseph Sch",
        "count": 301
      },
      {
        "name": "Penrose Sch",
        "count": 360
      },
      {
        "name": "Pollock Robert B Sch",
        "count": 845
      },
      {
        "name": "Potter-Thomas Sch",
        "count": 325
      },
      {
        "name": "Powel Samuel Sch",
        "count": 324
      },
      {
        "name": "Prince Hall Sch",
        "count": 360
      },
      {
        "name": "Rhawnhurst Sch",
        "count": 621
      },
      {
        "name": "Rhoads James Sch",
        "count": 421
      },
      {
        "name": "Rhodes E Washington Sch",
        "count": 354
      },
      {
        "name": "Richmond Sch",
        "count": 351
      },
      {
        "name": "Roosevelt Theodore MS",
        "count": 400
      },
      {
        "name": "Rowen William Sch",
        "count": 296
      },
      {
        "name": "Samuel Gompers Sch",
        "count": 238
      },
      {
        "name": "Samuel Pennypacker Sch",
        "count": 328
      },
      {
        "name": "Sharswood George Sch",
        "count": 364
      },
      {
        "name": "Shawmont Sch",
        "count": 471
      },
      {
        "name": "Sheppard Isaac Sch",
        "count": 123
      },
      {
        "name": "Sheridan Sch",
        "count": 437
      },
      {
        "name": "Solis-Cohen Solomon Sch",
        "count": 1350
      },
      {
        "name": "Southwark Sch",
        "count": 976
      },
      {
        "name": "Spring Garden Sch",
        "count": 235
      },
      {
        "name": "Spruance Gilbert Sch",
        "count": 1270
      },
      {
        "name": "Stanton Edwin M Sch",
        "count": 329
      },
      {
        "name": "Stearne Allen M Sch",
        "count": 372
      },
      {
        "name": "Steel Edward Sch",
        "count": 379
      },
      {
        "name": "Sullivan James J Sch",
        "count": 373
      },
      {
        "name": "Taggart John H Sch",
        "count": 529
      },
      {
        "name": "Taylor Bayard Sch",
        "count": 394
      },
      {
        "name": "Vare-Washington El Sch",
        "count": 375
      },
      {
        "name": "Waring Laura W Sch",
        "count": 196
      },
      {
        "name": "Washington Martha Sch",
        "count": 204
      },
      {
        "name": "Webster Sch",
        "count": 510
      },
      {
        "name": "Welsh John Sch",
        "count": 185
      },
      {
        "name": "Willard Frances E Sch",
        "count": 377
      },
      {
        "name": "Wright Richard R Sch",
        "count": 242
      },
      {
        "name": "Ziegler William H Sch",
        "count": 522
      },
      {
        "name": "AMY at Martin",
        "count": 185
      },
      {
        "name": "AMY NW",
        "count": 150
      },
      {
        "name": "Baldi C C A MS",
        "count": 1510
      },
      {
        "name": "Castor Gardens MS",
        "count": 1318
      },
      {
        "name": "Clemente Roberto MS",
        "count": 259
      },
      {
        "name": "Conwell Russell MS",
        "count": 119
      },
      {
        "name": "Feltonville Sch of Arts & Sciences",
        "count": 543
      },
      {
        "name": "Harding Warren G MS",
        "count": 570
      },
      {
        "name": "John B Stetson MS",
        "count": 560
      },
      {
        "name": "Middle Years Alternative",
        "count": 128
      },
      {
        "name": "Science Leadership Academy MS",
        "count": 353
      },
      {
        "name": "Tilden William T MS",
        "count": 266
      },
      {
        "name": "Wagner Gen Louis MS",
        "count": 296
      },
      {
        "name": "Washington Grover Jr Sch",
        "count": 400
      },
      {
        "name": "Academy at Palumbo",
        "count": 1225
      },
      {
        "name": "Arts Academy at Benjamin Rush",
        "count": 599
      },
      {
        "name": "Bartram John - Main",
        "count": 583
      },
      {
        "name": "Bodine William W HS",
        "count": 489
      },
      {
        "name": "Building 21",
        "count": 371
      },
      {
        "name": "Central HS",
        "count": 2329
      },
      {
        "name": "Creative and Performing Arts",
        "count": 643
      },
      {
        "name": "Dobbins Area Vocational-Technical High School",
        "count": 581
      },
      {
        "name": "Edison HS/Fareira Skills",
        "count": 983
      },
      {
        "name": "Fels Samuel HS",
        "count": 1255
      },
      {
        "name": "Frankford HS",
        "count": 907
      },
      {
        "name": "Franklin Benjamin HS",
        "count": 570
      },
      {
        "name": "Franklin LC",
        "count": 918
      },
      {
        "name": "Furness Horace HS",
        "count": 896
      },
      {
        "name": "Gamp",
        "count": 634
      },
      {
        "name": "Girls HS",
        "count": 592
      },
      {
        "name": "Hill Freedman World Academy",
        "count": 640
      },
      {
        "name": "HS of Engineering & Science",
        "count": 851
      },
      {
        "name": "Kensington Creative & Performing Arts HS",
        "count": 510
      },
      {
        "name": "Kensington Health Sciences",
        "count": 457
      },
      {
        "name": "Kensington HS",
        "count": 458
      },
      {
        "name": "King Martin Luther HS",
        "count": 527
      },
      {
        "name": "Lankenau HS",
        "count": 228
      },
      {
        "name": "Lincoln HS",
        "count": 2472
      },
      {
        "name": "Mastbaum Jules E Area Vocational-Technical School",
        "count": 651
      },
      {
        "name": "Masterman Julia R Sec Sch",
        "count": 1183
      },
      {
        "name": "Motivation HS",
        "count": 199
      },
      {
        "name": "National Constitution Center HS",
        "count": 421
      },
      {
        "name": "Northeast HS",
        "count": 3463
      },
      {
        "name": "Olney HS",
        "count": 1168
      },
      {
        "name": "Overbrook HS",
        "count": 440
      },
      {
        "name": "Parkway Center City Middle College",
        "count": 436
      },
      {
        "name": "Parkway Northwest",
        "count": 238
      },
      {
        "name": "Parkway West",
        "count": 149
      },
      {
        "name": "Penn Treaty Sch",
        "count": 398
      },
      {
        "name": "Philadelphia Learning Academy - North",
        "count": 73
      },
      {
        "name": "Philadelphia Learning Academy - West",
        "count": 99
      },
      {
        "name": "Philadelphia Military Academy at Elverson",
        "count": 273
      },
      {
        "name": "Randolph A. Philip Area Vocational-Technical High School",
        "count": 437
      },
      {
        "name": "Robeson HS for Human Services",
        "count": 266
      },
      {
        "name": "Roxborough HS",
        "count": 613
      },
      {
        "name": "Saul W B Agricultural School",
        "count": 417
      },
      {
        "name": "Sayre William L MS",
        "count": 447
      },
      {
        "name": "School of the Future",
        "count": 569
      },
      {
        "name": "Science Leadership Academy",
        "count": 502
      },
      {
        "name": "South Philadelphia HS",
        "count": 684
      },
      {
        "name": "Strawberry Mansion HS",
        "count": 309
      },
      {
        "name": "Swenson Arts and Technology High School",
        "count": 805
      },
      {
        "name": "The Linc",
        "count": 223
      },
      {
        "name": "The Science Leadership Academy at Beeber",
        "count": 532
      },
      {
        "name": "The U School: Innovative Lab",
        "count": 195
      },
      {
        "name": "The Workshop School",
        "count": 214
      },
      {
        "name": "Vaux HS: A Big Picture School",
        "count": 284
      },
      {
        "name": "Washington George HS",
        "count": 1755
      },
      {
        "name": "West Philadelphia HS",
        "count": 718
      },
      {
        "name": "The SD of Philadelphia Virtual Academy",
        "count": 913
      },
      {
        "name": "Widener Memorial Sch",
        "count": 141
      }
    ],
    "note": "NCES CCD school directory: распределение построено по списку 220 школ за 2024–2025 год. Не смешивать с официальным итогом 218 школ / 113 735 учащихся за 2025–2026 год.",
    "dataCoverage": "По отдельным школам с названиями"
  },
  {
    "id": "bensalem",
    "staff": 1181,
    "teachers": 530,
    "name": "Bensalem Township School District",
    "county": "Bucks",
    "year": "2025–2026",
    "total": 6340,
    "schools": 9,
    "source": "https://www.pennsylvaniaschoolcalendar.com/bensalem-township-school-district/2026-2027/",
    "rows": [
      {
        "name": "Belmont Hills El Sch",
        "count": 603
      },
      {
        "name": "Benjamin Rush El Sch",
        "count": 407
      },
      {
        "name": "Bensalem Twp HS",
        "count": 2142
      },
      {
        "name": "Cecelia Snyder MS",
        "count": 424
      },
      {
        "name": "Cornwells El Sch",
        "count": 552
      },
      {
        "name": "Robert K Shafer MS",
        "count": 525
      },
      {
        "name": "Russell C Struble El Sch",
        "count": 506
      },
      {
        "name": "Samuel K Faust El Sch",
        "count": 530
      },
      {
        "name": "Valley El Sch",
        "count": 606
      }
    ],
    "note": "",
    "dataCoverage": "По отдельным школам"
  },
  {
    "id": "neshaminy",
    "staff": 1131,
    "teachers": 562,
    "name": "Neshaminy School District",
    "county": "Bucks",
    "year": "2025–2026",
    "total": 9311,
    "schools": 10,
    "source": "https://www.pennsylvaniaschoolcalendar.com/neshaminy-school-district/2026-2027/",
    "rows": [
      {
        "name": "Core Creek El Sch",
        "count": 779
      },
      {
        "name": "Hoover El Sch",
        "count": 605
      },
      {
        "name": "Joseph E Ferderbar El Sch",
        "count": 376
      },
      {
        "name": "Maple Point MS",
        "count": 1271
      },
      {
        "name": "Miller El Sch",
        "count": 469
      },
      {
        "name": "Neshaminy HS",
        "count": 2869
      },
      {
        "name": "Poquessing MS",
        "count": 979
      },
      {
        "name": "Sandburg MS",
        "count": 758
      },
      {
        "name": "Schweitzer El Sch",
        "count": 426
      },
      {
        "name": "Tawanka El Sch",
        "count": 709
      }
    ],
    "note": "",
    "dataCoverage": "По отдельным школам"
  },
  {
    "id": "councilrock",
    "staff": 1508,
    "teachers": 753,
    "name": "Council Rock School District",
    "county": "Bucks",
    "year": "2025–2026",
    "total": 10389,
    "schools": 14,
    "source": "https://www.pennsylvaniaschoolcalendar.com/council-rock-school-district/2026-2027/",
    "rows": [
      {
        "name": "Churchville El Sch",
        "count": 590
      },
      {
        "name": "Council Rock HS North",
        "count": 1671
      },
      {
        "name": "Council Rock HS South",
        "count": 1923
      },
      {
        "name": "Goodnoe El Sch",
        "count": 672
      },
      {
        "name": "Hillcrest El Sch",
        "count": 466
      },
      {
        "name": "Holland El Sch",
        "count": 422
      },
      {
        "name": "Holland MS",
        "count": 941
      },
      {
        "name": "Maureen M Welch El Sch",
        "count": 511
      },
      {
        "name": "Newtown El Sch",
        "count": 581
      },
      {
        "name": "Newtown MS",
        "count": 785
      },
      {
        "name": "Richboro El Sch",
        "count": 420
      },
      {
        "name": "Rolling Hills El Sch",
        "count": 366
      },
      {
        "name": "Sol Feinstone El Sch",
        "count": 669
      },
      {
        "name": "Wrightstown El Sch",
        "count": 371
      }
    ],
    "note": "",
    "dataCoverage": "По отдельным школам"
  },
  {
    "id": "pennsbury",
    "staff": 1673,
    "teachers": 790,
    "name": "Pennsbury School District",
    "county": "Bucks",
    "year": "2025–2026",
    "total": 9327,
    "schools": 14,
    "source": "https://www.pennsylvaniaschoolcalendar.com/pennsbury-school-district/2026-2027/",
    "rows": [
      {
        "name": "Afton El Sch",
        "count": 493
      },
      {
        "name": "Charles H Boehm MS",
        "count": 642
      },
      {
        "name": "Edgewood El Sch",
        "count": 520
      },
      {
        "name": "Eleanor Roosevelt El Sch",
        "count": 574
      },
      {
        "name": "Fallsington El Sch",
        "count": 243
      },
      {
        "name": "Makefield El Sch",
        "count": 390
      },
      {
        "name": "Manor El Sch",
        "count": 424
      },
      {
        "name": "Oxford Valley El Sch",
        "count": 390
      },
      {
        "name": "Penn Valley El Sch",
        "count": 347
      },
      {
        "name": "Pennsbury HS",
        "count": 2789
      },
      {
        "name": "Pennwood MS",
        "count": 756
      },
      {
        "name": "Quarry Hill El Sch",
        "count": 461
      },
      {
        "name": "Walt Disney El Sch",
        "count": 386
      },
      {
        "name": "William Penn MS",
        "count": 869
      }
    ],
    "note": "",
    "dataCoverage": "По отдельным школам"
  },
  {
    "id": "bristol",
    "staff": 1121,
    "teachers": 406,
    "name": "Bristol Township School District",
    "county": "Bucks",
    "year": "2025–2026",
    "total": 5813,
    "schools": 6,
    "source": "https://www.pennsylvaniaschoolcalendar.com/bristol-township-school-district/2026-2027/",
    "rows": [
      {
        "name": "Benjamin Franklin MS",
        "count": 748
      },
      {
        "name": "Brookwood El Sch",
        "count": 945
      },
      {
        "name": "Keystone El Sch",
        "count": 959
      },
      {
        "name": "Mill Creek El Sch",
        "count": 928
      },
      {
        "name": "Neil A Armstrong MS",
        "count": 667
      },
      {
        "name": "Truman SHS",
        "count": 1491
      }
    ],
    "note": "",
    "dataCoverage": "По отдельным школам"
  },
  {
    "id": "lowermerion",
    "staff": 1628,
    "teachers": 717,
    "name": "Lower Merion School District",
    "county": "Montgomery",
    "year": "2025–2026",
    "total": 8544,
    "schools": 11,
    "source": "https://www.pennsylvaniaschoolcalendar.com/lower-merion-school-district/2026-2027/",
    "rows": [
      {
        "name": "Bala-Cynwyd MS",
        "count": 793
      },
      {
        "name": "Belmont Hills El Sch",
        "count": 379
      },
      {
        "name": "Black Rock MS",
        "count": 1098
      },
      {
        "name": "Cynwyd Sch",
        "count": 425
      },
      {
        "name": "Gladwyne Sch",
        "count": 570
      },
      {
        "name": "Harriton SHS",
        "count": 1315
      },
      {
        "name": "Lower Merion HS",
        "count": 1508
      },
      {
        "name": "Merion El Sch",
        "count": 477
      },
      {
        "name": "Penn Valley Sch",
        "count": 557
      },
      {
        "name": "Penn Wynne Sch",
        "count": 600
      },
      {
        "name": "Welsh Valley MS",
        "count": 783
      }
    ],
    "note": "",
    "dataCoverage": "По отдельным школам"
  },
  {
    "id": "abington",
    "staff": 1247,
    "teachers": 578,
    "name": "Abington School District",
    "county": "Montgomery",
    "year": "2025–2026",
    "total": 8183,
    "schools": 9,
    "source": "https://www.pennsylvaniaschoolcalendar.com/abington-school-district/2026-2027/",
    "rows": [
      {
        "name": "Abington MS",
        "count": 1920
      },
      {
        "name": "Abington SHS",
        "count": 2676
      },
      {
        "name": "Copper Beech Sch",
        "count": 819
      },
      {
        "name": "Highland Sch",
        "count": 451
      },
      {
        "name": "McKinley Sch",
        "count": 594
      },
      {
        "name": "Overlook Sch",
        "count": 433
      },
      {
        "name": "Roslyn Sch",
        "count": 390
      },
      {
        "name": "Rydal El Sch",
        "count": 540
      },
      {
        "name": "Willow Hill Sch",
        "count": 337
      }
    ],
    "note": "",
    "dataCoverage": "По отдельным школам"
  },
  {
    "id": "pennridge",
    "staff": 885,
    "teachers": 458,
    "name": "Pennridge School District",
    "county": "Bucks",
    "year": "2025–2026",
    "total": 5996,
    "schools": 11,
    "source": "https://www.pennsylvaniaschoolcalendar.com/pennridge-school-district/2026-2027/",
    "rows": [
      {
        "name": "Bedminster El Sch",
        "count": 389
      },
      {
        "name": "Deibler El Sch",
        "count": 333
      },
      {
        "name": "Grasse El Sch",
        "count": 406
      },
      {
        "name": "Patricia A Guth El Sch",
        "count": 378
      },
      {
        "name": "Pennridge Central MS",
        "count": 460
      },
      {
        "name": "Pennridge HS",
        "count": 2051
      },
      {
        "name": "Pennridge North MS",
        "count": 528
      },
      {
        "name": "Pennridge South MS",
        "count": 384
      },
      {
        "name": "Sellersville El Sch",
        "count": 304
      },
      {
        "name": "Seylar El Sch",
        "count": 393
      },
      {
        "name": "West Rockhill El Sch",
        "count": 349
      }
    ],
    "note": "",
    "dataCoverage": "По отдельным школам"
  },
  {
    "id": "centralbucks",
    "staff": 2571,
    "teachers": 1251,
    "name": "Central Bucks School District",
    "county": "Bucks",
    "year": "2024–2025",
    "total": 16879,
    "schools": 23,
    "source": "https://www.k12transparency.com/district/pa/4205310",
    "rows": [
      {
        "name": "Barclay El Sch",
        "count": 654
      },
      {
        "name": "Bridge Valley El Sch",
        "count": 617
      },
      {
        "name": "Buckingham El Sch",
        "count": 442
      },
      {
        "name": "Butler El Sch",
        "count": 757
      },
      {
        "name": "Cold Spring El Sch",
        "count": 470
      },
      {
        "name": "Doyle El Sch",
        "count": 409
      },
      {
        "name": "Gayman El Sch",
        "count": 390
      },
      {
        "name": "Groveland El Sch",
        "count": 763
      },
      {
        "name": "Jamison El Sch",
        "count": 599
      },
      {
        "name": "Kutz El Sch",
        "count": 436
      },
      {
        "name": "Linden El Sch",
        "count": 353
      },
      {
        "name": "Mill Creek El Sch",
        "count": 729
      },
      {
        "name": "Pine Run El Sch",
        "count": 480
      },
      {
        "name": "Titus El Sch",
        "count": 566
      },
      {
        "name": "Warwick El Sch",
        "count": 502
      },
      {
        "name": "Holicong MS",
        "count": 907
      },
      {
        "name": "Lenape MS",
        "count": 779
      },
      {
        "name": "Tamanend MS",
        "count": 901
      },
      {
        "name": "Tohickon MS",
        "count": 857
      },
      {
        "name": "Unami MS",
        "count": 784
      },
      {
        "name": "Central Bucks HS-East",
        "count": 1374
      },
      {
        "name": "Central Bucks HS-South",
        "count": 1719
      },
      {
        "name": "Central Bucks HS-West",
        "count": 1391
      }
    ],
    "note": "Школьные значения NCES CCD 2024–2025; для других округов в отчёте может применяться 2025–2026 год.",
    "dataCoverage": "По отдельным школам"
  },
  {
    "id": "pittsburgh",
    "staff": 4118,
    "teachers": 1650,
    "name": "Pittsburgh Public Schools",
    "county": "Allegheny",
    "year": "2024–2025",
    "total": 19211,
    "schools": 56,
    "source": "https://www.k12transparency.com/district/pa/4219170",
    "rows": [
      {
        "name": "Pittsburgh Chartiers Early Childhood Ctr",
        "count": 140
      },
      {
        "name": "Pittsburgh Spring Garden Early Childhood Ctr",
        "count": 52
      },
      {
        "name": "Pittsburgh Allegheny K-5",
        "count": 572
      },
      {
        "name": "Pittsburgh Arlington K-8",
        "count": 385
      },
      {
        "name": "Pittsburgh Arsenal K-5",
        "count": 331
      },
      {
        "name": "Pittsburgh Banksville K-5",
        "count": 322
      },
      {
        "name": "Pittsburgh Beechwood K-5",
        "count": 360
      },
      {
        "name": "Pittsburgh Brookline K-8",
        "count": 384
      },
      {
        "name": "Pittsburgh Carmalt K-8",
        "count": 547
      },
      {
        "name": "Pittsburgh Colfax K-8",
        "count": 789
      },
      {
        "name": "Pittsburgh Concord K-5",
        "count": 430
      },
      {
        "name": "Pittsburgh Dilworth K-5",
        "count": 454
      },
      {
        "name": "Pittsburgh Faison K-5",
        "count": 480
      },
      {
        "name": "Pittsburgh Fulton K-5",
        "count": 267
      },
      {
        "name": "Pittsburgh Grandview K-5",
        "count": 195
      },
      {
        "name": "Pittsburgh Greenfield K-8",
        "count": 396
      },
      {
        "name": "Pittsburgh King K-8",
        "count": 368
      },
      {
        "name": "Pittsburgh Langley K-8",
        "count": 418
      },
      {
        "name": "Pittsburgh Liberty K-5",
        "count": 206
      },
      {
        "name": "Pittsburgh Lincoln K-5",
        "count": 186
      },
      {
        "name": "Pittsburgh Linden K-5",
        "count": 91
      },
      {
        "name": "Pittsburgh Manchester K-8",
        "count": 159
      },
      {
        "name": "Pittsburgh Mifflin K-8",
        "count": 256
      },
      {
        "name": "Pittsburgh Miller K-5",
        "count": 218
      },
      {
        "name": "Pittsburgh Minadeo K-5",
        "count": 296
      },
      {
        "name": "Pittsburgh Montessori K-5",
        "count": 332
      },
      {
        "name": "Pittsburgh Morrow K-8",
        "count": 486
      },
      {
        "name": "Pittsburgh Phillips K-5",
        "count": 233
      },
      {
        "name": "Pittsburgh Roosevelt K -5",
        "count": 278
      },
      {
        "name": "Pittsburgh Spring Hill K-5",
        "count": 126
      },
      {
        "name": "Pittsburgh Sunnyside K-8",
        "count": 248
      },
      {
        "name": "Pittsburgh Weil K-5",
        "count": 178
      },
      {
        "name": "Pittsburgh West Liberty K-5",
        "count": 168
      },
      {
        "name": "Pittsburgh Westwood K-5",
        "count": 278
      },
      {
        "name": "Pittsburgh Whittier K-5",
        "count": 139
      },
      {
        "name": "Pittsburgh Woolslair K-5",
        "count": 208
      },
      {
        "name": "Pittsburgh Allegheny 6-8",
        "count": 179
      },
      {
        "name": "Pittsburgh Arsenal 6-8",
        "count": 148
      },
      {
        "name": "Pittsburgh Classical 6-8",
        "count": 245
      },
      {
        "name": "Pittsburgh Schiller 6-8",
        "count": 260
      },
      {
        "name": "Pittsburgh South Brook 6-8",
        "count": 242
      },
      {
        "name": "Pittsburgh South Hills 6-8",
        "count": 387
      },
      {
        "name": "Pittsburgh Sterrett 6-8",
        "count": 183
      },
      {
        "name": "Pittsburgh Allderdice HS",
        "count": 1386
      },
      {
        "name": "Pittsburgh Brashear HS",
        "count": 897
      },
      {
        "name": "Pittsburgh CAPA 6-12",
        "count": 840
      },
      {
        "name": "Pittsburgh Carrick HS",
        "count": 515
      },
      {
        "name": "Pittsburgh Milliones 6-12",
        "count": 281
      },
      {
        "name": "Pittsburgh Obama 6-12",
        "count": 678
      },
      {
        "name": "Pittsburgh Perry HS",
        "count": 430
      },
      {
        "name": "Pittsburgh Science and Technology Academy 6-12",
        "count": 618
      },
      {
        "name": "Pittsburgh Westinghouse",
        "count": 573
      },
      {
        "name": "David B. Oliver Citywide Academy",
        "count": 48
      },
      {
        "name": "Pittsburgh Conroy",
        "count": 192
      },
      {
        "name": "Pittsburgh Online Academy",
        "count": 77
      },
      {
        "name": "Pittsburgh Pioneer",
        "count": 56
      }
    ],
    "note": "NCES CCD 2024–2025: включает школы и центры раннего развития, указанные в каталоге. Группировка основана на школьных данных, не на усреднении округа.",
    "dataCoverage": "По отдельным школам с названиями"
  },
  {
    "id": "reading",
    "staff": 2106,
    "teachers": 1045,
    "name": "Reading School District",
    "county": "Berks",
    "year": "2025–2026",
    "total": 16165,
    "schools": 19,
    "source": "https://www.pennsylvaniaschoolcalendar.com/reading-school-district/2026-2027/",
    "rows": [
      {
        "name": "Amanda E Stout El Sch",
        "count": 745
      },
      {
        "name": "Central MS",
        "count": 1768
      },
      {
        "name": "Glenside El Sch",
        "count": 288
      },
      {
        "name": "Lauers Park El Sch",
        "count": 615
      },
      {
        "name": "Millmont El Sch",
        "count": 580
      },
      {
        "name": "Northeast MS",
        "count": 884
      },
      {
        "name": "Northwest El Sch",
        "count": 513
      },
      {
        "name": "Northwest MS",
        "count": 793
      },
      {
        "name": "Reading SHS",
        "count": 4774
      },
      {
        "name": "Riverside El Sch",
        "count": 689
      },
      {
        "name": "Sixteenth & Haak El Sch",
        "count": 528
      },
      {
        "name": "Southern MS",
        "count": 661
      },
      {
        "name": "Southwest MS",
        "count": 529
      },
      {
        "name": "Tenth & Green El Sch",
        "count": 567
      },
      {
        "name": "Tenth & Penn El Sch",
        "count": 341
      },
      {
        "name": "Thirteenth & Green El Sch",
        "count": 455
      },
      {
        "name": "Thirteenth & Union El Sch",
        "count": 606
      },
      {
        "name": "Twelfth & Marion El Sch",
        "count": 452
      },
      {
        "name": "Tyson-Schoener El Sch",
        "count": 377
      }
    ],
    "note": "PDE 2025–2026: численность по реальному списку из 19 школ.",
    "dataCoverage": "По отдельным школам"
  },
  {
    "id": "allentown",
    "staff": 2181,
    "teachers": 1012,
    "name": "Allentown School District",
    "county": "Lehigh",
    "year": "2024–2025",
    "total": 16674,
    "schools": 23,
    "source": "https://www.k12transparency.com/district/pa/4202280",
    "rows": [
      {
        "name": "Brigadier General Anna Mae Hays El Sch",
        "count": 807
      },
      {
        "name": "Central El Sch",
        "count": 694
      },
      {
        "name": "Hiram W Dodd El Sch",
        "count": 627
      },
      {
        "name": "Jackson Early Childhood Center",
        "count": 212
      },
      {
        "name": "Jefferson El Sch",
        "count": 522
      },
      {
        "name": "Lehigh Parkway El Sch",
        "count": 276
      },
      {
        "name": "Luis A. Ramos El Sch",
        "count": 695
      },
      {
        "name": "Mosser El Sch",
        "count": 551
      },
      {
        "name": "Muhlenberg El Sch",
        "count": 606
      },
      {
        "name": "Ritter El Sch",
        "count": 463
      },
      {
        "name": "Roosevelt El Sch",
        "count": 631
      },
      {
        "name": "Ruby Bridge Childhood Center",
        "count": 125
      },
      {
        "name": "Sheridan El Sch",
        "count": 591
      },
      {
        "name": "Sonia Sotomayor Dual Lang Immersion Academy",
        "count": 112
      },
      {
        "name": "Union Terrace El Sch",
        "count": 674
      },
      {
        "name": "Washington El Sch",
        "count": 362
      },
      {
        "name": "Francis D Raub MS",
        "count": 876
      },
      {
        "name": "Harrison-Morton MS",
        "count": 704
      },
      {
        "name": "South Mountain MS",
        "count": 972
      },
      {
        "name": "Trexler MS",
        "count": 771
      },
      {
        "name": "Building 21 Allentown",
        "count": 415
      },
      {
        "name": "Louis E Dieruff HS",
        "count": 1914
      },
      {
        "name": "William Allen HS",
        "count": 3074
      }
    ],
    "note": "Численность школ по NCES CCD 2024–2025. Общее число учеников — сумма школ в исходном реестре.",
    "dataCoverage": "По отдельным школам"
  },
  {
    "id": "northpenn",
    "staff": 2158,
    "teachers": 925,
    "name": "North Penn School District",
    "county": "Montgomery",
    "year": "2025–2026",
    "total": 12783,
    "schools": 17,
    "source": "https://www.pennsylvaniaschoolcalendar.com/north-penn-school-district/2026-2027/",
    "rows": [
      {
        "name": "Bridle Path El Sch",
        "count": 500
      },
      {
        "name": "General Nash El Sch",
        "count": 448
      },
      {
        "name": "Gwyn-Nor El Sch",
        "count": 688
      },
      {
        "name": "Gwynedd Square El Sch",
        "count": 630
      },
      {
        "name": "Hatfield El Sch",
        "count": 500
      },
      {
        "name": "Inglewood El Sch",
        "count": 421
      },
      {
        "name": "Knapp El Sch",
        "count": 635
      },
      {
        "name": "Kulp El Sch",
        "count": 579
      },
      {
        "name": "Montgomery El Sch",
        "count": 624
      },
      {
        "name": "North Penn SHS",
        "count": 3095
      },
      {
        "name": "North Wales El Sch",
        "count": 482
      },
      {
        "name": "Oak Park El Sch",
        "count": 541
      },
      {
        "name": "Pennbrook MS",
        "count": 759
      },
      {
        "name": "Penndale MS",
        "count": 1176
      },
      {
        "name": "Pennfield MS",
        "count": 875
      },
      {
        "name": "Walton Farm El Sch",
        "count": 541
      },
      {
        "name": "York Avenue El Sch",
        "count": 289
      }
    ],
    "note": "PDE 2025–2026, републикация таблицы на основе официального отчёта. Сумма школьных строк используется для расчёта выручки Mega Digital Space.",
    "dataCoverage": "По отдельным школам"
  }
];

const PE_URL = "https://www.pa.gov/agencies/education/data-and-reporting/enrollment";

const buckets = [
  {
    "a": 0,
    "b": 199
  },
  {
    "a": 200,
    "b": 399
  },
  {
    "a": 400,
    "b": 599
  },
  {
    "a": 600,
    "b": 799
  },
  {
    "a": 800,
    "b": 999
  },
  {
    "a": 1000,
    "b": 1499
  },
  {
    "a": 1500,
    "b": 1999
  },
  {
    "a": 2000,
    "b": 2999
  },
  {
    "a": 3000,
    "b": 4999
  },
  {
    "a": 5000,
    "b": null
  }
];
