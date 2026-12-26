// Libreria esercizi: muscolo -> attrezzo -> nomi separati da ";"
// Suffissi: "@t" = si misura a tempo, "@c" = cardio (minuti e km).
const MUSCLES = {
  'Petto': '#ff5a1f', 'Schiena': '#2f6bff', 'Spalle': '#ffc400', 'Bicipiti': '#ff2e7e',
  'Tricipiti': '#b14cff', 'Avambracci': '#c98b5a', 'Quadricipiti': '#c8ff00', 'Femorali': '#19d3a2',
  'Glutei': '#ff7ab8', 'Polpacci': '#7ce0ff', 'Addome': '#ff3b30', 'Total body': '#f2f2ee', 'Cardio': '#00e0ff'
};

const RAW = {
  'Petto': {
    'Bilanciere': 'Panca piana;Panca inclinata;Panca declinata;Panca presa larga;Panca con fermo;Floor press;Spoto press;Guillotine press;Pullover con bilanciere;Svend press con disco',
    'Manubri': 'Distensioni su panca piana;Distensioni su panca inclinata;Distensioni su panca declinata;Distensioni presa neutra;Distensioni alternate;Distensioni a un braccio;Croci su panca piana;Croci su panca inclinata;Croci su panca declinata;Squeeze press;Pullover con manubrio;Floor press con manubri',
    'Cavi': 'Croci ai cavi alti;Croci ai cavi medi;Croci ai cavi bassi;Croci ai cavi su panca piana;Croci ai cavi su panca inclinata;Croci a un cavo;Chest press ai cavi in piedi',
    'Macchina': 'Chest press;Chest press inclinata;Chest press declinata;Chest press convergente;Pectoral machine (pec deck);Panca piana al multipower;Panca inclinata al multipower;Panca declinata al multipower;Dip assistiti (petto)',
    'Corpo libero': 'Piegamenti (push-up);Push-up inclinati;Push-up declinati;Push-up presa larga;Push-up a diamante;Push-up esplosivi;Push-up archer;Push-up su anelli;Dip alle parallele (petto);Croci agli anelli',
    'Kettlebell / Elastico': 'Floor press con kettlebell;Chest press con elastico;Croci con elastico;Push-up con elastico'
  },
  'Schiena': {
    'Bilanciere': 'Stacco da terra;Stacco sumo;Rack pull;Rematore con bilanciere;Rematore presa supina;Rematore Pendlay;Rematore Yates;Rematore T-bar;Seal row;Good morning (lombari);Scrollate con bilanciere',
    'Manubri': 'Rematore con manubrio a un braccio;Rematore con due manubri;Rematore su panca inclinata;Kroc row;Renegade row;Pullover per dorsali;Scrollate con manubri',
    'Cavi': 'Lat machine avanti;Lat machine presa stretta;Lat machine presa supina;Lat machine presa neutra;Lat machine dietro;Lat machine a un braccio;Pulley basso;Pulley basso presa larga;Pulley a un braccio;Pulldown a braccia tese;Rematore alto ai cavi;Scrollate ai cavi',
    'Macchina': 'Pull-down convergente;Rematore alla macchina;Low row;High row;Rematore T-bar con appoggio;Pullover machine;Trazioni assistite;Iperestensioni (panca romana);Iperestensioni inverse;Lower back machine;Rematore al multipower;Scrollate al multipower',
    'Corpo libero': 'Trazioni presa prona;Trazioni presa supina (chin-up);Trazioni presa neutra;Trazioni presa larga;Trazioni zavorrate;Trazioni negative;Muscle-up;Australian pull-up;Rematore agli anelli (TRX);Scapular pull-up;Superman@t',
    'Kettlebell / Elastico': 'Rematore con kettlebell;Gorilla row;Lat pulldown con elastico;Rematore con elastico;Pull-apart con elastico'
  },
  'Spalle': {
    'Bilanciere': 'Military press in piedi;Lento avanti seduto;Lento dietro;Push press;Z press;Tirate al mento;Alzate frontali con bilanciere;Landmine press;Alzate frontali con disco',
    'Manubri': 'Lento con manubri seduto;Lento con manubri in piedi;Arnold press;Lento a un braccio;Alzate laterali in piedi;Alzate laterali seduto;Alzate laterali su panca inclinata;Alzate frontali alternate;Alzate frontali a martello;Alzate posteriori a busto flesso;Alzate posteriori su panca inclinata;Tirate al mento con manubri;Alzate a Y',
    'Cavi': 'Alzate laterali al cavo;Alzate laterali al cavo dietro la schiena;Alzate frontali al cavo;Croci inverse ai cavi;Face pull;Tirate al mento al cavo;Extrarotazioni al cavo;Intrarotazioni al cavo',
    'Macchina': 'Shoulder press;Alzate laterali alla macchina;Reverse pec deck;Lento avanti al multipower;Tirate al mento al multipower',
    'Corpo libero': 'Piegamenti in verticale (handstand push-up);Pike push-up;Verticale al muro@t;Wall walk',
    'Kettlebell / Elastico': 'Lento con kettlebell;Bottom-up press;Halo;Alzate laterali con elastico;Face pull con elastico;Extrarotazioni con elastico'
  },
  'Bicipiti': {
    'Bilanciere': 'Curl con bilanciere in piedi;Curl con bilanciere EZ;Curl presa larga;Curl presa stretta;Curl su panca Scott con bilanciere;Spider curl con bilanciere;Drag curl;Curl 21',
    'Manubri': 'Curl in piedi alternato;Curl in piedi simultaneo;Curl seduto;Curl su panca inclinata;Curl a martello;Curl a martello incrociato;Curl di concentrazione;Curl su panca Scott con manubrio;Spider curl con manubri;Curl Zottman;Waiter curl',
    'Cavi': 'Curl al cavo basso;Curl al cavo con corda;Curl al cavo a un braccio;Curl ai cavi alti;Curl Bayesian;Curl su panca Scott al cavo;Curl da sdraiato al cavo',
    'Macchina': 'Curl alla macchina;Curl su panca Scott alla macchina;Curl al multipower',
    'Corpo libero': 'Chin-up per bicipiti;Curl agli anelli (TRX)',
    'Kettlebell / Elastico': 'Curl con kettlebell;Curl con elastico;Curl a martello con elastico'
  },
  'Tricipiti': {
    'Bilanciere': 'Panca presa stretta;French press con bilanciere EZ;Skull crusher;Estensioni sopra la testa con bilanciere;JM press',
    'Manubri': 'French press con manubri;French press a un braccio;Estensioni sopra la testa a due mani;Kickback;Tate press',
    'Cavi': 'Pushdown con barra;Pushdown con corda;Pushdown con barra a V;Pushdown presa inversa;Pushdown a un braccio;Estensioni sopra la testa al cavo;Skull crusher al cavo;Kickback al cavo;Estensioni incrociate ai cavi',
    'Macchina': 'Triceps machine;Dip machine;Panca stretta al multipower',
    'Corpo libero': 'Dip alle parallele (tricipiti);Dip tra due panche;Push-up stretti;Estensioni a corpo libero alla sbarra',
    'Kettlebell / Elastico': 'Estensioni con kettlebell;Pushdown con elastico;Estensioni sopra la testa con elastico'
  },
  'Avambracci': {
    'Bilanciere / Manubri': 'Curl dei polsi;Curl dei polsi inverso;Curl dietro la schiena per i polsi;Curl presa inversa;Pronazione e supinazione;Deviazione radiale;Farmer walk@t;Plate pinch@t',
    'Cavi / Macchina': 'Curl dei polsi al cavo;Curl presa inversa al cavo;Wrist roller;Hand gripper',
    'Corpo libero': 'Dead hang alla sbarra@t'
  },
  'Quadricipiti': {
    'Bilanciere': 'Squat;Front squat;Squat con fermo;Box squat;Zercher squat;Overhead squat;Affondi con bilanciere;Affondi camminati con bilanciere;Split squat con bilanciere;Step-up con bilanciere;Hack squat con bilanciere',
    'Manubri': 'Squat con manubri;Goblet squat con manubrio;Affondi in avanti;Affondi indietro;Affondi camminati;Affondi laterali;Squat bulgaro;Step-up con manubri',
    'Cavi': 'Squat al cavo;Leg extension al cavo;Affondi al cavo',
    'Macchina': 'Leg press 45°;Leg press orizzontale;Leg press verticale;Leg press a una gamba;Leg extension;Leg extension a una gamba;Hack squat;Pendulum squat;Belt squat;V-squat;Squat al multipower;Affondi al multipower;Squat bulgaro al multipower;Sissy squat alla macchina',
    'Corpo libero': 'Squat a corpo libero;Jump squat;Pistol squat;Sissy squat;Wall sit@t;Box jump;Cossack squat',
    'Kettlebell / Elastico': 'Goblet squat con kettlebell;Front squat con due kettlebell;Affondi con kettlebell;Squat con elastico'
  },
  'Femorali': {
    'Bilanciere': 'Stacco rumeno;Stacco a gambe tese;Good morning;Stacco con trap bar',
    'Manubri': 'Stacco rumeno con manubri;Stacco rumeno a una gamba;Leg curl con manubrio',
    'Cavi': 'Leg curl al cavo in piedi;Pull through al cavo',
    'Macchina': 'Leg curl sdraiato;Leg curl seduto;Leg curl in piedi;Glute ham raise;Stacco rumeno al multipower',
    'Corpo libero': 'Nordic curl;Leg curl con fitball;Leg curl con slider',
    'Kettlebell / Elastico': 'Stacco rumeno con kettlebell;Leg curl con elastico;Good morning con elastico'
  },
  'Glutei': {
    'Bilanciere': 'Hip thrust;Glute bridge con bilanciere;Stacco sumo per glutei;Affondi incrociati (curtsy)',
    'Manubri': 'Hip thrust a una gamba con manubrio;Glute bridge con manubrio;Sumo squat con manubrio;Step-up alto per glutei',
    'Cavi': 'Slanci posteriori al cavo;Slanci laterali al cavo;Kickback glutei al cavo',
    'Macchina': 'Hip thrust machine;Glute kickback machine;Abductor machine;Adductor machine;Hip thrust al multipower;Iperestensioni per glutei;Leg press piedi alti',
    'Corpo libero': 'Ponte glutei;Ponte a una gamba;Donkey kick;Fire hydrant;Frog pump',
    'Kettlebell / Elastico': 'Kettlebell swing;Sumo deadlift con kettlebell;Camminata laterale con elastico;Clamshell con elastico;Abduzioni con elastico'
  },
  'Polpacci': {
    'Bilanciere / Manubri': 'Calf raise in piedi con bilanciere;Calf raise in piedi con manubri;Calf raise a una gamba con manubrio;Calf raise seduto con manubri',
    'Macchina': 'Calf in piedi alla macchina;Calf seduto alla macchina;Calf alla leg press;Donkey calf;Calf al multipower;Calf allo hack squat;Tibiale alla macchina',
    'Corpo libero': 'Calf raise a corpo libero;Tibialis raise;Salto con la corda (polpacci)@t'
  },
  'Addome': {
    'Corpo libero': 'Crunch;Crunch inverso;Crunch obliquo;Sit-up;Bicycle crunch;V-up;Toes to bar;Ginocchia al petto alla sbarra;Sollevamento gambe alla sbarra;Sollevamento gambe a terra;Sollevamento gambe alle parallele;Russian twist;Mountain climber@t;Plank@t;Plank laterale@t;Hollow hold@t;L-sit@t;Dead bug;Bird dog;Dragon flag;Flutter kicks@t',
    'Cavi / Macchina': 'Crunch al cavo;Woodchop al cavo;Pallof press;Rotazioni al cavo;Crunch machine;Torsion machine;Crunch su panca declinata',
    'Attrezzi': 'Ab wheel rollout;Crunch su fitball;Flessioni laterali con manubrio;Landmine rotation;Sit-up con disco;Russian twist con kettlebell;Suitcase carry@t'
  },
  'Total body': {
    'Bilanciere': 'Girata al petto (clean);Power clean;Girata e slancio (clean & jerk);Strappo (snatch);Power snatch;Thruster;High pull;Split jerk',
    'Kettlebell / Manubri': 'Clean con kettlebell;Snatch con kettlebell;Turkish get-up;Thruster con manubri;Devil press;Man maker',
    'Funzionale': 'Burpees;Wall ball;Slam ball;Battle rope@t;Spinta della slitta@t;Traino della slitta@t;Tire flip;Bear crawl@t;Rope climb'
  },
  'Cardio': {
    'Macchina': 'Tapis roulant - corsa@c;Tapis roulant - camminata in salita@c;Cyclette@c;Spin bike@c;Air bike@c;Ellittica@c;Vogatore@c;Stair climber@c;SkiErg@c',
    'Libero': 'Corsa all\'aperto@c;Camminata@c;Bicicletta@c;Nuoto@c;Salto della corda@c;HIIT@c;Boxe al sacco@c'
  }
};

const LIBRARY = [];
for (const [muscle, groups] of Object.entries(RAW)) {
  for (const [gear, list] of Object.entries(groups)) {
    for (const raw of list.split(';')) {
      const [name, flag] = raw.split('@');
      LIBRARY.push({
        id: (muscle + '-' + name).toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        name, muscle, gear,
        kind: flag === 't' ? 'time' : flag === 'c' ? 'cardio' : 'reps'
      });
    }
  }
}
