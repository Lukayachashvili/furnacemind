"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export type Loc = "en" | "ka";
const KEY = "furnacemind_lang";

/** English source string -> Georgian. `{name}` placeholders are filled by tf(). Terms confirmed in a Zestafoni plant document are marked in docs/glossary-ka.md. */
const KA: Record<string, string> = {
  // header / shell
  "Zestafoni Ferroalloy Plant": "ზესტაფონის ფეროშენადნობთა ქარხანა",
  "Audit": "აუდიტი", "Advisor": "მრჩეველი", "Twin check": "ტყუპის შემოწმება",
  "Simulated data · {taps} taps · {a} – {b}": "სიმულირებული მონაცემები · {taps} გამოშვება · {a} – {b}",
  "Simulated data": "სიმულირებული მონაცემები",
  "Could not load {what}: {err}": "ვერ ჩაიტვირთა {what}: {err}", "Loading {what}…": "იტვირთება {what}…",
  "Hide details": "დეტალების დამალვა", "Show all data": "ყველა მონაცემის ჩვენება",
  "audit": "აუდიტი", "advisor": "მრჩეველი", "twin check": "ტყუპის შემოწმება",
  "Furnace": "ღუმელი", "FurnaceMind": "FurnaceMind", "kg": "კგ",
  // audit
  "Where the plant loses money": "სად კარგავს ქარხანა ფულს",
  "Period": "პერიოდი", "Last 30 days": "ბოლო 30 დღე", "Last 90 days": "ბოლო 90 დღე", "All data": "ყველა მონაცემი",
  "Electricity price, ₾/MWh": "ელექტროენერგიის ფასი, ₾/მგვტ·სთ", "Production basis": "წარმოების ბაზა",
  "Actual tons (~{p}% of full capacity)": "ფაქტობრივი ტონები (სრული სიმძლავრის ~{p}%)", "Full capacity": "სრული სიმძლავრე",
  "{taps} taps · {m}% missing · {d}% downtime excluded": "{taps} გამოშვება · {m}% გამოტოვებული · {d}% მოცდენა გამორიცხულია",
  "per year": "წელიწადში",
  "above the median furnace · range {a}–{b} · conservative": "მედიანურ ღუმელზე მეტი · დიაპაზონი {a}–{b} · კონსერვატიული შეფასება",
  "Recipe saving, all furnaces": "რეცეპტით დანაზოგი, ყველა ღუმელი", "Verified": "გადამოწმებული", "Potential": "პოტენციალი",
  "twin-verified Si-target savings, furnaces {l}": "ტყუპში გადამოწმებული Si-ს სამიზნით დანაზოგი, ღუმელები {l}",
  "{a}–{b}% of plant electricity cost · estimate until each furnace passes twin check": "ქარხნის ელექტროენერგიის ხარჯის {a}–{b}% · შეფასება, სანამ თითოეული ღუმელი ტყუპის შემოწმებას გაივლის",
  "Open Advisor": "მრჩევლის გახსნა",
  "Furnace condition": "ღუმელის მდგომარეობა", "Operations · tapping practice": "ოპერაციები · გამოშვების პრაქტიკა", "Si margin · Advisor": "Si-ს მარაგი · მრჩეველი",
  "equipment, crew habits · inspect the furnace": "მოწყობილობა, ცვლის ჩვევები · შეამოწმეთ ღუმელი",
  "carried over from the previous tap": "წინა გამოშვებიდან გადმოსული",
  "Furnace condition (equipment, crew)": "ღუმელის მდგომარეობა (მოწყობილობა, ცვლა)",
  "Above the plant median in {a} of {b} weeks.": "ქარხნის მედიანაზე მაღალია {b} კვირიდან {a}-ში.",
  "A gap that lasts every week points to the furnace itself, not to one ore batch or recipe. Inspect it.": "სხვაობა, რომელიც ყოველ კვირას მეორდება, თავად ღუმელზე მიუთითებს და არა ერთ მადნის პარტიაზე ან რეცეპტზე. შეამოწმეთ ის.",
  "This cause comes from how the previous tap was run and needs the operations team's look.": "ეს მიზეზი წინა გამოშვების წარმართვიდან მოდის და ოპერაციების გუნდის შემოწმებას საჭიროებს.",
  "Recipe · Advisor": "რეცეპტი · მრჩეველი", "Maintenance": "ტექმომსახურება", "Ore handling": "მადნის დამუშავება",
  "Advisor can act today": "მრჩეველს დღესვე შეუძლია", "linings, electrodes": "ამონაგი, ელექტროდები", "stockpile moisture": "მადნის საწყობის ტენიანობა",
  "Furnaces vs median, same ore and recipe": "ღუმელები მედიანასთან შედარებით, ერთი და იგივე მადანი და რეცეპტი",
  "₾ / year": "₾ / წელი", "uses less than median": "მედიანაზე ნაკლებს ხარჯავს", "uses more": "მეტს ხარჯავს", "median": "მედიანა",
  "{m} per year above median": "{m} წელიწადში მედიანაზე მეტი", "Better than median": "მედიანაზე უკეთესია", "At the median": "მედიანაზეა",
  "range {a}–{b} · ≈ {x} MWh/t extra · {t} t/year": "დიაპაზონი {a}–{b} · ≈ {x} მგვტ·სთ/ტ ზედმეტი · {t} ტ/წელი",
  "No loss to recover here": "აქ დასაბრუნებელი დანაკარგი არ არის",
  "Show trend over time": "ტრენდის ჩვენება დროში", "Hide trend": "ტრენდის დამალვა", "MWh/t per week": "მგვტ·სთ/ტ კვირაში",
  "rising": "იზრდება", "falling": "მცირდება", "stable": "სტაბილურია", "— this furnace": "— ეს ღუმელი", "- - plant median": "- - ქარხნის მედიანა",
  "Why": "მიზეზი", "Who fixes it": "ვინ გამოასწორებს",
  "Lining age, {m} months": "ამონაგის ასაკი, {m} თვე", "Electrodes on manual": "ელექტროდები ხელით მართვაზე",
  "Wet ore, {d}% moisture": "ნესტიანი მადანი, {d}% ტენიანობა", "Previous tap carry-over": "წინა გამოშვების გავლენა",
  "Unexplained variation": "აუხსნელი ვარიაცია", "Si above what is needed": "Si საჭიროზე მეტია",
  "What we think": "ჩვენი დასკვნა",
  "Furnace {id} loses most to: {label} ({owner}).": "ღუმელი {id} ყველაზე მეტს კარგავს ამის გამო: {label} ({owner}).",
  "The recipe part is what the Advisor can recover, verified in the twin.": "რეცეპტის ნაწილი ის არის, რასაც მრჩეველი დააბრუნებს, ტყუპში გადამოწმებულია.",
  "The recipe part is not twin-checked yet, so none is claimed.": "რეცეპტის ნაწილი ტყუპში ჯერ არ შემოწმებულა, ამიტომ არაფერი არ არის მოთხოვნილი.",
  "A small gap, close to the median. Nothing urgent.": "მცირე სხვაობაა, მედიანასთან ახლოს. გადაუდებელი არაფერია.",
  "This furnace uses less electricity than the median under the same conditions. It is a good reference for the others.": "ეს ღუმელი ერთნაირ პირობებში მედიანაზე ნაკლებ ელექტროენერგიას ხარჯავს. ის კარგი ორიენტირია დანარჩენებისთვის.",
  "No meaningful gap. Nothing to fix here.": "მნიშვნელოვანი სხვაობა არ არის. აქ გასასწორებელი არაფერია.",
  "Fix the recipe part in Advisor": "რეცეპტის ნაწილის გამოსწორება მრჩეველში",
  "Causes are found in the data and must be confirmed by the plant's engineers.": "მიზეზები მონაცემებიდან არის გამოყვანილი და ქარხნის ინჟინრებმა უნდა დაადასტურონ.",
  "Data": "მონაცემები", "Taps analysed": "გაანალიზებული გამოშვება", "Furnaces": "ღუმელები", "Test data from": "სატესტო მონაცემები", "Electricity price": "ელექტროენერგიის ფასი",
  "₾{p} / MWh": "₾{p} / მგვტ·სთ",
  "Model accuracy (MWh/t error)": "მოდელის სიზუსტე (შეცდომა, მგვტ·სთ/ტ)", "Textbook formula": "სახელმძღვანელოს ფორმულა", "Per-furnace average": "ღუმელის საშუალო", "Prediction band coverage": "პროგნოზის ზოლის დაფარვა",
  "How ₾ is calculated": "როგორ ითვლება ₾", "Extra MWh/t vs median": "ზედმეტი მგვტ·სთ/ტ მედიანასთან", "× yearly tons": "× წლიური ტონები", "× electricity price": "× ელექტროენერგიის ფასი", "= ₾ / year": "= ₾ / წელი",
  "Ranking in blind test": "რეიტინგი ბრმა ტესტში", "correct": "სწორია", "partly correct": "ნაწილობრივ სწორია", "Size in blind test": "ზომა ბრმა ტესტში",
  "{r}× of true · conservative": "{r}× რეალურისა · კონსერვატიული", "Driver split": "ფაქტორების განაწილება", "model shares scaled to the gap": "მოდელის წილები დაყვანილია დანაკარგზე",
  // advisor
  "Plan the next charge": "შემდეგი კაზმის დაგეგმვა",
  "Pick a furnace. Today's ore and the furnace's state fill in from the plant data.": "აირჩიეთ ღუმელი. დღევანდელი მადანი და ღუმელის მდგომარეობა ივსება ქარხნის მონაცემებიდან.",
  "Input": "შეყვანა", "Ore batch · last lab analysis": "მადნის პარტია · ბოლო ლაბორატორიული ანალიზი", "Ore form": "მადნის ფორმა",
  "Briquette": "ბრიკეტი", "Lump": "ნატეხოვანი", "Sinter": "აგლომერატი", "Ore weight": "მადნის წონა", "Moisture": "ტენიანობა",
  "More ore fields (CaO, MgO, Al₂O₃, P)": "მადნის დამატებითი ველები (CaO, MgO, Al₂O₃, P)", "Hide more ore fields": "დამატებითი ველების დამალვა",
  "Furnace state": "ღუმელის მდგომარეობა", "Lining age": "ამონაგის ასაკი", "{m} months": "{m} თვე", "Electrodes": "ელექტროდები", "auto": "ავტომატური", "manual": "ხელით",
  "Previous tap": "წინა გამოშვება", "Si {si}% · {t} t": "Si {si}% · {t} ტ", "Current Si target": "Si-ს მიმდინარე სამიზნე",
  "Product spec · SiMn": "პროდუქციის სპეციფიკაცია · SiMn",
  "Get recommendation": "რეკომენდაციის მიღება", "Working…": "მუშავდება…", "Recommendation": "რეკომენდაცია",
  "Choose a furnace and press Get recommendation": "აირჩიეთ ღუმელი და დააჭირეთ „რეკომენდაციის მიღება“",
  "Ore outside known range": "მადანი ცნობილი დიაპაზონის გარეთაა", "No advice for this ore": "ამ მადნისთვის რჩევა არ არის",
  "{f} {v}% is outside {lo}–{hi}%.": "{f} {v}% არ შედის {lo}–{hi}% დიაპაზონში.", "{f} is missing.": "{f} არ არის მითითებული.",
  "The model has not seen ore like this, so it stays silent. Use the usual recipe.": "მოდელს ასეთი მადანი არ უნახავს, ამიტომ დუმს. გამოიყენეთ ჩვეული რეცეპტი.",
  "Twin check pending": "ტყუპის შემოწმება ელოდება", "No advice yet": "რჩევა ჯერ არ არის",
  "This furnace has not been tested in the digital twin. Advice appears only after it passes.": "ეს ღუმელი ციფრულ ტყუპში ჯერ არ შემოწმებულა. რჩევა გამოჩნდება მხოლოდ შემოწმების გავლის შემდეგ.",
  "Uncertain prediction": "არასაიმედო პროგნოზი", "No safe saving": "უსაფრთხო დანაზოგი არ არის", "Keep the current target": "დატოვეთ მიმდინარე სამიზნე", "No advice for this charge": "ამ კაზმისთვის რჩევა არ არის",
  "In the twin the safe target barely moves, so FurnaceMind gives no advice here.": "ტყუპში უსაფრთხო სამიზნე თითქმის არ იცვლება, ამიტომ FurnaceMind აქ რჩევას არ იძლევა.",
  "Furnace {f}: {text}": "ღუმელი {f}: {text}",
  "Passed the twin check": "გაიარა ტყუპის შემოწმება", "Set the Si target to": "დააყენეთ Si-ს სამიზნე", "from {x}%": "იყო {x}%",
  "Charge recalculated with the plant's standard formula.": "კაზმი გადათვლილია ქარხნის სტანდარტული ფორმულით.",
  "Charge, kg": "კაზმი, კგ", "Usual": "ჩვეული", "New": "ახალი", "Change": "ცვლილება", "Ore": "მადანი", "Coke": "კოქსი", "Quartzite": "კვარციტი", "Flux": "ფლუსი",
  "Predicted for this charge": "პროგნოზი ამ კაზმისთვის", "Electricity": "ელექტროენერგია", "Metal": "ლითონი", "Risk Si < 16%": "რისკი Si < 16%",
  "± {x} · spec {a}–{b}": "± {x} · სპეც. {a}–{b}", "± {x} MWh/t": "± {x} მგვტ·სთ/ტ", "spec ≥ {x}": "სპეც. ≥ {x}", "not predicted": "არ არის პროგნოზირებული",
  "{x} t": "{x} ტ", "per tap": "გამოშვებაზე", "limit {x}%": "ლიმიტი {x}%",
  "Verified in twin": "გადამოწმებულია ტყუპში", "500-tap average: −{p}% electricity · {s}% in spec": "500 გამოშვების საშუალო: −{p}% ელექტროენერგია · {s}% სპეციფიკაციაში",
  "Why: {x}": "რატომ: {x}",
  "Accept": "დადასტურება", "Reject": "უარყოფა", "Why reject? One tap helps the pilot learn.": "რატომ უარყოფთ? ერთი შეხება ეხმარება პილოტს ისწავლოს.",
  "Ore looks different": "მადანი განსხვავებულია", "Furnace unstable": "ღუმელი არამდგრადია", "Grade risk too high": "ხარისხის რისკი მაღალია", "Other": "სხვა",
  "Accepted · logged for this shift": "დადასტურებულია · ჩაწერილია ამ ცვლაში", "Rejected · {r} · logged": "უარყოფილია · {r} · ჩაწერილია", "Undo": "გაუქმება",
  "Show Si history for this furnace": "Si-ს ისტორიის ჩვენება ამ ღუმელისთვის", "Hide Si history": "Si-ს ისტორიის დამალვა",
  "Si per tap, last {n} · lab result": "Si გამოშვებაზე, ბოლო {n} · ლაბორატორიული შედეგი", "predicted vs actual error: ± {x}": "პროგნოზისა და ფაქტის შეცდომა: ± {x}",
  "spec limit {x}%": "სპეციფიკაციის ზღვარი {x}%", "- - current target": "- - მიმდინარე სამიზნე", "new target": "ახალი სამიზნე", "gap above red line = safety margin": "წითელ ხაზზე ზემოთ სხვაობა = უსაფრთხოების მარაგი",
  "Advice only. The operator decides.": "მხოლოდ რჩევაა. გადაწყვეტილებას ოპერატორი იღებს.",
  "Safety rules": "უსაფრთხოების წესები", "Max recipe change": "რეცეპტის მაქს. ცვლილება", "Ore range accepted": "მადნის დასაშვები დიაპაზონი", "seen in history, {a}–{b}%": "ისტორიაში ნანახი, {a}–{b}%",
  "Risk Si below 16%": "რისკი Si 16%-ზე ქვემოთ", "no advice": "რჩევა არ არის",
  "Twin results, 500 taps each": "ტყუპის შედეგები, თითო 500 გამოშვება", "−{x} MWh/t · {s}% in spec": "−{x} მგვტ·სთ/ტ · {s}% სპეციფიკაციაში", "no saving": "დანაზოგი არ არის", "Other furnaces": "სხვა ღუმელები", "not checked yet": "ჯერ არ შემოწმებულა",
  "Checking in twin…": "მოწმდება ტყუპში…",
  "Passed the twin check · stored result": "გაიარა ტყუპის შემოწმება · შენახული შედეგი",
  "Not safe for this ore": "ამ მადნისთვის არაუსაფრთხოა",
  "In the twin this target was not safe for this ore, so FurnaceMind gives no advice. Use the usual recipe.": "ტყუპში ეს სამიზნე ამ მადნისთვის არაუსაფრთხო აღმოჩნდა, ამიტომ FurnaceMind რჩევას არ იძლევა. გამოიყენეთ ჩვეული რეცეპტი.",
  "In the twin this target saved no electricity for this ore, so FurnaceMind gives no advice here.": "ტყუპში ამ მადნისთვის ეს სამიზნე ელექტროენერგიას არ ზოგავს, ამიტომ FurnaceMind აქ რჩევას არ იძლევა.",
  "Twin check unavailable": "ტყუპის შემოწმება მიუწვდომელია",
  "The live twin check did not finish and this furnace has no stored result, so FurnaceMind gives no advice. Use the usual recipe.": "ტყუპის ცოცხალი შემოწმება ვერ დასრულდა და ამ ღუმელისთვის შენახული შედეგი არ არის, ამიტომ FurnaceMind რჩევას არ იძლევა. გამოიყენეთ ჩვეული რეცეპტი.",
  "Target: set the Si target to": "სამიზნე: დააყენეთ Si-ს სამიზნე",
  "Si · expected result": "Si · მოსალოდნელი შედეგი",
  "target {t}% · ± {x}": "სამიზნე {t}% · ± {x}",
  "usual {x}": "ჩვეული {x}",
  "Limited to ±{m}% of the usual charge, the range the model was fitted on: {l}. The expected result may differ from the target.": "შეზღუდულია ჩვეული კაზმის ±{m}%-ით, ანუ დიაპაზონით, რომელზეც მოდელია დაწვრთნილი: {l}. მოსალოდნელი შედეგი შეიძლება სამიზნისგან განსხვავდებოდეს.",
  "Passed in twin for this ore: −{p}% electricity · {x} of {n} test taps in spec": "ამ მადნისთვის ტყუპში გაიარა: −{p}% ელექტროენერგია · {n} სატესტო გამოშვებიდან {x} სპეციფიკაციაშია",
  "Verified on the last recorded ore: −{p}% electricity · {x} of {n} test taps in spec (stored run, live check unavailable)": "გადამოწმებულია ბოლო ჩაწერილ მადანზე: −{p}% ელექტროენერგია · {n} სატესტო გამოშვებიდან {x} სპეციფიკაციაშია (შენახული შედეგი, ცოცხალი შემოწმება მიუწვდომელია)",
  "−{x} MWh/t · {k} of {n} test taps in spec": "−{x} მგვტ·სთ/ტ · {n} სატესტო გამოშვებიდან {k} სპეციფიკაციაშია",
  "the last {n} lab results averaged Si {m}%, {a} of {n} at or above the 16% limit; the twin held the grade at the lower target ({x} of {t} test taps in spec).": "ბოლო {n} ლაბორატორიულმა შედეგმა საშუალოდ Si {m}% აჩვენა, {a}/{n} 16%-იან ზღვარზე ან მასზე მაღალია; ტყუპმა ხარისხი შეინარჩუნა დაბალ სამიზნეზე ({t} სატესტო გამოშვებიდან {x} სპეციფიკაციაშია).",
  "Saved so far · per tonne of metal, grade held": "ჯერჯერობით დაზოგილია · ტონა ლითონზე გადათვლით, ხარისხი შენარჩუნებულია",
  "{d} MWh/t × {t} t of FurnaceMind metal": "{d} მგვტ·სთ/ტ × {t} ტ FurnaceMind-ის ლითონი",
  "Metal, t": "ლითონი, ტ",
  "MWh/t": "მგვტ·სთ/ტ",
  "in spec: {a} of {b}": "სპეციფიკაციაში: {a} / {b}",
  "−{x} MWh/t · {k} of {n} in spec": "−{x} მგვტ·სთ/ტ · {n}-დან {k} სპეციფიკაციაშია",
  "in spec {a} → {b} of {n}, furnace {f}": "სპეციფიკაციაში {a} → {b} {n}-დან, ღუმელი {f}",
  "{x}/t · {k} of {n} in spec": "{x}/ტ · {n}-დან {k} სპეციფიკაციაშია",
  "{x} MWh · ₾{y}": "{x} მგვტ·სთ · ₾{y}",
  "Cut quartzite to the minimum": "კვარციტის შემცირება მინიმუმამდე",
  "Si risk rises": "Si-ს რისკი იზრდება",
  "Pilot log": "პილოტის ჟურნალი", "Recommendations shown": "ნაჩვენები რეკომენდაციები", "Accepted": "დადასტურებული", "Rejected, top reason": "უარყოფილი, მთავარი მიზეზი", "Predicted vs lab Si": "პროგნოზირებული და ლაბორატორიული Si",
  // twin
  "First in the twin, then in the furnace": "ჯერ ტყუპში, მერე ღუმელში",
  "The twin is a computer copy of the plant. Same furnace {f}, same ore, {n} taps: the usual Si target against FurnaceMind’s.": "ციფრული ტყუპი ქარხნის კომპიუტერული ასლია. იგივე ღუმელი {f}, იგივე მადანი, {n} გამოშვება: Si-ს ჩვეული სამიზნე FurnaceMind-ის სამიზნის წინააღმდეგ.",
  "Play": "ჩართვა", "Pause": "პაუზა", "Replay": "გამეორება", "Usual recipe": "ჩვეული რეცეპტი", "Si target {x}%": "Si-ს სამიზნე {x}%", "Taps": "გამოშვება", "MWh": "მგვტ·სთ",
  "Si per tap · spec 16–19%": "Si გამოშვებაზე · სპეც. 16–19%", "below 16%: {a} of {b}": "16%-ზე ქვემოთ: {a} / {b}",
  "one furnace · {n} taps ≈ {m} months": "ერთი ღუმელი · {n} გამოშვება ≈ {m} თვე",
  "Every idea is tested. Unsafe ones are blocked.": "ყოველი იდეა მოწმდება. სახიფათოები იბლოკება.",
  "What the twin showed": "რა აჩვენა ტყუპმა", "Result": "შედეგი", "Decision": "გადაწყვეტილება",
  "Lower Si target, furnace {f}": "Si-ს სამიზნის შემცირება, ღუმელი {f}", "Less electricity, grade held": "ნაკლები ელექტროენერგია, ხარისხი შენარჩუნებულია", "Target barely moves": "სამიზნე თითქმის არ იცვლება",
  "Passed": "გაიარა", "Blocked": "დაბლოკილია", "Cut coke {a}–{b}%": "კოქსის შემცირება {a}–{b}%", "Metal drops below spec": "ლითონი სპეციფიკაციაზე დაბლა ეცემა",
  "Si < 16 risk {a} → {b}": "Si < 16 რისკი {a} → {b}",
  "Model status": "მოდელის სტატუსი", "Twin calibrated to Zestafoni": "ტყუპი დაკალიბრებულია ზესტაფონზე", "Blind test passed": "ბრმა ტესტი გავლილია", "Blind test not passed": "ბრმა ტესტი ვერ გაიარა",
  "Null test passed": "ნულოვანი ტესტი გავლილია", "Null test not passed": "ნულოვანი ტესტი ვერ გაიარა", "Tested furnaces: {l}": "შემოწმებული ღუმელები: {l}",
  "Twin vs Zestafoni": "ტყუპი და ზესტაფონი", "Twin": "ტყუპი", "Plant": "ქარხანა",
  "Electricity, MWh/t": "ელექტროენერგია, მგვტ·სთ/ტ", "Metal per tap, t": "ლითონი გამოშვებაზე, ტ", "Slag per tap, t": "წიდა გამოშვებაზე, ტ", "Off-spec taps": "სპეციფიკაციის გარეთ გამოშვება", "rare": "იშვიათი", "Taps per day": "გამოშვება დღეში",
  "What the model found vs the truth": "რა იპოვა მოდელმა და რა არის სინამდვილე", "Found": "ნაპოვნი", "Truth": "სინამდვილე", "Worst furnaces": "ყველაზე ცუდი ღუმელები",
  "Broken electrode effect": "გატეხილი ელექტროდის ეფექტი", "Lining aging effect": "ამონაგის დაძველების ეფექტი", "Furnace inefficiency size": "ღუმელის არაეფექტურობის ზომა",
  "Accuracy": "სიზუსტე", "Null test gap": "ნულოვანი ტესტის სხვაობა", "Error, textbook formula": "შეცდომა, სახელმძღვანელოს ფორმულა", "Error, FurnaceMind": "შეცდომა, FurnaceMind",
  "Band coverage, MWh/t": "ზოლის დაფარვა, მგვტ·სთ/ტ", "Band coverage, Si": "ზოლის დაფარვა, Si", "Band coverage, Mn": "ზოლის დაფარვა, Mn",
  "{x} MWh/t": "{x} მგვტ·სთ/ტ", "Raw twin results, 500 taps": "ტყუპის ნედლი შედეგები, 500 გამოშვება",
  "Furnace {f}, Si target only": "ღუმელი {f}, მხოლოდ Si-ს სამიზნე", "Furnace {f}, model recipe": "ღუმელი {f}, მოდელის რეცეპტი", "{x}/t · {s}% in spec": "{x}/ტ · {s}% სპეციფიკაციაში",
  "Honest limits": "გულწრფელი შეზღუდვები",
  "The model alone overstates savings about {x}×, so we only show twin-verified numbers.": "მხოლოდ მოდელი დანაზოგს დაახლოებით {x}-ჯერ გადაჭარბებით აფასებს, ამიტომ მხოლოდ ტყუპში გადამოწმებულ რიცხვებს ვაჩვენებთ.",
  "It finds the right causes but underestimates their size, so ₾ figures are conservative.": "ის სწორ მიზეზებს პოულობს, მაგრამ მათ ზომას ნაკლებად აფასებს, ამიტომ ₾-ში მოცემული თანხები კონსერვატიულია.",
  "Only furnaces {l} are tested so far.": "ჯერჯერობით შემოწმებულია მხოლოდ ღუმელები {l}.",
  "The twin is built on our assumptions. Real data in the pilot replaces them.": "ტყუპი ჩვენს დაშვებებს ეფუძნება. პილოტში რეალური მონაცემები მათ ჩაანაცვლებს.",
};
const MON_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MON_KA = ["იან", "თებ", "მარ", "აპრ", "მაი", "ივნ", "ივლ", "აგვ", "სექ", "ოქტ", "ნოე", "დეკ"];

type Ctx = { loc: Loc; setLoc: (l: Loc) => void; tr: (s: string) => string; tf: (s: string, p?: Record<string, string | number>) => string; mon: (iso: string) => string };
const C = createContext<Ctx | null>(null);

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [loc, setLocState] = useState<Loc>("en");
  useEffect(() => {
    try { const s = localStorage.getItem(KEY); if (s === "ka" || s === "en") setLocState(s); } catch { /* storage unavailable */ }
  }, []);
  useEffect(() => { document.documentElement.lang = loc; }, [loc]);
  const setLoc = useCallback((l: Loc) => { setLocState(l); try { localStorage.setItem(KEY, l); } catch { /* ignore */ } }, []);
  const tr = useCallback((s: string) => (loc === "ka" ? KA[s] ?? s : s), [loc]);
  const tf = useCallback((s: string, p: Record<string, string | number> = {}) => tr(s).replace(/\{(\w+)\}/g, (_, k) => (k in p ? String(p[k]) : `{${k}}`)), [tr]);
  const mon = useCallback((iso: string) => {
    const d = new Date(iso.replace(" ", "T"));
    return `${(loc === "ka" ? MON_KA : MON_EN)[d.getMonth()]} ${d.getFullYear()}`;
  }, [loc]);
  return <C.Provider value={{ loc, setLoc, tr, tf, mon }}>{children}</C.Provider>;
}

export function useT(): Ctx {
  const c = useContext(C);
  if (!c) throw new Error("useT outside LocaleProvider");
  return c;
}

export const missingKa = (keys: string[]) => keys.filter((k) => !(k in KA));
