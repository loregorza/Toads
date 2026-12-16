
'use strict';

/* =========================================
   LIGUSHKO & LIGUSHKA
   Game logic + SVG illustrations
========================================= */

const $ = selector => document.querySelector(selector);

const SVG_NS = 'http://www.w3.org/2000/svg';
const TRAVEL_COST = 5;
const FLY_DURATION = 20;

/* =========================================
   COUNTRIES
========================================= */


const countries = [
  // EUROPA
  {id:'italy',name:'Italia',flag:'🇮🇹',x:465,y:170,links:['france','germany','greece']},
  {id:'france',name:'Francia',flag:'🇫🇷',x:438,y:150,links:['italy','spain','germany','uk','switzerland']},
  {id:'spain',name:'Spagna',flag:'🇪🇸',x:414,y:180,links:['france','portugal','morocco']},
  {id:'portugal',name:'Portogallo',flag:'🇵🇹',x:385,y:190,links:['spain']},
  {id:'uk',name:'Regno Unito',flag:'🇬🇧',x:410,y:115,links:['france','ireland']},
  {id:'ireland',name:'Irlanda',flag:'🇮🇪',x:380,y:110,links:['uk']},
  {id:'germany',name:'Germania',flag:'🇩🇪',x:475,y:135,links:['france','italy','sweden','poland','switzerland','denmark']},
  {id:'switzerland',name:'Svizzera',flag:'🇨🇭',x:455,y:180,links:['france','germany','italy']},
  {id:'denmark',name:'Danimarca',flag:'🇩🇰',x:470,y:105,links:['germany','sweden']},
  {id:'sweden',name:'Svezia',flag:'🇸🇪',x:492,y:92,links:['germany','poland','norway','finland','denmark']},
  {id:'norway',name:'Norvegia',flag:'🇳🇴',x:455,y:65,links:['sweden','finland']},
  {id:'finland',name:'Finlandia',flag:'🇫🇮',x:520,y:65,links:['sweden','norway']},
  {id:'poland',name:'Polonia',flag:'🇵🇱',x:510,y:140,links:['germany','sweden','greece']},
  {id:'greece',name:'Grecia',flag:'🇬🇷',x:490,y:195,links:['italy','poland','egypt','turkey']},
  {id:'turkey',name:'Turchia',flag:'🇹🇷',x:535,y:195,links:['greece','egypt']},

  // AFRICA
  {id:'morocco',name:'Marocco',flag:'🇲🇦',x:405,y:230,links:['spain','nigeria']},
  {id:'egypt',name:'Egitto',flag:'🇪🇬',x:500,y:235,links:['greece','kenya','india','turkey']},
  {id:'nigeria',name:'Nigeria',flag:'🇳🇬',x:450,y:285,links:['morocco','kenya']},
  {id:'kenya',name:'Kenya',flag:'🇰🇪',x:520,y:300,links:['egypt','south-africa','nigeria']},
  {id:'south-africa',name:'Sudafrica',flag:'🇿🇦',x:495,y:365,links:['kenya']},

  // ASIA
  {id:'india',name:'India',flag:'🇮🇳',x:590,y:220,links:['egypt','thailand','china']},
  {id:'thailand',name:'Thailandia',flag:'🇹🇭',x:640,y:245,links:['india','china','japan','indonesia']},
  {id:'china',name:'Cina',flag:'🇨🇳',x:650,y:175,links:['india','thailand','japan','south-korea']},
  {id:'south-korea',name:'Corea del Sud',flag:'🇰🇷',x:705,y:165,links:['china','japan']},
  {id:'japan',name:'Giappone',flag:'🇯🇵',x:735,y:190,links:['china','thailand','australia','south-korea']},
  {id:'indonesia',name:'Indonesia',flag:'🇮🇩',x:675,y:285,links:['thailand','australia']},

  // OCEANIA
  {id:'australia',name:'Australia',flag:'🇦🇺',x:750,y:340,links:['japan','brazil','indonesia','new-zealand']},
  {id:'new-zealand',name:'Nuova Zelanda',flag:'🇳🇿',x:815,y:390,links:['australia']},

  // AMERICA
  {id:'canada',name:'Canada',flag:'🇨🇦',x:155,y:105,links:['usa']},
  {id:'usa',name:'Stati Uniti',flag:'🇺🇸',x:170,y:170,links:['brazil','canada','mexico']},
  {id:'mexico',name:'Messico',flag:'🇲🇽',x:205,y:235,links:['usa','brazil']},
  {id:'brazil',name:'Brasile',flag:'🇧🇷',x:270,y:320,links:['spain','australia','usa','mexico','peru','argentina']},
  {id:'peru',name:'Perù',flag:'🇵🇪',x:235,y:335,links:['brazil','argentina']},
  {id:'argentina',name:'Argentina',flag:'🇦🇷',x:275,y:405,links:['brazil','peru']}
];



/* =========================================
   GAME STATE
========================================= */

function storedNumber(key, fallback) {
  const value = Number(localStorage.getItem(key));
  return Number.isFinite(value) && value >= 0 ? value : fallback;
}

const state = {
  coins: storedNumber('ll-coins', 30),
  turn: Math.max(1, storedNumber('ll-turn', 1)),
  traveler: localStorage.getItem('ll-traveler') || 'L',
  current: localStorage.getItem('ll-current') || 'italy',
  target: localStorage.getItem('ll-target') || 'japan',

  path: [],
  spent: 0,

  gameActive: false,
  flyScore: 0,
  flyEarned: 0,
  flyTime: FLY_DURATION,
  flyTimer: null,
  flySpawner: null
};

let spriteCounter = 0;


/* =========================================
   UTILITIES
========================================= */

function country(id) {
  return countries.find(item => item.id === id);
}


function travelCost(fromId, toId) {
  const from = country(fromId);
  const to = country(toId);

  if (!from || !to) return 50;

  // Distanza tra i due paesi sulla mappa
  const distance = Math.hypot(
    to.x - from.x,
    to.y - from.y
  );

  // Distanza massima teorica della mappa
  const maxDistance = Math.hypot(920, 610);

  // Costo proporzionale alla distanza
  const cost = Math.round(
    5 + (distance / maxDistance) * 45
  );

  // Limita il costo tra 5 e 50 monete
  return Math.min(50, Math.max(5, cost));
}



function randomItem(items) {
  return items[Math.floor(Math.random() * items.length)];
}

// Sceglie una destinazione casuale diversa dall'Italia.
// La navigazione è libera, quindi non dipende da findPath().
function randomTarget() {
  const reachable = countries.filter(item => item.id !== 'italy');
  return randomItem(reachable).id;
}

function save() {
  localStorage.setItem('ll-coins', state.coins);
  localStorage.setItem('ll-turn', state.turn);
  localStorage.setItem('ll-traveler', state.traveler);
  localStorage.setItem('ll-current', state.current);
  localStorage.setItem('ll-target', state.target);

  const coinDisplay = $('#coin-count');
  if (coinDisplay) coinDisplay.textContent = state.coins;
}

function screen(name) {
  document.querySelectorAll('.screen').forEach(element => {
    element.classList.remove('active');
  });

  const destination = $('#' + name + '-screen');
  if (destination) destination.classList.add('active');
}

function svgElement(name, attributes = {}) {
  const element = document.createElementNS(SVG_NS, name);

  Object.entries(attributes).forEach(([key, value]) => {
    element.setAttribute(key, value);
  });

  return element;
}


/* =========================================
   FROG CHARACTERS
========================================= */


function frogSprite(variant = 'green', size = 'normal') {
  const id = 'frog-gradient-' + (++spriteCounter);
  const isPink = variant === 'pink';
  const scale = size === 'small' ? '0.75' : '1';

  // Entrambi hanno lo stesso colore e lo stesso viso.
  const colors = {
    body: '#83c99d',
    light: '#c5efd0',
    dark: '#4d9d70',
    cheeks: '#f39da5'
  };

  return `
    <svg
      class="frog-plush"
      viewBox="0 0 160 175"
      xmlns="${SVG_NS}"
      role="img"
      aria-label="${isPink ? 'Ligushka' : 'Ligushko'}"
      style="transform:scale(${scale});overflow:visible"
    >
      <defs>
        <linearGradient id="${id}" x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stop-color="${colors.light}"/>
          <stop offset="100%" stop-color="${colors.body}"/>
        </linearGradient>
      </defs>

      <!-- Piedini -->
      <ellipse cx="48" cy="153" rx="23" ry="12" fill="${colors.dark}"/>
      <ellipse cx="112" cy="153" rx="23" ry="12" fill="${colors.dark}"/>

      <!-- Corpo verde -->
      <ellipse cx="80" cy="115" rx="49" ry="45"
        fill="url(#${id})"
        stroke="${colors.dark}" stroke-width="3"/>

      <!-- Braccia -->
      <ellipse cx="35" cy="112" rx="13" ry="25"
        transform="rotate(25 35 112)"
        fill="${colors.body}" stroke="${colors.dark}" stroke-width="3"/>

      <ellipse cx="125" cy="112" rx="13" ry="25"
        transform="rotate(-25 125 112)"
        fill="${colors.body}" stroke="${colors.dark}" stroke-width="3"/>

      <!-- Testa -->
      <ellipse cx="80" cy="65" rx="57" ry="48"
        fill="url(#${id})"
        stroke="${colors.dark}" stroke-width="3"/>

      <!-- Occhi -->
      <circle cx="49" cy="29" r="17"
        fill="${colors.body}" stroke="${colors.dark}" stroke-width="3"/>
      <circle cx="111" cy="29" r="17"
        fill="${colors.body}" stroke="${colors.dark}" stroke-width="3"/>

      <ellipse cx="49" cy="30" rx="7" ry="9" fill="#263d35"/>
      <ellipse cx="111" cy="30" rx="7" ry="9" fill="#263d35"/>

      <circle cx="52" cy="26" r="3" fill="white"/>
      <circle cx="114" cy="26" r="3" fill="white"/>

      <!-- Guance -->
      <ellipse cx="39" cy="78" rx="10" ry="6"
        fill="${colors.cheeks}" opacity=".65"/>
      <ellipse cx="121" cy="78" rx="10" ry="6"
        fill="${colors.cheeks}" opacity=".65"/>

      <!-- Sorriso identico -->
      <path d="M66 79 Q80 91 94 79"
        fill="none" stroke="#385b4a"
        stroke-width="3" stroke-linecap="round"/>

      ${isPink ? `
        <!-- VESTITO ROSA -->
        <path d="
          M53 99
          Q80 107 107 99
          L120 148
          Q80 164 40 148
          Z"
          fill="#ef9fbd"
          stroke="#d879a4"
          stroke-width="3"/>

        <!-- Colletto bianco tondo -->
        <path d="
          M57 99
          Q64 111 80 111
          Q96 111 103 99
          Q98 92 92 96
          Q80 104 68 96
          Q62 92 57 99Z"
          fill="#fffdf5"
          stroke="#e8dce0"
          stroke-width="2"/>

        <!-- Visino di rospo sul vestito -->
        <ellipse cx="80" cy="132" rx="18" ry="12"
          fill="#83c99d"
          stroke="#4d9d70"
          stroke-width="2"/>

        <circle cx="70" cy="124" r="5" fill="#83c99d"/>
        <circle cx="90" cy="124" r="5" fill="#83c99d"/>
        <circle cx="70" cy="124" r="2" fill="#263d35"/>
        <circle cx="90" cy="124" r="2" fill="#263d35"/>

        <path d="M74 133 Q80 139 86 133"
          fill="none" stroke="#385b4a"
          stroke-width="2" stroke-linecap="round"/>

        <!-- Fiocchetto rosa -->
        <path d="
          M80 12
          Q57 -4 57 13
          Q60 26 80 18
          Q100 26 103 13
          Q103 -4 80 12Z"
          fill="#ef8db6"
          stroke="#ce7097"
          stroke-width="2"/>

        <circle cx="80" cy="15" r="5" fill="#ffe4ef"/>

      ` : `
        <!-- MAGLIETTA A RIGHE BIANCHE E AZZURRE -->
        <path d="
          M48 105
          Q80 116 112 105
          L119 149
          Q80 163 41 149
          Z"
          fill="#fffdf8"
          stroke="#d7e8e8"
          stroke-width="2"/>

        <path d="M45 119 Q80 131 115 119 L116 127 Q80 139 44 127Z"
          fill="#8bc9e8"/>
        <path d="M43 137 Q80 149 117 137 L118 145 Q80 157 42 145Z"
          fill="#8bc9e8"/>

        <!-- SALOPETTE VERDE SCURO -->
        <path d="
          M43 119
          Q80 130 117 119
          L114 151
          Q80 164 46 151Z"
          fill="#285b43"
          stroke="#1c4935"
          stroke-width="2"/>

        <!-- Bretelle -->
        <path d="M54 105 L62 126 L70 126 L66 106Z"
          fill="#285b43" stroke="#1c4935" stroke-width="2"/>
        <path d="M106 105 L94 126 L102 126 L112 106Z"
          fill="#285b43" stroke="#1c4935" stroke-width="2"/>

        <!-- Bottoni gialli -->
        <circle cx="59" cy="112" r="4.5"
          fill="#f5d36f" stroke="#c49b3f" stroke-width="1.5"/>
        <circle cx="106" cy="112" r="4.5"
          fill="#f5d36f" stroke="#c49b3f" stroke-width="1.5"/>

        <!-- Tasca centrale a forma di rospo -->
        <path d="
          M62 128
          Q80 123 98 128
          L96 147
          Q80 155 64 147Z"
          fill="#285b43"
          stroke="#80b58c"
          stroke-width="2"/>

        <!-- Occhietti della tasca -->
        <circle cx="73" cy="132" r="3.5" fill="#83c99d"/>
        <circle cx="87" cy="132" r="3.5" fill="#83c99d"/>
        <circle cx="73" cy="132" r="1.5" fill="#263d35"/>
        <circle cx="87" cy="132" r="1.5" fill="#263d35"/>

        <!-- Sorriso della tasca -->
        <path d="M75 140 Q80 144 85 140"
          fill="none" stroke="#c5efd0"
          stroke-width="1.5" stroke-linecap="round"/>
      `}
    </svg>
  `;
}



/* =========================================
   HOME DECORATION
========================================= */

function decorateStart() {
  const pair = $('#home-frog-pair');
  if (!pair) return;

  pair.innerHTML = `
    <div class="start-frog">
      ${frogSprite('green')}
    </div>

    <div class="start-frog">
      ${frogSprite('pink')}
    </div>
  `;
}


/* =========================================
   GLOBE AND CONTINENTS
========================================= */

function addGlobeArtwork(svg) {
  if ($('#globe-artwork')) return;

  const artwork = svgElement('g', {id: 'globe-artwork'});

  artwork.innerHTML = `
    <defs>

      <radialGradient id="ocean-gradient" cx="38%" cy="30%" r="75%">
        <stop offset="0%" stop-color="#d5f3e7"/>
        <stop offset="100%" stop-color="#82cbb9"/>
      </radialGradient>

      <linearGradient id="land-gradient" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#d5e9a8"/>
        <stop offset="100%" stop-color="#a8cf91"/>
      </linearGradient>

      <clipPath id="globe-clip">
        <ellipse cx="460" cy="300" rx="390" ry="265"/>
      </clipPath>

    </defs>

    <ellipse class="globe-shadow"
      cx="460" cy="310" rx="390" ry="265"
      fill="#79b8a4" opacity=".18"/>

    <ellipse class="globe-ocean"
      cx="460" cy="300" rx="390" ry="265"
      fill="url(#ocean-gradient)"
      stroke="#6eae9d" stroke-width="4"/>

    <g clip-path="url(#globe-clip)">

      <!-- Latitude lines -->
      <g fill="none" stroke="#ffffff" stroke-width="2" opacity=".35">
        <ellipse cx="460" cy="300" rx="390" ry="75"/>
        <ellipse cx="460" cy="300" rx="390" ry="145"/>
        <ellipse cx="460" cy="300" rx="390" ry="210"/>
        <path d="M70 300 Q460 210 850 300"/>
        <path d="M70 300 Q460 390 850 300"/>
      </g>

      <!-- Longitude lines -->
      <g fill="none" stroke="#ffffff" stroke-width="2" opacity=".28">
        <ellipse cx="460" cy="300" rx="100" ry="265"/>
        <ellipse cx="460" cy="300" rx="220" ry="265"/>
        <ellipse cx="460" cy="300" rx="320" ry="265"/>
      </g>

      <!-- North America -->
      <path class="continent" d="
        M110 125
        Q135 75 205 78
        L250 95 278 125
        250 155 220 165
        210 205 180 220
        165 195 140 180
        125 150 Z
      "/>

      <!-- South America -->
      <path class="continent" d="
        M260 250
        Q300 230 330 265
        L350 305 330 350
        310 410 290 465
        275 425 265 370
        245 320 Z
      "/>

      <!-- Europe and Asia -->
      <path class="continent" d="
        M380 105
        Q430 75 480 90
        L520 80 565 100
        610 95 650 115
        700 130 745 155
        790 185 770 220
        730 230 700 205
        660 220 620 195
        580 210 545 190
        510 210 470 190
        435 180 405 155 Z
      "/>

      <!-- Africa -->
      <path class="continent" d="
        M445 205
        Q485 195 520 220
        L535 270 520 320
        495 385 470 360
        450 310 430 260 Z
      "/>

      <!-- India / South East Asia -->
      <path class="continent" d="
        M565 230
        Q590 220 610 250
        L600 290 580 275 Z
      "/>

      <!-- Australia -->
      <path class="continent" d="
        M670 345
        Q715 315 760 340
        L785 375 755 405
        710 400 680 380 Z
      "/>

      <!-- Small islands -->
      <g fill="#b9d995">
        <ellipse cx="795" cy="275" rx="12" ry="5"/>
        <ellipse cx="620" cy="345" rx="8" ry="4"/>
        <ellipse cx="370" cy="205" rx="8" ry="4"/>
      </g>

    </g>
  `;

  const routeLines = $('#route-lines');
  svg.insertBefore(artwork, routeLines || svg.firstChild);
}


/* =========================================
   MAP RENDERING
========================================= */


function renderMap() {
  const svg = $('#world-map');
  const nodes = $('#country-nodes');
  const lines = $('#route-lines');

  if (!svg || !nodes || !lines) return;

  addGlobeArtwork(svg);

  nodes.innerHTML = '';
  lines.innerHTML = '';

  const fullPath = [state.current, ...state.path];

  // Disegna il percorso scelto.
  for (let i = 0; i < fullPath.length - 1; i++) {
    const a = country(fullPath[i]);
    const b = country(fullPath[i + 1]);

    if (!a || !b) continue;

    const line = svgElement('line', {
      x1: a.x,
      y1: a.y,
      x2: b.x,
      y2: b.y,
      class: 'route-line'
    });

    lines.appendChild(line);
  }

  // Disegna il collegamento verso la destinazione.
  const last = country(fullPath[fullPath.length - 1]);
  const target = country(state.target);

  if (last && target && last.id !== target.id) {
    const line = svgElement('line', {
      x1: last.x,
      y1: last.y,
      x2: target.x,
      y2: target.y,
      class: 'target-line'
    });

    lines.appendChild(line);
  }

  // Disegna prima tutti gli altri paesi e per ultima l'Italia,
  // così il nodo italiano rimane sempre in primo piano.
  const orderedCountries = [
  ...countries.filter(c => c.id !== 'italy'),
  ...countries.filter(c => c.id === 'italy')
   ];
  
  orderedCountries.forEach(c => {
    const isItaly = c.id === 'italy';
    const isCurrent = c.id === state.current;
    const isTarget = c.id === state.target;
    const isSelected = state.path.includes(c.id);

    // Tutti i paesi non ancora visitati sono selezionabili.
    const canChoose =
      !isSelected &&
      !isCurrent &&
      state.path[state.path.length - 1] !== state.target;

    const classes = [
      'country-node',
      isCurrent ? 'current' : '',
      isTarget ? 'target' : '',
      isSelected ? 'selected' : '',
      canChoose ? 'available' : '',
      isItaly ? 'italy-start' : ''
    ].filter(Boolean).join(' ');

    const group = svgElement('g', {
      class: classes,
      transform: `translate(${c.x},${c.y})`,
      tabindex: '0',
      role: 'button',
      'aria-label': isItaly
        ? c.name + ', punto di partenza'
        : c.name
    });

    group.innerHTML = `
      ${isItaly ? `
        <circle class="italy-start-halo" r="25"></circle>
        <circle class="italy-start-ring" r="17"></circle>
        <text class="italy-start-label" y="-33">
          PARTENZA
        </text>
      ` : ''}

      <circle class="node-halo" r="${isItaly ? 15 : 17}"></circle>
      <circle class="node-circle" r="${isItaly ? 12 : 10}"></circle>
      <text class="node-flag" y="4">${c.flag}</text>
      <text class="node-label" y="-19">${c.name}</text>
    `;

    group.addEventListener('click', () => chooseCountry(c.id));

    group.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        chooseCountry(c.id);
      }
    });

    nodes.appendChild(group);
  });
}

/* =========================================
   COUNTRY SELECTION
========================================= */



function chooseCountry(id) {
  // Non permette di riselezionare il paese attuale
  // o una tappa già visitata
  if (id === state.current || state.path.includes(id)) return;

  const destination = country(id);
  if (!destination) return;

  // Ultimo paese raggiunto
  const from = state.path.length
    ? state.path[state.path.length - 1]
    : state.current;

  // Calcola il costo, con un massimo di 50 monete
  const cost = Math.min(50, Math.max(1, travelCost(from, id)));

  // Controlla che ci siano abbastanza monete
  if (state.coins < cost) {
    $('#map-hint').textContent =
      `Servono ${cost} monete per raggiungere ${destination.name}! Cattura qualche mosca 🪰`;
    return;
  }

  // Effettua lo spostamento
  state.path.push(id);
  state.coins -= cost;
  state.spent += cost;

  save();
  updateWorld();

  if (id === state.target) {
    $('#mission-sub').textContent =
      'Ce l’hai fatta! Premi “Raggiungi” per riunire i rospetti.';
  }
}

/* =========================================
   TURN INITIALIZATION
========================================= */

function initTurn(randomizeTarget = false) {
  // La partenza è sempre l'Italia.
  state.current = 'italy';

  // Azzera il percorso e il costo del viaggio.
  state.path = [];
  state.spent = 0;

  // Sceglie una nuova destinazione quando richiesto.
  if (
    randomizeTarget ||
    !country(state.target) ||
    state.target === state.current
  ) {
    state.target = randomTarget();
  }

  updateWorld();
  save();
}


/* =========================================
   WORLD SCREEN UPDATE
========================================= */

function updateWorld() {
  const currentId = state.path.length > 0
    ? state.path[state.path.length - 1]
    : state.current;

  const currentCountry = country(currentId);
  const targetCountry = country(state.target);

  const travelerName = state.traveler === 'L'
    ? 'Ligushko'
    : 'Ligushka';

  const reached = state.path.length > 0 &&
    state.path[state.path.length - 1] === state.target;

  const setText = (selector, value) => {
    const element = $(selector);
    if (element) element.textContent = value;
  };

  setText('#turn-title', `È il turno di ${travelerName}!`);
  setText('#turn-pill', `TURNO ${state.turn}`);
  setText('#traveller-emoji', '🐸');
  setText('#target-emoji', '🐸');

  setText(
    '#mission-text',
    targetCountry
      ? `Raggiungi ${targetCountry.name}!`
      : 'Raggiungi il tuo rospetto!'
  );

  if (reached) {
    setText(
      '#mission-sub',
      'Ce l’hai fatta! Premi “Raggiungi” per riunire i rospetti.'
    );
  } else {
    setText(
      '#mission-sub',
      'Parti dall’Italia e scegli i paesi sulla mappa per raggiungere la destinazione.'
    );
  }

  setText(
    '#current-country',
    currentCountry
      ? `${currentCountry.flag} ${currentCountry.name}`
      : '🇮🇹 Italia'
  );

  setText(
    '#destination-country',
    targetCountry
      ? `${targetCountry.flag} ${targetCountry.name}`
      : 'Destinazione'
  );

  setText('#trip-cost', `${state.spent} 🪙`);

  setText(
    '#map-hint',
    reached
      ? 'Destinazione raggiunta! Puoi concludere il turno.'
      : 'Scegli un paese sulla mappa per proseguire il viaggio.'
  );

  const finishButton = $('#finish-turn');

  if (finishButton) {
    finishButton.disabled = !reached;
  }

  renderMap();
}

/* =========================================
   RESULT SCREEN
========================================= */

function decorateResult() {
  const green = $('#result-ligushko');
  const pink = $('#result-ligushka');

  if (green) green.innerHTML = resultFrogSprite('green');
  if (pink) pink.innerHTML = resultFrogSprite('pink');
}


function resultFrogSprite(variant = 'green') {
  const id = 'result-frog-' + (++spriteCounter);
  const isPink = variant === 'pink';

  // Verde pisello caldo, morbido e luminoso.
  const colors = {
    body: '#a5c957',
    light: '#d3e99a',
    dark: '#718f35',
    shadow: '#58732d',
    cheeks: '#ef9a9c'
  };

  return `
    <svg
      class="frog-plush result-frog"
      viewBox="0 0 160 175"
      xmlns="${SVG_NS}"
      role="img"
      aria-label="${isPink ? 'Ligushka' : 'Ligushko'}"
      style="overflow:visible"
    >
      <defs>
        <linearGradient id="${id}" x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stop-color="${colors.light}"/>
          <stop offset="100%" stop-color="${colors.body}"/>
        </linearGradient>

        <linearGradient id="${id}-cloth" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#fffdf7"/>
          <stop offset="100%" stop-color="#e9f1e9"/>
        </linearGradient>
      </defs>

      <!-- Piedini -->
      <ellipse cx="49" cy="153" rx="22" ry="11"
        fill="${colors.dark}"/>
      <ellipse cx="111" cy="153" rx="22" ry="11"
        fill="${colors.dark}"/>

      <!-- Corpo -->
      <ellipse cx="80" cy="115" rx="48" ry="44"
        fill="url(#${id})"
        stroke="${colors.dark}" stroke-width="2.5"/>

      <!-- Braccia -->
      <ellipse cx="35" cy="113" rx="12" ry="23"
        transform="rotate(25 35 113)"
        fill="${colors.body}" stroke="${colors.dark}" stroke-width="2.5"/>

      <ellipse cx="125" cy="113" rx="12" ry="23"
        transform="rotate(-25 125 113)"
        fill="${colors.body}" stroke="${colors.dark}" stroke-width="2.5"/>

      <!-- Testa -->
      <ellipse cx="80" cy="65" rx="56" ry="47"
        fill="url(#${id})"
        stroke="${colors.dark}" stroke-width="2.5"/>

      <!-- Occhi -->
      <circle cx="49" cy="29" r="16"
        fill="${colors.body}" stroke="${colors.dark}" stroke-width="2.5"/>
      <circle cx="111" cy="29" r="16"
        fill="${colors.body}" stroke="${colors.dark}" stroke-width="2.5"/>

      <ellipse cx="49" cy="30" rx="6.5" ry="8.5" fill="#34412b"/>
      <ellipse cx="111" cy="30" rx="6.5" ry="8.5" fill="#34412b"/>

      <circle cx="52" cy="26" r="3" fill="#fff"/>
      <circle cx="114" cy="26" r="3" fill="#fff"/>

      <!-- Guance -->
      <ellipse cx="39" cy="78" rx="10" ry="6"
        fill="${colors.cheeks}" opacity=".7"/>
      <ellipse cx="121" cy="78" rx="10" ry="6"
        fill="${colors.cheeks}" opacity=".7"/>

      <!-- Sorriso: identico per entrambi -->
      <path d="M66 79 Q80 91 94 79"
        fill="none" stroke="#526c37"
        stroke-width="3" stroke-linecap="round"/>

      ${isPink ? `
        <!-- VESTITINO: sagoma morbida e aderente -->
        <path d="
          M49 103
          Q61 109 80 109
          Q99 109 111 103
          Q116 120 121 146
          Q80 162 39 146
          Q44 120 49 103Z"
          fill="#ed9cbb"
          stroke="#d77d9e"
          stroke-width="2.5"
          stroke-linejoin="round"/>

        <!-- Ombreggiatura morbida del vestito -->
        <path d="M43 143 Q80 155 117 143"
          fill="none" stroke="#d77d9e"
          stroke-width="2" opacity=".45"/>

        <!-- Colletto bianco arrotondato -->
        <path d="
          M57 100
          Q64 111 80 111
          Q96 111 103 100
          Q98 94 92 98
          Q80 105 68 98
          Q62 94 57 100Z"
          fill="#fffdf7"
          stroke="#e4d8d8"
          stroke-width="1.8"/>

        <!-- Decorazione a forma di rospetto -->
        <ellipse cx="80" cy="132" rx="15" ry="11"
          fill="#a5c957" stroke="#718f35" stroke-width="1.5"/>
        <circle cx="71" cy="124" r="4.5" fill="#a5c957"/>
        <circle cx="89" cy="124" r="4.5" fill="#a5c957"/>
        <circle cx="71" cy="124" r="1.7" fill="#34412b"/>
        <circle cx="89" cy="124" r="1.7" fill="#34412b"/>
        <path d="M75 134 Q80 138 85 134"
          fill="none" stroke="#526c37"
          stroke-width="1.5" stroke-linecap="round"/>

        <!-- Fiocco rosa -->
        <path d="
          M80 13
          Q58 -2 57 13
          Q59 25 80 17
          Q101 25 103 13
          Q102 -2 80 13Z"
          fill="#ee8eb4"
          stroke="#ce7097"
          stroke-width="2"/>
        <circle cx="80" cy="15" r="4.5" fill="#ffe5ef"/>

      ` : `
        <!-- MAGLIETTA: segue il volume del pancino -->
        <path d="
          M45 105
          Q80 117 115 105
          Q121 124 120 146
          Q80 162 40 146
          Q39 124 45 105Z"
          fill="url(#${id}-cloth)"
          stroke="#d5e0d5"
          stroke-width="2"/>

        <!-- Righe azzurre curve e ben visibili -->
        <path d="
          M41 119
          Q80 132 119 119
          L120 126
          Q80 140 40 126Z"
          fill="#76bce5"/>

        <path d="
          M40 136
          Q80 150 120 136
          L120 143
          Q80 157 40 143Z"
          fill="#76bce5"/>

        <!-- SALOPETTE: segue la forma del busto -->
        <path d="
          M43 126
          Q80 138 117 126
          L114 151
          Q80 163 46 151Z"
          fill="#28583e"
          stroke="#204a35"
          stroke-width="2.5"
          stroke-linejoin="round"/>

        <!-- Bretelle arrotondate -->
        <path d="
          M52 104
          Q57 104 61 108
          L70 130
          L62 132
          L51 111Z"
          fill="#28583e"
          stroke="#204a35"
          stroke-width="1.8"/>

        <path d="
          M108 104
          Q103 104 99 108
          L90 130
          L98 132
          L109 111Z"
          fill="#28583e"
          stroke="#204a35"
          stroke-width="1.8"/>

        <!-- Bottoni gialli -->
        <circle cx="57" cy="111" r="4.5"
          fill="#f5d36f" stroke="#c49b3f" stroke-width="1.3"/>
        <circle cx="103" cy="111" r="4.5"
          fill="#f5d36f" stroke="#c49b3f" stroke-width="1.3"/>

        <!-- Tasca centrale verde, integrata nella salopette -->
        <path d="
          M63 132
          Q80 126 97 132
          L95 148
          Q80 155 65 148Z"
          fill="#356d49"
          stroke="#80ad6b"
          stroke-width="1.8"
          stroke-linejoin="round"/>

        <!-- Occhietti della tasca -->
        <circle cx="73" cy="134" r="3.3" fill="#a5c957"/>
        <circle cx="87" cy="134" r="3.3" fill="#a5c957"/>
        <circle cx="73" cy="134" r="1.4" fill="#34412b"/>
        <circle cx="87" cy="134" r="1.4" fill="#34412b"/>

        <!-- Sorriso della tasca -->
        <path d="M75 141 Q80 145 85 141"
          fill="none" stroke="#d3e99a"
          stroke-width="1.5" stroke-linecap="round"/>
      `}
    </svg>
  `;
}


function finishTurn() {
  const reached = state.path.length > 0 &&
    state.path[state.path.length - 1] === state.target;

  if (!reached) return;

  $('#spent-result').textContent = state.spent + ' 🪙';

  $('#result-copy').textContent =
    `Hai attraversato ${state.path.length} ` +
    `${state.path.length === 1 ? 'paese' : 'paesi'} ` +
    'per raggiungere il tuo rospetto!';

  decorateResult();
  screen('result');
}


function nextTurn() {
  state.turn++;

  // Si alternano Ligushko e Ligushka.
  state.traveler = state.traveler === 'L' ? 'S' : 'L';

  // Si riparte sempre dall'Italia.
  state.current = 'italy';

  // Nuova destinazione casuale.
  state.target = randomTarget();

  initTurn(false);
  screen('world');
}


/* =========================================
   POND DECORATIONS
========================================= */

function decoratePond() {
  const pond = $('#pond');
  if (!pond) return;

  let decoration = $('.pond-decoration-container');

  if (!decoration) {
    decoration = document.createElement('div');
    decoration.className = 'pond-decoration-container';
    pond.prepend(decoration);
  }

  decoration.innerHTML = `
    <svg
      class="pond-decoration"
      viewBox="0 0 700 330"
      preserveAspectRatio="none"
      aria-hidden="true"
    >

      <!-- Reeds on the left -->
      <g stroke="#397b60" stroke-width="7" fill="none" stroke-linecap="round">
        <path d="M35 300 Q45 190 35 90"/>
        <path d="M65 300 Q85 210 75 125"/>
        <path d="M95 300 Q110 200 120 80"/>
        <path d="M35 160 Q10 125 8 100"/>
        <path d="M75 200 Q105 160 112 130"/>
      </g>

      <!-- Cattails -->
      <g fill="#76553c">
        <ellipse cx="35" cy="85" rx="8" ry="22"/>
        <ellipse cx="75" cy="120" rx="8" ry="22"/>
        <ellipse cx="120" cy="75" rx="8" ry="22"/>
      </g>

      <!-- Reeds on the right -->
      <g stroke="#397b60" stroke-width="7" fill="none" stroke-linecap="round">
        <path d="M590 300 Q600 195 590 100"/>
        <path d="M620 300 Q645 190 640 130"/>
        <path d="M665 300 Q660 200 680 90"/>
      </g>

      <g fill="#76553c">
        <ellipse cx="590" cy="95" rx="8" ry="22"/>
        <ellipse cx="640" cy="125" rx="8" ry="22"/>
        <ellipse cx="680" cy="85" rx="8" ry="22"/>
      </g>

      <!-- Lily pads -->
      <g fill="#7fc58b" stroke="#579b6b" stroke-width="3">
        <path d="M165 260 Q190 220 225 245 Q245 270 210 285 Q180 290 165 260Z"/>
        <path d="M490 250 Q520 215 550 240 Q570 270 535 285 Q505 285 490 250Z"/>
        <path d="M335 290 Q355 260 385 280 Q405 305 370 315 Q345 315 335 290Z"/>
      </g>

      <!-- Little flowers -->
      <g fill="#ffe7f1">
        <circle cx="205" cy="245" r="7"/>
        <circle cx="195" cy="250" r="7"/>
        <circle cx="215" cy="250" r="7"/>
        <circle cx="205" cy="255" r="7"/>

        <circle cx="535" cy="240" r="7"/>
        <circle cx="525" cy="245" r="7"/>
        <circle cx="545" cy="245" r="7"/>
        <circle cx="535" cy="250" r="7"/>
      </g>

      <g fill="#f3d36e">
        <circle cx="205" cy="250" r="4"/>
        <circle cx="535" cy="245" r="4"/>
      </g>

    </svg>
  `;

  const frog = $('#pond-frog') || $('.lily');

  if (frog) {
    frog.innerHTML = frogSprite('green', 'small');
  }

  const miniFrog = $('#fly-frog');

  if (miniFrog) {
    miniFrog.innerHTML = frogSprite('green', 'small');
  }
}


/* =========================================
   FLY GAME
========================================= */

function clearFlyGame() {
  state.gameActive = false;

  if (state.flyTimer) {
    clearInterval(state.flyTimer);
    state.flyTimer = null;
  }

  if (state.flySpawner) {
    clearInterval(state.flySpawner);
    state.flySpawner = null;
  }

  document.querySelectorAll('.fly').forEach(fly => fly.remove());
}

function startFlyGame() {
  if (state.gameActive) return;

  clearFlyGame();

  state.gameActive = true;
  state.flyScore = 0;
  state.flyEarned = 0;
  state.flyTime = FLY_DURATION;

  $('#fly-score').textContent = '0';
  $('#fly-earned').textContent = '0';
  $('#timer').textContent = FLY_DURATION;

  $('#pond-hint').textContent = 'Prendile tutte!';
  $('#start-flies').disabled = true;
  $('#start-flies').textContent = 'In corso...';

  spawnFly();

  state.flySpawner = setInterval(() => {
    if (state.gameActive) spawnFly();
  }, 850);

  state.flyTimer = setInterval(() => {
    state.flyTime--;

    $('#timer').textContent = state.flyTime;

    if (state.flyTime <= 0) {
      endFlyGame();
    }
  }, 1000);
}

function endFlyGame() {
  clearFlyGame();

  state.coins += state.flyEarned;
  save();

  $('#pond-hint').textContent =
    `Tempo! Hai guadagnato ${state.flyEarned} monete!`;

  $('#start-flies').disabled = false;
  $('#start-flies').textContent = 'Gioca ancora';
}

function spawnFly() {
  if (!state.gameActive) return;

  const pond = $('#pond');
  if (!pond) return;

  const fly = document.createElement('button');
  const golden = Math.random() < 0.12;

  fly.type = 'button';
  fly.className = 'fly' + (golden ? ' golden' : '');
  fly.textContent = golden ? '✨' : '🪰';
  fly.setAttribute('aria-label', 'Cattura la mosca');

  const maxX = Math.max(10, pond.clientWidth - 55);
  const maxY = Math.max(10, pond.clientHeight - 80);

  fly.style.left = (12 + Math.random() * maxX) + 'px';
  fly.style.top = (10 + Math.random() * maxY) + 'px';

  fly.addEventListener('click', () => {
    if (!state.gameActive || !fly.isConnected) return;

    state.flyScore++;
    state.flyEarned += golden ? 20 : 5;

    $('#fly-score').textContent = state.flyScore;
    $('#fly-earned').textContent = state.flyEarned;

    fly.remove();
  });

  pond.appendChild(fly);

  setTimeout(() => {
    if (fly.isConnected) fly.remove();
  }, 2600);
}


/* =========================================
   EVENT LISTENERS
========================================= */


function connectEvents() {
  const finishButton = $('#finish-turn');
  if (finishButton) {
    finishButton.addEventListener('click', finishTurn);
  }

  const nextButton = $('#next-turn');
  if (nextButton) {
    nextButton.addEventListener('click', nextTurn);
  }

  const startButton = $('#start-game');

   if (startButton) {
   startButton.addEventListener('click', function(event) {
      event.preventDefault();

      initTurn(true);
      screen('world');
   });
   } else {
   console.error('Non trovo il pulsante #start-game');
   }

  const flyButton = $('#start-flies');
  if (flyButton) {
    flyButton.addEventListener('click', startFlyGame);
  }

  document.querySelectorAll('[data-screen]').forEach(button => {
    button.addEventListener('click', () => {
      const destination = button.dataset.screen;

      if (destination === 'world') updateWorld();

      if (destination === 'flies') {
        decoratePond();
      }

      screen(destination);
    });
  });
}


/* =========================================
   INITIALIZATION
========================================= */

function initializeGame() {
  // Recover from invalid saved country IDs.
  if (!country(state.current)) {
    state.current = 'italy';
  }

  if (!country(state.target) || state.target === state.current) {
    state.target = randomTarget();
  }

  if (state.traveler !== 'L' && state.traveler !== 'S') {
    state.traveler = 'L';
  }

  decorateStart();
  decoratePond();
  decorateResult();

  connectEvents();

  initTurn(false);
  save();
}

initializeGame();
