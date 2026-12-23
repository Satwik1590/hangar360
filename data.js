// Approximate public figures. Fields:
// name, maker, country, category, status(R retired / A active / P planned or in development / X cancelled before it flew), first flight,
// length m, span m, max takeoff t, top speed km/h, range km, ceiling km, crew, passengers, engines, shape,
// agility 1-10, radar km, longest air-to-air missile km, frontal RCS m2, electronic warfare 1-10
window.RAW = `
F-22 Raptor|Lockheed Martin|USA|Fighter|A|1997|18.9|13.6|38|2414|2960|19.8|1|0|2|st|10|210|160|0.0001|9
F-35A Lightning II|Lockheed Martin|USA|Fighter|A|2006|15.7|10.7|31.8|1930|2220|15.2|1|0|1|st1|7|180|160|0.001|10
F-35B Lightning II|Lockheed Martin|USA|Fighter|A|2008|15.6|10.7|27.2|1930|1670|15.2|1|0|1|st1|6|180|160|0.001|10
F-47 (NGAD)|Boeing|USA|Fighter|P|2028|21|14|45|2700|3800|20|1|0|2|st|9|300|200|0.00005|10
F/A-XX|TBD|USA|Fighter|P|2032|20|14|40|2200|3000|18|1|0|2|st|8|280|200|0.0001|10
F-15EX Eagle II|Boeing|USA|Fighter|A|2021|19.4|13|36.7|3017|3900|18.3|2|0|2|f|8|200|160|10|9
F-15C Eagle|McDonnell Douglas|USA|Fighter|A|1972|19.4|13|30.8|3017|3450|20|1|0|2|f|9|160|160|10|7
F-16 Block 70 Viper|Lockheed Martin|USA|Fighter|A|1974|15.1|9.96|19.2|2120|4220|15.2|1|0|1|f1|9|150|160|1.2|8
F/A-18E/F Super Hornet|Boeing|USA|Fighter|A|1995|18.3|13.6|29.9|1915|2346|15|1|0|2|f|8|160|160|1|9
EA-18G Growler|Boeing|USA|Electronic warfare|A|2006|18.3|13.6|29.9|1915|1700|15|2|0|2|f|7|160|160|1|10
F-14 Tomcat|Grumman|USA|Fighter|R|1970|19.1|19.5|33.7|2485|2960|15.2|2|0|2|sw|7|190|190|12|6
F-4 Phantom II|McDonnell Douglas|USA|Fighter|R|1958|19.2|11.7|28|2370|2600|18.1|2|0|2|f|5|80|50|12|4
F-117 Nighthawk|Lockheed|USA|Attack|R|1981|20.1|13.2|23.8|993|1720|13.7|1|0|2|st|3|0|0|0.003|5
F-104 Starfighter|Lockheed|USA|Fighter|R|1954|16.7|6.4|13.2|2125|2620|15|1|0|1|f1|4|40|18|5|2
F-86 Sabre|North American|USA|Fighter|R|1947|11.4|11.3|8.2|1106|2454|15|1|0|1|f1|6|0|0|5|1
P-51 Mustang|North American|USA|Fighter|R|1940|9.8|11.3|5.5|703|2700|12.8|1|0|1|ww2|6|0|0|8|0
Spitfire|Supermarine|UK|Fighter|R|1936|9.1|11.2|3.0|595|760|11.1|1|0|1|ww2|7|0|0|8|0
Bf 109|Messerschmitt|Germany|Fighter|R|1935|9|9.9|3.4|640|850|12|1|0|1|ww2|7|0|0|8|0
A6M Zero|Mitsubishi|Japan|Fighter|R|1939|9.1|12|2.8|533|3100|10|1|0|1|ww2|8|0|0|8|0
Me 262|Messerschmitt|Germany|Fighter|R|1942|10.6|12.5|7.1|900|1050|11.4|1|0|2|ww2|5|0|0|8|0
A-10C Thunderbolt II|Fairchild Republic|USA|Attack|A|1972|16.3|17.5|23|706|4150|13.7|1|0|2|a10|5|0|0|25|6
AV-8B Harrier II|McDonnell Douglas|USA|Attack|A|1978|14.1|9.3|14.1|1083|2200|15|1|0|1|f1|6|80|50|8|5
SR-71 Blackbird|Lockheed|USA|Reconnaissance|R|1964|32.7|16.9|78|3540|5400|25.9|2|0|2|sr|2|0|0|10|7
U-2 Dragon Lady|Lockheed|USA|Reconnaissance|A|1955|19.2|31.4|18|805|10300|21.3|1|0|1|glider|2|0|0|10|8
B-2 Spirit|Northrop Grumman|USA|Bomber|A|1989|21|52.4|170.6|1010|11100|15.2|2|0|4|fw|2|0|0|0.0001|9
B-21 Raider|Northrop Grumman|USA|Bomber|P|2023|20|45|80|1000|9000|15|2|0|2|fw|2|0|0|0.00005|10
B-52H Stratofortress|Boeing|USA|Bomber|A|1952|48.5|56.4|219|1047|14080|15.2|5|0|8|b52|1|0|0|100|7
B-1B Lancer|Rockwell|USA|Bomber|A|1974|44.5|41.8|216|1335|9400|18|4|0|4|sw|2|0|0|10|8
B-17 Flying Fortress|Boeing|USA|Bomber|R|1935|22.7|31.6|29.7|462|3219|10.8|10|0|4|ww2b|1|0|0|80|0
E-3 Sentry AWACS|Boeing|USA|AEW&C|A|1976|46.6|44.4|147|855|7400|12.5|20|0|4|awacs|1|400|0|100|9
E-7 Wedgetail|Boeing|Australia|AEW&C|A|2004|33.6|35.8|77.6|955|6500|12.5|12|0|2|awacs|1|600|0|80|9
KC-46 Pegasus|Boeing|USA|Tanker|A|2015|50.5|48.1|188|915|11830|12.2|3|0|2|al|1|0|0|100|5
C-17 Globemaster III|Boeing|USA|Transport|A|1991|53|51.7|265|830|4480|13.7|3|102|4|tr|1|0|0|100|5
C-130J Super Hercules|Lockheed Martin|USA|Transport|A|1996|29.8|40.4|79.4|670|3300|8.6|3|92|4|tp4|2|0|0|60|4
C-5M Super Galaxy|Lockheed|USA|Transport|A|1968|75.3|67.9|381|932|8900|10.9|7|73|4|tr|1|0|0|150|4
V-22 Osprey|Bell Boeing|USA|Transport|A|1989|17.5|14|27.4|565|1627|7.9|3|24|2|tilt|3|0|0|20|4
MQ-9 Reaper|General Atomics|USA|Drone|A|2001|11|20|4.8|482|1850|15.2|0|0|1|uav|1|0|0|1|3
RQ-4 Global Hawk|Northrop Grumman|USA|Drone|A|1998|14.5|39.9|14.6|629|22780|18.3|0|0|1|uav|1|0|0|2|5
YFQ-42A CCA|General Atomics|USA|Drone|P|2025|9|7|6|1100|1500|15|0|0|1|st1|7|120|160|0.01|7
YFQ-44A Fury CCA|Anduril|USA|Drone|P|2025|6|5|2.5|1050|1200|15|0|0|1|st1|7|100|160|0.01|6
MQ-28 Ghost Bat|Boeing|Australia|Drone|P|2021|11.7|7.3|4|1000|3700|13|0|0|1|st1|7|120|120|0.01|7
X-59 QueSST|Lockheed Martin|USA|Experimental|P|2025|30.4|9|11.7|1510|1500|16.8|1|0|1|xjet|3|0|0|10|0
AH-64E Apache|Boeing|USA|Helicopter|A|1975|17.7|14.6|10.4|293|476|6.4|2|0|2|heli|3|8|8|3|6
UH-60 Black Hawk|Sikorsky|USA|Helicopter|A|1974|19.8|16.4|10.7|357|590|5.8|4|11|2|heli|3|0|0|5|4
Su-57 Felon|Sukhoi|Russia|Fighter|A|2010|20.1|14.1|35|2140|3500|20|1|0|2|st|10|400|300|0.1|8
Su-35S Flanker-E|Sukhoi|Russia|Fighter|A|2008|21.9|15.3|34.5|2400|3600|18|1|0|2|f|10|400|200|10|8
Su-30MKI|Sukhoi / HAL|India|Fighter|A|1997|21.9|14.7|38.8|2120|3000|17.3|2|0|2|f|10|200|160|15|8
Su-27 Flanker|Sukhoi|Russia|Fighter|A|1977|21.9|14.7|30|2500|3530|19|1|0|2|f|9|100|110|15|5
Su-34 Fullback|Sukhoi|Russia|Attack|A|1990|23.3|14.7|45.1|1900|4000|17|2|0|2|f|6|200|110|15|7
Su-25 Frogfoot|Sukhoi|Russia|Attack|A|1975|15.5|14.4|19.3|975|1000|7|1|0|2|a10|5|0|0|20|3
Su-75 Checkmate|Sukhoi|Russia|Fighter|P|2026|17.5|11.8|26|2200|2900|16.5|1|0|1|st1|8|300|200|0.1|7
MiG-31BM Foxhound|Mikoyan|Russia|Interceptor|A|1975|22.7|13.5|46.2|3000|3000|20.6|2|0|2|f|3|320|300|15|7
MiG-29 Fulcrum|Mikoyan|Russia|Fighter|A|1977|17.4|11.4|18|2400|1430|18|1|0|2|f|9|100|110|5|5
MiG-25 Foxbat|Mikoyan|Russia|Interceptor|R|1964|19.8|14|36.7|3000|1730|20.7|1|0|2|f|2|100|50|25|3
MiG-21 Fishbed|Mikoyan|USSR|Fighter|R|1955|14.5|7.15|10.4|2175|1210|17.8|1|0|1|d|6|30|20|3|2
MiG-15|Mikoyan|USSR|Fighter|R|1947|10.1|10.1|6.1|1076|1330|15.5|1|0|1|f1|6|0|0|5|1
Tu-160 Blackjack|Tupolev|Russia|Bomber|A|1981|54.1|55.7|275|2220|12300|16|4|0|4|sw|1|0|0|15|7
Tu-95 Bear|Tupolev|Russia|Bomber|A|1952|46.2|50.1|188|925|15000|13.7|7|0|4|tu95|1|0|0|100|5
Tu-22M3 Backfire|Tupolev|Russia|Bomber|A|1969|42.5|34.3|126|2300|6800|13.3|4|0|2|sw|2|0|0|15|6
PAK DA|Tupolev|Russia|Bomber|P|2029|30|50|150|1000|12000|15|4|0|4|fw|1|0|0|0.01|8
A-50 Mainstay|Beriev|Russia|AEW&C|A|1978|46.6|50.5|190|800|5000|10.2|15|0|4|awacs|1|650|0|100|8
Il-76|Ilyushin|Russia|Transport|A|1971|46.6|50.5|210|900|4400|13|5|140|4|tr|1|0|0|100|3
An-124 Ruslan|Antonov|Ukraine|Transport|A|1982|68.9|73.3|402|865|5400|12|6|88|4|tr|1|0|0|150|3
An-225 Mriya|Antonov|Ukraine|Transport|R|1988|84|88.4|640|850|15400|11|6|0|6|tr|1|0|0|200|2
Ka-52 Alligator|Kamov|Russia|Helicopter|A|1997|13.5|14.5|10.8|300|460|5.5|2|0|2|heli|3|10|10|3|5
Mi-24 Hind|Mil|Russia|Helicopter|A|1969|17.5|17.3|12|335|450|4.9|3|8|2|heli|2|0|0|6|3
J-20 Mighty Dragon|Chengdu|China|Fighter|A|2011|21.2|13|37|2100|5500|20|1|0|2|stc|8|250|300|0.05|8
J-35 / FC-31|Shenyang|China|Fighter|P|2012|17.3|11.5|28|2200|4000|16|1|0|2|st|8|220|200|0.03|8
J-36 (6th gen)|Chengdu|China|Fighter|P|2024|22|20|50|2200|5000|18|2|0|3|fw|5|350|300|0.0001|9
J-16|Shenyang|China|Fighter|A|2011|21.9|14.7|35|2450|3900|17|2|0|2|f|9|220|300|10|9
J-10C Vigorous Dragon|Chengdu|China|Fighter|A|1998|16.9|9.8|19.3|2200|1850|18|1|0|1|cd|8|170|200|2|7
JF-17 Thunder Block III|PAC / Chengdu|Pakistan|Fighter|A|2003|14.9|9.5|12.5|1910|2040|16.9|1|0|1|f1|7|150|150|3|6
H-6K|Xian|China|Bomber|A|1959|34.8|33|76|1050|6000|12.8|4|0|2|al|1|0|0|80|5
H-20|Xian|China|Bomber|P|2028|20|45|200|1000|8500|15|2|0|4|fw|1|0|0|0.001|8
Y-20 Kunpeng|Xian|China|Transport|A|2013|47|45|220|920|7800|13|3|0|4|tr|1|0|0|100|3
KJ-500|Shaanxi|China|AEW&C|A|2014|34|38|61|550|5700|10.4|10|0|4|tp4|1|470|0|60|8
Wing Loong II|AVIC|China|Drone|A|2017|11|20.5|4.2|370|4000|9|0|0|1|uav|1|0|0|1|2
Tejas Mk1A|HAL|India|Fighter|A|2001|13.2|8.2|13.5|1980|1850|15.2|1|0|1|d|7|150|160|0.5|7
Tejas Mk2 (MWF)|HAL / ADA|India|Fighter|P|2027|14.6|8.5|17.5|2200|2500|16.5|1|0|1|cd|8|200|160|0.4|8
AMCA|ADA / HAL|India|Fighter|P|2029|18|11.1|25|2600|3240|18|1|0|2|st|9|250|160|0.01|9
TEDBF|ADA / HAL|India|Fighter|P|2032|16.3|11.2|26|2000|2000|16|1|0|2|cd|8|200|160|1|8
Mirage 2000|Dassault|France|Fighter|A|1978|14.4|9.1|17|2530|1550|17|1|0|1|d|7|110|80|1.5|7
Rafale F4|Dassault|France|Fighter|A|1986|15.3|10.9|24.5|1912|3700|15.2|1|0|2|cd|9|200|200|1|10
Mirage III|Dassault|France|Fighter|R|1956|15|8.2|13.7|2350|1200|17|1|0|1|d|5|40|20|3|2
FCAS / NGF|Dassault / Airbus / Indra|Europe|Fighter|X|2029|19|13|40|2200|3500|18|1|0|2|fw|8|300|200|0.0001|10
Eurofighter Typhoon|Eurofighter|Europe|Fighter|A|1994|15.96|10.95|23.5|2495|2900|19.8|1|0|2|cd|10|200|200|0.5|8
Tornado IDS|Panavia|Europe|Attack|R|1974|16.7|13.9|28|2400|3890|15.2|2|0|2|sw|5|100|50|8|6
Harrier GR.3|Hawker Siddeley|UK|Attack|R|1967|14.3|7.7|11.4|1176|3300|15.6|1|0|1|f1|5|0|0|8|2
Avro Vulcan|Avro|UK|Bomber|R|1952|29.6|30.3|77|1038|4170|17|5|0|4|fw|1|0|0|15|3
Concorde|Aerospatiale / BAC|Europe|Airliner|R|1969|61.7|25.6|185|2179|7222|18.3|3|100|4|concorde|1|0|0|50|0
GCAP / Tempest|BAE / Leonardo / Mitsubishi|UK-Italy-Japan|Fighter|P|2027|21|16|45|2400|4000|18|1|0|2|fw|8|400|200|0.0001|10
Gripen E|Saab|Sweden|Fighter|A|2017|15.2|8.6|16.5|2460|2500|16|1|0|1|cd|9|220|200|0.5|10
GlobalEye|Saab|Sweden|AEW&C|A|2018|30.3|28.7|45|900|9000|15.5|6|0|2|bz|1|450|0|30|9
A400M Atlas|Airbus|Europe|Transport|A|2009|45.1|42.4|141|780|8700|11.3|3|116|4|tp4|1|0|0|80|5
F-2|Mitsubishi|Japan|Fighter|A|1995|15.5|11.1|22.1|2124|830|18|1|0|1|f1|7|150|100|2|7
KF-21 Boramae|KAI|South Korea|Fighter|A|2022|16.9|11.2|25.6|2200|2900|16.8|1|0|2|f|8|200|200|0.5|8
T-50 / FA-50|KAI|South Korea|Trainer|A|2002|13.1|9.5|12.3|1840|1850|14.6|2|0|1|f1|7|100|50|1.5|5
TF Kaan|TAI|Turkey|Fighter|P|2024|21|14|27|2200|3000|16.7|1|0|2|st|9|250|200|0.05|8
Hurjet|TAI|Turkey|Trainer|P|2023|13|9.8|8.5|1400|2200|13.7|2|0|1|f1|7|80|50|2|5
Bayraktar TB2|Baykar|Turkey|Drone|A|2014|6.5|12|0.7|220|300|8.2|0|0|1|uav|1|0|0|0.5|1
Kizilelma|Baykar|Turkey|Drone|P|2022|14.7|10|6|1100|900|13.7|0|0|1|st1|7|150|100|0.05|6
Kfir C2|IAI|Israel|Fighter|R|1973|15.6|8.2|16.2|2440|770|17.7|1|0|1|cd|7|50|20|3|3
Embraer KC-390|Embraer|Brazil|Transport|A|2015|35.2|35.05|86.9|988|5820|11|3|80|2|tr|1|0|0|80|4
Wright Flyer|Wright brothers|USA|Historic|R|1903|6.4|12.3|0.34|48|0.26|0.01|1|0|1|biplane|1|0|0|1|0
Boeing 737-800|Boeing|USA|Airliner|A|1997|39.5|35.8|79|876|5765|12.5|2|189|2|al|1|0|0|100|0
Boeing 737 MAX 8|Boeing|USA|Airliner|A|2016|39.5|35.9|82.2|839|6570|12.5|2|210|2|al|1|0|0|100|0
Boeing 747-400|Boeing|USA|Airliner|R|1988|70.6|64.4|396.9|988|13450|13.7|2|416|4|aj|1|0|0|200|0
Boeing 747-8|Boeing|USA|Airliner|A|2010|76.3|68.4|447.7|988|14320|13.1|2|467|4|aj|1|0|0|200|0
Boeing 707|Boeing|USA|Airliner|R|1957|46.6|44.4|151|1000|6700|12.5|3|189|4|aj|1|0|0|100|0
Boeing 727|Boeing|USA|Airliner|R|1963|46.7|32.9|95|1000|4020|12.8|3|189|3|at3|1|0|0|80|0
Boeing 757-200|Boeing|USA|Airliner|R|1982|47.3|38.1|115.7|918|7250|12.8|2|239|2|al|1|0|0|100|0
Boeing 767-300ER|Boeing|USA|Airliner|A|1981|54.9|47.6|186.9|913|11070|13.1|2|269|2|al|1|0|0|100|0
Boeing 777-300ER|Boeing|USA|Airliner|A|2003|73.9|64.8|351.5|945|13650|13.1|2|396|2|al|1|0|0|150|0
Boeing 777-9 (777X)|Boeing|USA|Airliner|P|2020|76.7|71.8|351.5|945|13500|13.1|2|426|2|al|1|0|0|150|0
Boeing 787-9 Dreamliner|Boeing|USA|Airliner|A|2009|62.8|60.1|254|954|14010|13.1|2|296|2|al|1|0|0|120|0
McDonnell Douglas MD-11|McDonnell Douglas|USA|Airliner|R|1990|61.6|51.7|286|945|12670|13.1|2|298|3|at3|1|0|0|120|0
Douglas DC-3|Douglas|USA|Airliner|R|1935|19.7|29|11.4|370|2400|7|3|32|2|prop2|1|0|0|30|0
Lockheed Constellation|Lockheed|USA|Airliner|R|1943|29|37.5|60|607|8700|7.3|5|109|4|ww2b|1|0|0|50|0
Airbus A220-300|Airbus|Canada|Airliner|A|2015|38.7|35.1|70.9|871|6300|12.5|2|160|2|al|1|0|0|90|0
Airbus A320neo|Airbus|Europe|Airliner|A|2014|37.6|35.8|79|871|6300|12|2|194|2|al|1|0|0|100|0
Airbus A321XLR|Airbus|Europe|Airliner|A|2022|44.5|35.8|101|871|8700|12|2|244|2|al|1|0|0|100|0
Airbus A330-900neo|Airbus|Europe|Airliner|A|2017|63.7|64|251|918|13300|12.5|2|300|2|al|1|0|0|130|0
Airbus A350-1000|Airbus|Europe|Airliner|A|2016|73.8|64.8|322|945|16100|13.1|2|410|2|al|1|0|0|130|0
Airbus A380-800|Airbus|Europe|Airliner|A|2005|72.7|79.8|575|1020|15000|13.1|2|853|4|aj|1|0|0|250|0
Airbus A300|Airbus|Europe|Airliner|R|1972|54.1|44.8|171.7|911|7500|12.2|3|266|2|al|1|0|0|100|0
Airbus ZEROe (hydrogen)|Airbus|Europe|Airliner|P|2035|38|36|75|830|3700|12|2|100|2|al|1|0|0|100|0
Airbus Beluga XL|Airbus|Europe|Transport|A|2018|63.1|60.3|227|737|4000|10.7|2|0|2|al|1|0|0|200|0
Embraer E195-E2|Embraer|Brazil|Regional|A|2017|41.5|35.1|61.5|870|4800|12.5|2|146|2|al|1|0|0|80|0
Bombardier CRJ900|Bombardier|Canada|Regional|A|2001|36.2|24.9|38.3|870|2950|12.5|2|90|2|at|1|0|0|70|0
ATR 72-600|ATR|Europe|Regional|A|1988|27.2|27.1|23|510|1528|7.6|2|78|2|tp|1|0|0|40|0
De Havilland Dash 8-400|De Havilland Canada|Canada|Regional|A|1998|32.8|28.4|29.6|667|2040|8.2|2|90|2|tp|1|0|0|40|0
COMAC C919|COMAC|China|Airliner|A|2017|38.9|35.8|77.3|834|5555|12.1|2|192|2|al|1|0|0|100|0
COMAC ARJ21 / C909|COMAC|China|Regional|A|2008|33.5|27.3|43.5|828|3700|11.9|2|105|2|at|1|0|0|80|0
COMAC C929|COMAC|China|Airliner|P|2030|63.8|63.8|245|900|12000|13|2|280|2|al|1|0|0|130|0
Sukhoi Superjet 100|Sukhoi|Russia|Regional|A|2008|29.9|27.8|49.5|870|4578|12.2|2|108|2|al|1|0|0|80|0
Irkut MC-21|Irkut / Yakovlev|Russia|Airliner|P|2017|42.3|35.9|79.3|870|6000|12.5|2|211|2|al|1|0|0|100|0
Tupolev Tu-144|Tupolev|USSR|Airliner|R|1968|65.7|28.8|207|2430|6500|18|3|140|4|concorde|1|0|0|50|0
Boom Overture|Boom Supersonic|USA|Airliner|P|2029|61|32|77|2100|7870|18|2|64|4|concorde|1|0|0|50|0
JetZero Z4|JetZero|USA|Airliner|P|2030|40|46|110|850|9000|13|2|250|2|bwb|1|0|0|60|0
Gulfstream G700|Gulfstream|USA|Business jet|A|2020|33.5|31.4|48.2|982|13890|15.5|4|19|2|bz|1|0|0|30|0
Bombardier Global 7500|Bombardier|Canada|Business jet|A|2016|33.8|31.7|52|982|14260|15.5|4|19|2|bz|1|0|0|30|0
Cessna Citation CJ4|Textron|USA|Business jet|A|2008|16.3|15.5|7.7|835|4010|13.7|1|10|2|bz|1|0|0|15|0
Learjet 75|Bombardier|USA|Business jet|R|2012|17.7|15.5|9.8|861|3778|15.5|2|9|2|bz|1|0|0|15|0
Cessna 172 Skyhawk|Cessna|USA|General aviation|A|1955|8.3|11|1.1|302|1185|4.1|1|3|1|prop1|2|0|0|3|0
Pilatus PC-12|Pilatus|Switzerland|General aviation|A|1991|14.4|16.3|4.7|528|3417|9.1|1|9|1|prop1|2|0|0|5|0
Pilatus PC-7 Mk II|Pilatus|Switzerland|Trainer|A|1992|10.2|10.2|2.7|555|1200|7.6|2|0|1|ww2|5|0|0|4|0
HAL HJT-36 Yashas|HAL|India|Trainer|A|2003|11|10|4.5|750|900|9|2|0|1|f1|5|0|0|3|0
BAE Hawk|BAE Systems|UK|Trainer|A|1974|12.4|9.9|9.1|1028|2520|13.5|2|0|1|f1|6|0|0|3|1
`.trim().split('\n').map((l,i)=>{const f=l.split('|');const n=k=>+f[k];return{id:i,name:f[0],maker:f[1],country:f[2],cat:f[3],status:f[4],year:n(5),len:n(6),span:n(7),mtow:n(8),speed:n(9),range:n(10),ceil:n(11),crew:n(12),pax:n(13),eng:n(14),shape:f[15],agil:n(16),radar:n(17),bvr:n(18),rcs:n(19),ew:n(20)}});
