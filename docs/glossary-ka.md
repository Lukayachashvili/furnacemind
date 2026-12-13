# Georgian terminology used in the FurnaceMind interface

How each term was chosen. **Confirmed** = the exact word appears in a Georgian environmental document of a Zestafoni silicomanganese plant
(nea.gov.ge, public file 10310). **Standard** = ordinary technical Georgian that I could not look up on the web in this session; please have a
Georgian metallurgist or the plant check these. **Unverified** = my best choice, no source found.

| English | Georgian | Status |
|---|---|---|
| ferroalloy plant | ფეროშენადნობთა ქარხანა | Confirmed (ფეროშენადნობი; "ფეროშენადნობთა ქარხანა" also in matsne.gov.ge titles) |
| silicomanganese | სილიკომანგანუმი (SiMn) | Confirmed |
| furnace | ღუმელი (ore-thermal furnace: მადანთერმული ღუმელი) | Confirmed |
| electrode | ელექტროდი | Confirmed |
| slag | წიდა | Confirmed |
| ore | მადანი | Confirmed |
| coke | კოქსი | Confirmed |
| quartzite | კვარციტი | Confirmed |
| charge (furnace burden) | **კაზმი** (the document uses საკაზმე განყოფილება = charge section). Not the Russian loan "შიხტა" | Confirmed |
| tap / tapping | გამოშვება (ლითონის და წიდის გამოშვება) | Confirmed |
| casting | ჩამოსხმა | Confirmed (not used in the UI) |
| smelting section | სადნობი განყოფილება | Confirmed (not used in the UI) |
| flux | ფლუსი | Standard |
| sinter | აგლომერატი | Standard |
| briquette | ბრიკეტი | Standard |
| lump (ore) | ნატეხოვანი | Unverified |
| moisture | ტენიანობა | Standard |
| median | მედიანა | Standard |
| MWh | მგვტ·სთ (მეგავატ-საათი) | Standard |
| tonne | ტ | Standard |
| spec (specification) | სპეციფიკაცია / სპეც. | Standard |
| **lining (furnace lining)** | **ამონაგი** | **Unverified: not found in the plant document or by search. Check.** |
| **digital twin** | **ციფრული ტყუპი** | **Unverified: widely used, no source found in this session. Check.** |
| recovery (Mn recovery) | ამოღება (not used as a heading; the UI avoids the term) | Unverified |
| downtime | მოცდენა | Standard |
| pilot | პილოტი | Standard |
| audit / advisor | აუდიტი / მრჩეველი | Standard |
| blind test / null test | ბრმა ტესტი / ნულოვანი ტესტი | Unverified (coined for this project) |
| Si target | Si-ს სამიზნე | Standard (element symbols kept: Si, Mn, P, C, MnO, SiO₂ …) |

Notes
- Element symbols and oxide formulas stay Latin, as in Georgian technical writing.
- ₾ is the lari sign. The number format is unchanged (thousands separated by commas).
- Strings live in `frontend/src/lib/i18n.tsx` (dictionary keyed by the English text). A missing key falls back to English.
- Free text produced by the model (for example a model warning) is not translated.
