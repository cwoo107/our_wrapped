import { memo, type ReactNode } from 'react';
import { C, type ColorName } from '../../kit';
import type { ArchetypeId } from '../../lib';

/**
 * The fourteen printed marks of the catalogue. One grammar for all of them, so they read as a set:
 *
 *   - the same plate: a flat field, one plain disc, a table edge along the bottom
 *   - one central everyday object made of circles, rectangles and straight cuts, no outlines
 *   - the right-hand side of the object is always in shade (a flat tint, never a gradient)
 *   - there is always a book, or part of one, in it somewhere
 *
 * Drawn in a 200 x 200 box. Literal hex and no ids, defs or external references, so a mark can be
 * repeated on a page and serialized to an image.
 */
const { ink, paper, tomato, marigold, cobalt, jade, rose, plum, sky } = C;

interface Plate {
  field: ColorName;
  disc: ColorName;
  table: ColorName;
  draw: () => ReactNode;
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const SHADE = 0.17;

const heart = 'M0 24C-7 12 -25 8 -25 -8C-25 -23 -7 -26 0 -12C7 -26 25 -23 25 -8C25 8 7 12 0 24Z';

/** A closed book, face out, centered on x,y. */
function Tome({ x, y, w, h, c, trim = paper, turn = 0 }: { x: number; y: number; w: number; h: number; c: string; trim?: string; turn?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} fill={c} />
      <rect x={-w / 2} y={-h / 2} width={w * 0.17} height={h} fill={ink} opacity="0.32" />
      <rect x={-w * 0.17} y={-h * 0.3} width={w * 0.5} height={h * 0.1} fill={trim} />
      <rect x={-w * 0.17} y={-h * 0.13} width={w * 0.34} height={h * 0.06} fill={trim} />
    </g>
  );
}

/** An open book lying toward us. x is the gutter, y the top of the gutter, w the full width. */
function Spread({ x, y, w, h, cover, lines = ink }: { x: number; y: number; w: number; h: number; cover: string; lines?: string }) {
  const s = w / 2;
  const lift = h * 0.24;
  const page = (k: 1 | -1) => `M${x} ${y}Q${x + k * s * 0.45} ${y - lift} ${x + k * s} ${y - lift * 0.35}V${y + h - lift * 0.35}Q${x + k * s * 0.45} ${y + h - lift} ${x} ${y + h}Z`;
  return (
    <g>
      <path d={`M${x - s - 5} ${y}H${x + s + 5}V${y + h + 4}H${x - s - 5}Z`} fill={cover} />
      <path d={page(-1)} fill={paper} />
      <path d={page(1)} fill={paper} />
      <path d={page(1)} fill={ink} opacity={SHADE} />
      {[0.3, 0.5, 0.7].map((t) =>
        ([-1, 1] as const).map((k) => (
          <path key={`${t}${k}`} d={`M${x + k * s * 0.14} ${y + h * t - lift * 0.42}Q${x + k * s * 0.5} ${y + h * t - lift * 1.02} ${x + k * s * 0.86} ${y + h * t - lift * 0.55}`} fill="none" stroke={lines} strokeWidth="2.4" />
        )),
      )}
    </g>
  );
}

const CATALOGUE: Record<ArchetypeId, Plate> = {
  // An hourglass. The books go in at the top and come out as sand.
  'time-traveler': {
    field: 'plum', disc: 'rose', table: 'ink',
    draw: () => (
      <>
        <rect x="62" y="40" width="6" height="130" fill={marigold} />
        <rect x="132" y="40" width="6" height="130" fill={marigold} />
        <path d="M71 40H129C129 78 107 88 105 103C107 118 129 126 129 166H71C71 126 93 118 95 103C93 88 71 78 71 40Z" fill={sky} />
        <Tome x={100} y={64} w={29} h={39} c={cobalt} trim={marigold} turn={-14} />
        <rect x="98.2" y="89" width="3.6" height="50" fill={tomato} />
        <path d="M71 166C71 156 72 150 75 145Q92 142 100 124Q108 142 125 145C128 150 129 156 129 166Z" fill={tomato} />
        <path d="M100 40H129C129 78 107 88 105 103C107 118 129 126 129 166H100Z" fill={ink} opacity={SHADE} />
        <rect x="50" y="28" width="100" height="14" fill={marigold} />
        <rect x="50" y="164" width="100" height="14" fill={marigold} />
        <path d="M100 28H150V42H100ZM100 164H150V178H100Z" fill={ink} opacity={SHADE} />
      </>
    ),
  },
  // Moved in: a house roofed with an open book, one author's spines along the garden wall.
  devotee: {
    field: 'tomato', disc: 'marigold', table: 'plum',
    draw: () => (
      <>
        {[14, 28, 42, 146, 160, 174].map((x, i) => (
          <g key={x}>
            <rect x={x} y={130} width="12.6" height="46" fill={cobalt} />
            <rect x={x} y={137} width="12.6" height="3.4" fill={paper} />
            <rect x={x} y={164} width="12.6" height="3.4" fill={paper} />
            {i > 2 && <rect x={x} y={130} width="12.6" height="46" fill={ink} opacity={SHADE} />}
          </g>
        ))}
        <path d="M100 60L142 96V176H58V96Z" fill={paper} />
        <path d="M100 60L142 96V176H100Z" fill={ink} opacity={SHADE} />
        <path d="M100 47L160 98L153 107L100 62L47 107L40 98Z" fill={paper} />
        <path d="M100 53L156 102M100 58L154 105M100 53L44 102M100 58L46 105" stroke={ink} strokeWidth="1.2" />
        <path d="M100 28L172 89L161 99L100 47L39 99L28 89Z" fill={cobalt} />
        <path d="M100 28L172 89L161 99L100 47Z" fill={ink} opacity={0.28} />
        <circle cx="100" cy="98" r="15" fill={ink} />
        <path d="M89 96.500A11 11 0 0 1 98.5 87V96.500ZM101.5 87A11 11 0 0 1 111 96.500H101.500ZM89 99.500H98.500V109A11 11 0 0 1 89 99.500ZM101.5 99.500H111A11 11 0 0 1 101.5 109Z" fill={marigold} />
        <path d="M84 176V141A16 16 0 0 1 116 141V176Z" fill={tomato} />
        <circle cx="109" cy="156" r="2.6" fill={ink} />
      </>
    ),
  },
  // A compass, resting on the map it is about to disagree with.
  explorer: {
    field: 'jade', disc: 'marigold', table: 'moss',
    draw: () => (
      <>
        <Spread x={100} y={138} w={168} h={44} cover={tomato} lines={cobalt} />
        <circle cx="100" cy="27" r="10" fill="none" stroke={ink} strokeWidth="6" />
        <rect x="93" y="33" width="14" height="12" fill={ink} />
        <circle cx="100" cy="98" r="59" fill={ink} />
        <circle cx="100" cy="98" r="49" fill={paper} />
        {range(24).map((i) => (
          <rect key={i} x={i % 6 ? 99.2 : 97.5} y="52" width={i % 6 ? 1.6 : 5} height={i % 6 ? 5 : 11} fill={ink} transform={`rotate(${i * 15} 100 98)`} />
        ))}
        <g transform="rotate(38 100 98)">
          <path d="M100 55L113 98H87Z" fill={tomato} />
          <path d="M100 141L113 98H87Z" fill={cobalt} />
          <path d="M100 55L113 98L100 141Z" fill={ink} opacity="0.25" />
        </g>
        <circle cx="100" cy="98" r="6" fill={marigold} />
      </>
    ),
  },
  // A doorstop with somewhere to be.
  marathoner: {
    field: 'marigold', disc: 'paper', table: 'tomato',
    draw: () => (
      <>
        <path d="M8 78H40M0 97H32M12 116H36" stroke={ink} strokeWidth="5" />
        <g fill="none" stroke={ink} strokeWidth="11" strokeLinejoin="round">
          <path d="M84 118L68 145L37 141" />
          <path d="M60 74L42 91L54 107" strokeWidth="8" />
          <path d="M116 118L145 133L137 164" />
        </g>
        <path d="M41 131L28 124L22 150Q24 158 33 156L39 148Z" fill={cobalt} />
        <path d="M129 160H144Q148 167 161 169Q167 172 165 178H127Z" fill={cobalt} />
        <g transform="rotate(7 100 80)">
          <path d="M56 40L67 26H152L141 40Z" fill={paper} />
          <path d="M62 33H147M59 37H144" stroke={ink} strokeWidth="1.3" />
          <path d="M141 122L152 109V26L141 40Z" fill={ink} />
          <rect x="52" y="39" width="40" height="83" fill={plum} />
          <rect x="52" y="49" width="40" height="5" fill={marigold} />
          <rect x="52" y="107" width="40" height="5" fill={marigold} />
          <rect x="92" y="39" width="50" height="83" fill={tomato} />
          <rect x="98" y="57" width="38" height="29" fill={paper} />
          <text x="117" y="79" textAnchor="middle" fontFamily="'Fraunces Variable', Georgia, serif" fontWeight="900" fontSize="23" letterSpacing="-1" fill={ink}>42</text>
        </g>
        <path d="M144 84L162 95L173 78" fill="none" stroke={ink} strokeWidth="8" strokeLinejoin="round" />
      </>
    ),
  },
  // A stopwatch going fast enough to lift its own pages.
  sprinter: {
    field: 'sky', disc: 'marigold', table: 'cobalt',
    draw: () => (
      <>
        {([1, -1] as const).map((k) => (
          <g key={k} transform={k < 0 ? 'translate(200 0) scale(-1 1)' : undefined}>
            <path d="M130 122L176 124L166 141L130 141Z" fill={paper} />
            <path d="M130 99L188 95L180 119L130 121Z" fill={paper} />
            <path d="M130 74L198 61L190 92L130 100Z" fill={paper} />
            <path d="M130 121L180 119L178 124L130 127ZM130 100L190 92L187 99L130 106Z" fill={ink} opacity="0.3" />
            {k > 0 && <path d="M130 74L198 61L190 92L188 95L180 119L176 124L166 141H130Z" fill={ink} opacity={SHADE} />}
            <path d="M154 80L186 74M154 88L182 84M154 108L178 106M154 131L166 131.5" stroke={ink} strokeWidth="2.4" />
          </g>
        ))}
        <rect x="92" y="28" width="16" height="20" fill={ink} />
        <rect x="83" y="20" width="34" height="13" fill={tomato} />
        <rect x="137" y="47" width="17" height="14" fill={ink} transform="rotate(42 145 54)" />
        <circle cx="100" cy="108" r="61" fill={tomato} />
        <path d="M100 47A61 61 0 0 1 100 169Z" fill={ink} opacity={SHADE} />
        <circle cx="100" cy="108" r="47" fill={paper} />
        <path d="M100 108V61A47 47 0 0 1 140.7 131.500Z" fill={marigold} />
        {range(12).map((i) => (
          <rect key={i} x="98.3" y="65" width="3.4" height={i % 3 ? 5 : 10} fill={ink} transform={`rotate(${i * 30} 100 108)`} />
        ))}
        <path d="M95 111L135 128L102 101Z" fill={ink} />
        <circle cx="100" cy="108" r="7" fill={ink} />
      </>
    ),
  },
  // Four boards agree on the way. One does not.
  contrarian: {
    field: 'cobalt', disc: 'sky', table: 'plum',
    draw: () => (
      <>
        <rect x="94" y="22" width="12" height="156" fill={ink} />
        {[34, 60, 130].map((y, i) => (
          <g key={y} transform={`translate(${[0, 6, 2][i]} ${y})`}>
            <path d="M58 0H140L154 11L140 22H58Z" fill={paper} />
            <path d="M100 0H140L154 11L140 22H100Z" fill={ink} opacity={SHADE} />
            <path d={`M68 11H${[126, 114, 130][i]}`} stroke={ink} strokeWidth="4" />
          </g>
        ))}
        <path d="M150 87H48L18 107L48 127H150Z" fill={tomato} />
        <path d="M100 87H150V127H100Z" fill={ink} opacity={SHADE} />
        <path d="M52 107H136" stroke={paper} strokeWidth="7" />
        <circle cx="100" cy="22" r="8" fill={marigold} />
        <rect x="58" y="168" width="78" height="10" fill={marigold} />
        <rect x="66" y="159" width="66" height="9" fill={rose} />
        <path d="M66 168H70V178H66ZM72 159H76V168H72Z" fill={ink} />
        <path d="M100 168H136V178H100ZM100 159H132V168H100Z" fill={ink} opacity={SHADE} />
      </>
    ),
  },
  // A book with its heart on its cover.
  enthusiast: {
    field: 'rose', disc: 'marigold', table: 'plum',
    draw: () => (
      <>
        <g transform="rotate(-6 100 106)">
          <path d="M62 34H146V170H62Z" fill={ink} />
          <path d="M60 38H142V174H60Z" fill={paper} />
          <path d="M54 34H138V166H54Z" fill={tomato} />
          <rect x="54" y="34" width="13" height="132" fill={ink} opacity="0.32" />
          <path d="M96 34H138V166H96Z" fill={ink} opacity="0.1" />
          <path d={heart} transform="translate(102 98) scale(1.28)" fill={paper} />
          <path d="M112 162H126V188L119 181L112 188Z" fill={cobalt} />
        </g>
        <path d={heart} transform="translate(30 62) rotate(-16) scale(.5)" fill={tomato} />
        <path d={heart} transform="translate(172 52) rotate(14) scale(.62)" fill={tomato} />
        <path d={heart} transform="translate(178 116) rotate(20) scale(.38)" fill={tomato} />
        <path d={heart} transform="translate(26 124) rotate(-10) scale(.34)" fill={tomato} />
      </>
    ),
  },
  // Page one, returned with notes.
  critic: {
    field: 'moss', disc: 'jade', table: 'ink',
    draw: () => (
      <>
        <g transform="rotate(-5 90 100)">
          <rect x="46" y="28" width="98" height="142" fill={ink} />
          <rect x="40" y="24" width="98" height="142" fill={paper} />
          <path d="M52 44H104M52 60H126M52 74H120M52 88H126M52 102H98M52 122H126M52 136H112M52 150H122" stroke={ink} strokeWidth="4.4" />
          <path d="M48 74Q54 66 60 74T72 74T84 74T96 74T108 74T124 74" fill="none" stroke={tomato} strokeWidth="4" />
          <ellipse cx="76" cy="102" rx="33" ry="11" fill="none" stroke={tomato} strokeWidth="4" />
          <path d="M50 116L128 142M50 142L128 116" stroke={tomato} strokeWidth="5" />
        </g>
        <g transform="translate(112 126) rotate(40)">
          <path d="M0 0L-11 -25H11Z" fill={paper} />
          <path d="M0 0L-4.5 -10H4.500Z" fill={ink} />
          <rect x="-11" y="-112" width="22" height="87" fill={tomato} />
          <rect x="1" y="-112" width="10" height="87" fill={ink} opacity="0.24" />
          <rect x="-11" y="-120" width="22" height="9" fill={marigold} />
          <rect x="-11" y="-134" width="22" height="14" fill={rose} />
        </g>
      </>
    ),
  },
  // Dinner.
  omnivore: {
    field: 'marigold', disc: 'tomato', table: 'moss',
    draw: () => (
      <>
        <circle cx="104" cy="108" r="59" fill={ink} />
        <circle cx="100" cy="104" r="59" fill={paper} />
        <circle cx="100" cy="104" r="46" fill="none" stroke={ink} strokeWidth="2" opacity="0.35" />
        <Tome x={100} y={105} w={54} h={74} c={cobalt} trim={marigold} turn={9} />
        <g fill={paper}>
          <circle cx="137" cy="73" r="13" />
          <circle cx="121" cy="64" r="10" />
          <circle cx="139" cy="91" r="9" />
        </g>
        <g fill={ink}>
          <path d="M9 44H14.500V78H19V44H24.500V78H29V44H34.500V82Q34 93 26.5 95V172H17V95Q9.5 93 9 82Z" />
          <path d="M173 44Q193 60 190 112H181V172H173Z" />
        </g>
      </>
    ),
  },
  // Every spine on the shelf is a spine. One of them is the spine.
  specialist: {
    field: 'rose', disc: 'paper', table: 'ink',
    draw: () => (
      <>
        {range(10).map((i) => {
          const h = [98, 90, 102, 94, 100, 92, 103, 96, 89, 99][i];
          const x = 8 + i * 18.5;
          return (
            <g key={i}>
              <rect x={x} y={176 - h} width="16.8" height={h} fill={plum} />
              <rect x={x} y={176 - h + 9} width="16.8" height="3.5" fill={rose} />
              <rect x={x} y="160" width="16.8" height="3.5" fill={rose} />
            </g>
          );
        })}
        <path d="M128 118L140 106L188 154L174 168Z" fill={ink} />
        <path d="M152 128L160 120L188 148L176 160Z" fill={marigold} />
        <circle cx="94" cy="80" r="58" fill={ink} />
        <circle cx="94" cy="80" r="47" fill={sky} />
        <path d="M47.5 72H60V100H51.500A47 47 0 0 1 47.5 72ZM128 47.500A47 47 0 0 1 128 112.500Z" fill={plum} />
        <path d="M68 41A47 47 0 0 1 120 41V119A47 47 0 0 1 68 119Z" fill={tomato} />
        <path d="M94 33A47 47 0 0 1 120 41V119A47 47 0 0 1 94 127Z" fill={ink} opacity={SHADE} />
        <path d="M68 50H120V57H68ZM68 103H120V110H68Z" fill={marigold} />
        <path d="M80 72H108V78H80ZM84 84H104V90H84Z" fill={paper} />
      </>
    ),
  },
  // Heavy weather, hardbacks expected by evening.
  binger: {
    field: 'cobalt', disc: 'marigold', table: 'ink',
    draw: () => (
      <>
        <path d="M38 104L32 122M94 100L86 124M126 102L120 120M172 100L165 120" stroke={paper} strokeWidth="5" />
        <Tome x={60} y={126} w={29} h={40} c={rose} trim={ink} turn={-24} />
        <Tome x={110} y={142} w={32} h={44} c={tomato} turn={14} />
        <Tome x={154} y={128} w={28} h={38} c={jade} turn={-16} />
        <Tome x={24} y={154} w={23} h={31} c={sky} trim={ink} turn={26} />
        <Tome x={76} y={172} w={23} h={31} c={paper} trim={tomato} turn={-72} />
        <Tome x={180} y={166} w={23} h={31} c={rose} trim={ink} turn={38} />
        <g fill={paper}>
          <circle cx="50" cy="74" r="25" />
          <circle cx="86" cy="52" r="35" />
          <circle cx="129" cy="58" r="28" />
          <circle cx="156" cy="78" r="21" />
          <rect x="50" y="68" width="106" height="31" />
        </g>
        <path d="M25 74A25 25 0 0 0 50 99H156A21 21 0 0 0 177 78Q166 86 150 81Q128 94 106 83Q80 96 58 83Q40 88 25 74Z" fill={ink} opacity="0.2" />
      </>
    ),
  },
  // Tock.
  metronome: {
    field: 'jade', disc: 'paper', table: 'moss',
    draw: () => (
      <>
        <path d="M44 36A100 100 0 0 0 24 56M156 36A100 100 0 0 1 176 56" fill="none" stroke={ink} strokeWidth="6" />
        <path d="M78 28H122L152 166H48Z" fill={tomato} />
        <path d="M100 28H122L152 166H100Z" fill={ink} opacity={SHADE} />
        <path d="M86 41H114L132 134H68Z" fill={ink} />
        {range(6).map((i) => (
          <rect key={i} x={100 - (i % 2 ? 6 : 10)} y={52 + i * 13} width={i % 2 ? 12 : 20} height="3" fill={paper} />
        ))}
        <g transform="rotate(-24 100 148)">
          <rect x="97" y="14" width="6" height="134" fill={marigold} />
          <Tome x={100} y={54} w={35} h={47} c={cobalt} trim={marigold} />
        </g>
        <circle cx="100" cy="148" r="8" fill={marigold} />
        <path d="M40 164H160V179H40Z" fill={ink} />
      </>
    ),
  },
  // Page one, hung up to dry.
  zeitgeist: {
    field: 'sky', disc: 'rose', table: 'marigold',
    draw: () => (
      <>
        <path d="M0 30Q100 56 200 30" fill="none" stroke={ink} strokeWidth="4" />
        <path d="M54 46L148 42V149H54Z" fill={ink} />
        <path d="M48 43H144V148H48Z" fill={paper} />
        <rect x="58" y="55" width="76" height="14" fill={ink} />
        <rect x="58" y="76" width="42" height="44" fill={marigold} />
        <circle cx="79" cy="98" r="14" fill={tomato} />
        <path d="M107 78H134M107 88H134M107 98H128M107 108H134M107 118H124" stroke={ink} strokeWidth="3.8" />
        <path d="M48 129H144V148H138V167A5 5 0 0 1 128 167V148H112V157A5 5 0 0 1 102 157V148H88V174A5.5 5.5 0 0 1 77 174V148H65V160A4.5 4.5 0 0 1 56 160V148H48Z" fill={plum} />
        <path d="M96 43H144V148H138V167A5 5 0 0 1 128 167V148H112V157A5 5 0 0 1 102 157V148H96Z" fill={ink} opacity="0.12" />
        <ellipse cx="82.5" cy="190" rx="19" ry="4.5" fill={plum} />
        <ellipse cx="133" cy="187" rx="11" ry="3" fill={plum} />
        <path d="M61 26H72V56H61ZM121 26H132V56H121Z" fill={cobalt} />
        <path d="M65.5 34H67.500V52H65.500ZM125.5 34H127.500V52H125.500Z" fill={paper} />
      </>
    ),
  },
  // One book, under glass.
  curator: {
    field: 'moss', disc: 'marigold', table: 'plum',
    draw: () => (
      <>
        <path d="M62 160H138L130 200H70Z" fill={paper} />
        <path d="M100 160H138L130 200H100Z" fill={ink} opacity={SHADE} />
        <circle cx="100" cy="24" r="8" fill={ink} />
        <path d="M48 150V84A52 52 0 0 1 152 84V150Z" fill={sky} />
        <Tome x={100} y={111} w={50} h={72} c={tomato} trim={paper} />
        <path d="M100 32A52 52 0 0 1 152 84V150H100Z" fill={ink} opacity="0.12" />
        <path d="M58 134V86A42 42 0 0 1 72 55" fill="none" stroke={paper} strokeWidth="6" />
        <path d="M38 147H162V162H38Z" fill={ink} />
      </>
    ),
  },
};

export const EMBLEM_IDS = Object.keys(CATALOGUE) as ArchetypeId[];

export const ArchetypeEmblem = memo(function ArchetypeEmblem({ id, className }: { id: ArchetypeId; className?: string }) {
  const p = CATALOGUE[id];
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden>
      <rect width="200" height="200" fill={C[p.field]} />
      <circle cx="100" cy="100" r="84" fill={C[p.disc]} />
      <rect y="176" width="200" height="24" fill={C[p.table]} />
      {p.draw()}
    </svg>
  );
});
