import { C } from '../../kit';

/** Something of known size to stand next to a pile of books. Heights and widths in meters. */
export interface Yardstick {
  id: 'bottle' | 'cat' | 'penguin' | 'door' | 'bus' | 'giraffe' | 'lighthouse';
  /** With its article, for the middle of a sentence. */
  a: string;
  many: string;
  h: number;
  w: number;
}

const YARDSTICKS: Yardstick[] = [
  { id: 'bottle', a: 'a wine bottle', many: 'wine bottles', h: 0.3, w: 0.08 },
  { id: 'cat', a: 'a\u00a0house cat, seated', many: 'seated house cats', h: 0.46, w: 0.31 },
  { id: 'penguin', a: 'an\u00a0emperor penguin', many: 'emperor penguins', h: 1.15, w: 0.56 },
  { id: 'door', a: 'your front door', many: 'front doors', h: 2.03, w: 0.95 },
  { id: 'bus', a: 'a double-decker bus', many: 'double-decker buses', h: 4.4, w: 2.6 },
  { id: 'giraffe', a: 'a giraffe', many: 'giraffes', h: 5.5, w: 3.3 },
  { id: 'lighthouse', a: 'a lighthouse', many: 'lighthouses', h: 20, w: 8 },
];

/** The one closest in height, by proportion. */
export function pickYardstick(meters: number): Yardstick {
  const off = (y: Yardstick) => Math.abs(Math.log(Math.max(meters, 0.01) / y.h));
  return YARDSTICKS.reduce((a, b) => (off(b) < off(a) ? b : a));
}

const { ink, paper, tomato, cobalt, marigold } = C;

function Bottle() {
  return (
    <svg viewBox="0 0 80 300">
      <path d="M29 34h22v52c0 22 25 26 25 58v144c0 8-4 12-12 12H16c-8 0-12-4-12-12V144c0-32 25-36 25-58z" fill={ink} />
      <path d="M27 6c0-4 2-6 6-6h14c4 0 6 2 6 6v14h-2v36H29V20h-2z" fill={tomato} />
      <path d="M4 168h72v82H4z" fill={paper} />
      <path d="M12 176h56v4H12zM12 238h56v4H12z" fill={tomato} />
      <circle cx="40" cy="209" r="17" fill={tomato} />
      <path d="M40 197l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill={paper} />
      <path d="M13 146c0-14 8-22 14-30" fill="none" stroke={paper} strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

function Cat() {
  return (
    <svg viewBox="0 0 310 460">
      {/* tail */}
      <path d="M214 418c50 12 82-10 74-48-6-30-40-28-38-4" fill="none" stroke={ink} strokeWidth="25" strokeLinecap="round" />
      {/* body, ears, head */}
      <path d="M78 146C46 200 22 290 24 380c1 50 22 80 62 80h100c42 0 62-30 60-80-3-90-30-180-60-234z" fill={ink} />
      <path d="M52 8c-6-10-14-8-15 4l-7 76c-10 60 34 104 103 104s112-44 102-104l-7-76c-1-12-9-14-15-4l-34 42c-28-9-62-9-92 0z" fill={ink} />
      <path d="M53 34l22 28c-10 6-18 14-24 22zM212 34l-22 28c10 6 18 14 24 22z" fill={tomato} />
      {/* eyes look at the books */}
      <ellipse cx="91" cy="110" rx="21" ry="18" fill={marigold} />
      <ellipse cx="173" cy="110" rx="21" ry="18" fill={marigold} />
      <ellipse cx="82" cy="109" rx="7" ry="15" fill={ink} />
      <ellipse cx="164" cy="109" rx="7" ry="15" fill={ink} />
      <path d="M122 134h20l-10 12z" fill={tomato} />
      <path d="M132 146v8m0 0c-4 10-16 10-20 3m20-3c4 10 16 10 20 3" fill="none" stroke={paper} strokeWidth="4" strokeLinecap="round" />
      <path d="M58 136l-46-10M58 148l-48 6M206 136l46-10M206 148l48 6" stroke={paper} strokeWidth="3" strokeLinecap="round" />
      {/* bib, legs */}
      <path d="M100 196c8 34 18 52 32 62 14-10 24-28 32-62-20 8-44 8-64 0z" fill={paper} />
      <path d="M132 300v130" stroke={marigold} strokeWidth="4" strokeLinecap="round" />
      <path d="M86 460c-6-26 8-36 22-36s25 12 22 36zM134 460c-3-24 8-36 22-36s28 10 22 36z" fill={paper} />
    </svg>
  );
}

function Penguin() {
  return (
    <svg viewBox="0 0 560 1150">
      {/* feet, tail */}
      <path d="M392 1040l118 88c10 10 2 22-12 20l-150-22z" fill={ink} />
      <path d="M150 1150c-30 0-34-26-8-38l72-42h90l-8 66c-1 9-6 14-16 14zM318 1150c-24 0-28-22-6-36l48-44h74l6 66c0 9-5 14-14 14z" fill={tomato} />
      {/* back and head, looking up and to the left */}
      <path d="M214 26c-62 6-104 48-112 104L10 92c-8-3-13 6-6 12l94 72c6 40 14 62 12 96-46 100-70 230-64 380 8 200 60 360 130 426h220c76-70 118-240 108-440-9-190-60-330-128-424 6-40 8-70 0-104-14-58-80-92-162-84z" fill={ink} />
      {/* belly */}
      <path d="M126 330c-34 92-48 200-44 318 6 190 46 330 108 394h104c70-66 108-216 98-396-8-140-46-250-104-326-40 34-112 40-162 10z" fill={paper} />
      {/* neck patch */}
      <path d="M252 158c50-14 92 12 92 66 0 50-32 84-78 96 24-46 24-116-14-162z" fill={marigold} />
      <path d="M126 330c10-30 14-46 12-72 26 34 80 58 128 62-34 36-94 36-140 10z" fill={marigold} />
      <path d="M98 176L30 124l72 30z" fill={tomato} />
      {/* flipper */}
      <path d="M396 372c74 90 108 230 104 366-1 36-26 40-40 8-34-78-92-190-112-280-14-66 14-134 48-94z" fill={ink} stroke={paper} strokeWidth="10" />
      <circle cx="188" cy="112" r="17" fill={paper} />
      <circle cx="182" cy="107" r="8" fill={ink} />
    </svg>
  );
}

function Door({ year }: { year: number }) {
  return (
    <svg viewBox="0 0 950 2030">
      <path d="M0 0h950v2030H0z" fill={ink} />
      <path d="M70 70h810v250H70z" fill={paper} />
      <path d="M475 320L475 70M475 320L190 70M475 320L760 70" stroke={ink} strokeWidth="26" />
      <path d="M70 370h810v1590H70z" fill={cobalt} />
      <path d="M170 470h270v560H170zM510 470h270v560H510zM170 1290h270v540H170zM510 1290h270v540H510z" fill="none" stroke={ink} strokeWidth="26" />
      <path d="M300 1110h350v76H300z" fill={marigold} stroke={ink} strokeWidth="16" />
      <circle cx="800" cy="1150" r="42" fill={marigold} stroke={ink} strokeWidth="16" />
      <text x="475" y="820" textAnchor="middle" fill={marigold} stroke={cobalt} strokeWidth="60" paintOrder="stroke" style={{ font: '900 300px var(--font-display)' }}>
        {year % 100}
      </text>
      <path d="M0 1960h950v70H0z" fill={tomato} />
    </svg>
  );
}

function Bus({ year }: { year: number }) {
  return (
    <svg viewBox="0 0 2600 4400">
      <path d="M380 3980h420v420H380zM1800 3980h420v420h-420z" fill={ink} />
      <path d="M0 1900h170v620H60c-34 0-60-26-60-60zM2430 1900h170v560c0 34-26 60-60 60h-110z" fill={ink} />
      <path d="M150 420C150 160 330 0 600 0h1400c270 0 450 160 450 420v3560c0 110-70 180-180 180H330c-110 0-180-70-180-180z" fill={tomato} />
      <path d="M330 560c0-160 100-260 270-260h650v960H330zM1350 300h650c170 0 270 100 270 260v700h-920z" fill={ink} />
      <path d="M330 2080h1940v1080H330z" fill={ink} />
      <path d="M560 1440h1480v440H560z" fill={ink} />
      <text x="1300" y="1782" textAnchor="middle" fill={marigold} style={{ font: '800 350px var(--font-mono)' }}>
        {year}
      </text>
      <path d="M1340 2080l520 0-700 1080H640z" fill={paper} opacity=".16" />
      <path d="M150 3300h2300v110H150z" fill={paper} />
      <circle cx="560" cy="3680" r="150" fill={paper} />
      <circle cx="2040" cy="3680" r="150" fill={paper} />
      <path d="M930 3560h740v240H930z" fill={marigold} />
      <path d="M150 3900h2300v80c0 110-70 180-180 180H330c-110 0-180-70-180-180z" fill={ink} />
      {/* the driver has seen the books */}
      <circle cx="1760" cy="2700" r="150" fill={paper} />
      <path d="M1590 2650c0-130 70-200 170-200s170 70 170 200z" fill={cobalt} />
      <path d="M1500 3160c0-190 100-300 260-300s260 110 260 300z" fill={cobalt} />
      <circle cx="1690" cy="2710" r="17" fill={ink} />
      <circle cx="1780" cy="2710" r="17" fill={ink} />
    </svg>
  );
}

function Giraffe() {
  return (
    <svg viewBox="0 0 330 550">
      {/* far legs */}
      <path d="M128 330l10 212h20l10-200zM262 330l8 212h20l0-220z" fill={ink} />
      {/* tail */}
      <path d="M296 262c22 18 26 60 20 100" fill="none" stroke={ink} strokeWidth="7" strokeLinecap="round" />
      <path d="M309 356l14 2 4 34-22-4z" fill={ink} />
      {/* near legs, body, neck, head in one piece */}
      <path
        d="M50 14L4 46c-6 5-5 15 3 17l34 8c8 2 14 1 20-2l8-3 30 204c0 16-1 34 3 54l6 218h24l12-192c34 8 66 6 92-4l6 196h24l8-206c18-30 26-56 20-82-8-34-40-44-84-46-34-2-52-14-62-44L98 24C94 12 84 6 74 8z"
        fill={paper}
        stroke={ink}
        strokeWidth="7"
        strokeLinejoin="round"
      />
      <path d="M110 520h27v24h-27zM238 520h27v24h-27z" fill={ink} />
      {/* patches */}
      <g fill={tomato}>
        <path d="M80 66l22-8 5 22-22 8zM88 100l24-8 6 26-24 6zM98 140l24-8 8 28-28 6zM104 180l30-8 10 26-34 8zM112 222l36-10 16 20-18 24-30-4z" />
        <path d="M170 214l36 2 6 30-28 14-20-18zM220 218l34 4 8 28-26 10-18-14zM264 228l20 12 4 28-20-6zM116 268l34 0 10 30-20 22-22-14zM166 274l32-10 18 26-18 28-28-10zM222 272l28-6 20 24-14 26-28-8zM264 290l22-14-2 34-12 18-14-16zM118 334l26 4-4 40-18 0zM246 334l26-2-4 44-18 0z" />
      </g>
      {/* horns, ear, eye, mouth */}
      <path d="M66 10L62-4M82 9L84-6" stroke={ink} strokeWidth="7" strokeLinecap="round" transform="translate(0 6)" />
      <path d="M94 22l26-8c2 14-8 22-22 20z" fill={ink} />
      <circle cx="58" cy="30" r="6" fill={ink} />
      <path d="M8 57l26 0" stroke={ink} strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

function Lighthouse() {
  return (
    <svg viewBox="0 0 800 2000">
      <path d="M0 2000c30-120 160-170 400-170s370 50 400 170z" fill={ink} />
      <path d="M270 520h260l110 1370H160z" fill={paper} />
      <path d="M255 700h290l22 270H233zM211 1240h378l22 270H189z" fill={tomato} />
      <path d="M170 1770h460l12 150H158z" fill={tomato} />
      <path d="M220 440h360v90H220zM280 200h240v240H280z" fill={ink} />
      <path d="M315 235h170v170H315z" fill={paper} />
      <path d="M250 200L400 60l150 140zM388 0h24v90h-24z" fill={tomato} />
      <path d="M345 1890v-130c0-74 110-74 110 0v130zM370 1040h60v110h-60z" fill={ink} />
    </svg>
  );
}

export function YardstickArt({ id, year }: { id: Yardstick['id']; year: number }) {
  switch (id) {
    case 'bottle': return <Bottle />;
    case 'cat': return <Cat />;
    case 'penguin': return <Penguin />;
    case 'door': return <Door year={year} />;
    case 'bus': return <Bus year={year} />;
    case 'giraffe': return <Giraffe />;
    case 'lighthouse': return <Lighthouse />;
  }
}
