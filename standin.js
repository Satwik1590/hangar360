// Planes without a 3D model of their own borrow the closest real model of the same kind (key = plane, value = the
// plane whose model is used). The site calls these look-alikes, and always paints them, which covers
// airline names and logos (see paint.js). fgmodel.js fits their wings to the real wingspan.
window.STANDIN=(()=>{const g={
'F-22 Raptor':['F-47 (NGAD)','F/A-XX','J-35 / FC-31','J-36 (6th gen)','AMCA','FCAS / NGF','GCAP / Tempest','KF-21 Boramae','TF Kaan'],
'F-35B Lightning II':['Su-75 Checkmate','YFQ-42A CCA','YFQ-44A Fury CCA','MQ-28 Ghost Bat','Kizilelma'],'U-2 Dragon Lady':['RQ-4 Global Hawk'],'Su-57 Felon':['J-20 Mighty Dragon'],
'F-15C Eagle':['F-15EX Eagle II','F/A-18E/F Super Hornet','EA-18G Growler','F-14 Tomcat','MiG-31BM Foxhound','MiG-25 Foxbat'],
'Su-27 Flanker':['Su-35S Flanker-E','Su-30MKI','Su-34 Fullback','J-16'],
'F-16 Block 70 Viper':['JF-17 Thunder Block III','F-2','T-50 / FA-50'],'F-4 Phantom II':['Tornado IDS'],
'Eurofighter Typhoon':['TEDBF','Rafale F4'],'Mirage 2000':['Tejas Mk1A'],'Gripen E':['Tejas Mk2 (MWF)','J-10C Vigorous Dragon'],'Mirage III':['Kfir C2','Avro Vulcan'],
'Harrier GR.3':['AV-8B Harrier II'],'BAE Hawk':['Hurjet','HAL HJT-36 Yashas'],'P-51 Mustang':['A6M Zero','Pilatus PC-7 Mk II'],'F-104 Starfighter':['X-59 QueSST'],
'B-2 Spirit':['B-21 Raider','PAK DA','H-20','JetZero Z4'],'B-1B Lancer':['Tu-160 Blackjack','Tu-22M3 Backfire'],'B-52H Stratofortress':['H-6K'],
'MQ-9 Reaper':['Wing Loong II','Bayraktar TB2'],
'AH-64E Apache':['Ka-52 Alligator'],'Boeing 707':['E-3 Sentry AWACS'],'Boeing 737-800':['E-7 Wedgetail','Boeing 737 MAX 8'],'Boeing 767-300ER':['KC-46 Pegasus'],
'Il-76':['C-17 Globemaster III','C-5M Super Galaxy','A-50 Mainstay','Y-20 Kunpeng','Embraer KC-390'],'An-225 Mriya':['An-124 Ruslan'],'C-130J Super Hercules':['KJ-500','A400M Atlas'],
'Bombardier CRJ900':['GlobalEye','Boeing 727','COMAC ARJ21 / C909','Gulfstream G700','Bombardier Global 7500','Cessna Citation CJ4','Learjet 75'],
'Boeing 777-300ER':['Boeing 777-9 (777X)'],'Boeing 787-9 Dreamliner':['Airbus A350-1000','COMAC C929'],'Airbus A300':['Airbus A330-900neo','Airbus Beluga XL'],
'Airbus A320neo':['Airbus A220-300','Airbus A321XLR','Airbus ZEROe (hydrogen)','Embraer E195-E2','COMAC C919','Sukhoi Superjet 100','Irkut MC-21'],
'De Havilland Dash 8-400':['ATR 72-600'],'Concorde':['Tupolev Tu-144','Boom Overture'],'Pilatus PC-12':['Cessna 172 Skyhawk']},m={};
for(const k in g)g[k].forEach(n=>m[n]=k);return m})();
