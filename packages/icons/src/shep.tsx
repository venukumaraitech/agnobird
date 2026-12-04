/**
 * Shep the sheepdog's head: the single source of truth for both the mascot (apps/site's Shep,
 * which animates these parts) and Shepherd's logo, so the two are always the same drawing.
 * Coordinates are in the mascot's 240 x 260 space.
 */
/** `k` scales the outlines; `lite` drops fine details. The logo uses both at small sizes. */
interface Part {
  k?: number
  lite?: boolean
}

export const SHEP = {
  out: '#3a1a0b',
  coat: '#ec6a1f',
  coatDeep: '#c84f10',
  coatLight: '#ff9a52',
  cream: '#fff6ea',
  creamShade: '#f4dcc0',
  ear: '#7a2e0e',
  earIn: '#a8471c',
  eye: '#2a140a',
  bandana: '#1f2a44',
} as const

const S = SHEP

export const ShepEarLeft = ({ k = 1, lite = false }: Part = {}) => (
  <>
    <path
      d="M80 56C56 46 34 70 40 110c2 12 16 14 22 2 8-16 14-34 24-46Z"
      fill={S.ear}
      stroke={S.out}
      strokeWidth={3.5 * k}
    />
    {!lite && <path d="M72 66c-14 2-22 18-22 36" stroke={S.earIn} strokeWidth="6" fill="none" />}
  </>
)

export const ShepEarRight = ({ k = 1, lite = false }: Part = {}) => (
  <>
    <path
      d="M160 56c24-10 46 14 40 54-2 12-16 14-22 2-8-16-14-34-24-46Z"
      fill={S.ear}
      stroke={S.out}
      strokeWidth={3.5 * k}
    />
    {!lite && <path d="M168 66c14 2 22 18 22 36" stroke={S.earIn} strokeWidth="6" fill="none" />}
  </>
)

/** Skull with cheek fluff and cowlick, the cream blaze and the brows. */
export const ShepFace = ({ k = 1, lite = false }: Part = {}) => (
  <>
    <path
      d="M120 40c-34 0-58 22-58 54 0 14 4 24 10 32l-6 6 10 2-2 8 10-4c10 8 22 12 36 12s26-4 36-12l10 4-2-8 10-2-6-6c6-8 10-18 10-32 0-32-24-54-58-54Z"
      fill={S.coat}
      stroke={S.out}
      strokeWidth={3.5 * k}
    />
    <path
      d="M112 42c2-10 8-16 14-18-2 6 0 10 4 14"
      fill={S.coat}
      stroke={S.out}
      strokeWidth={3.5 * k}
    />
    {!lite && (
      <path
        d="M84 60c8-8 20-12 30-12"
        stroke={S.coatLight}
        strokeWidth="5"
        fill="none"
        opacity="0.75"
      />
    )}
    <path
      d="M113 52c4-3 10-3 14 0l4 40c18 4 30 14 30 28 0 16-18 26-41 26s-41-10-41-26c0-14 12-24 30-28Z"
      fill={S.cream}
      stroke={S.out}
      strokeWidth={3 * k}
    />
    {!lite && (
      <>
        <path
          d="M86 128c10 10 24 14 34 14s24-4 34-14"
          stroke={S.creamShade}
          strokeWidth="4"
          fill="none"
        />
        <path d="M88 82c5-5 12-6 18-3" stroke={S.coatDeep} strokeWidth="4" fill="none" />
        <path d="M134 79c6-3 13-2 18 3" stroke={S.coatDeep} strokeWidth="4" fill="none" />
      </>
    )}
  </>
)

export const ShepEyes = ({ lite = false }: Part = {}) => (
  <>
    <ellipse cx="98" cy="100" rx={lite ? 11 : 10} ry={lite ? 13 : 12} fill={S.eye} />
    <ellipse cx="142" cy="100" rx={lite ? 11 : 10} ry={lite ? 13 : 12} fill={S.eye} />
    <circle cx="101.5" cy="95" r={lite ? 4.5 : 4} fill="#fff" />
    <circle cx="145.5" cy="95" r={lite ? 4.5 : 4} fill="#fff" />
    {!lite && (
      <>
        <circle cx="95" cy="105" r="1.8" fill="#fff" opacity="0.8" />
        <circle cx="139" cy="105" r="1.8" fill="#fff" opacity="0.8" />
      </>
    )}
  </>
)

/** Cheeks, nose and the open smile. */
export const ShepMuzzle = ({ k = 1, lite = false }: Part = {}) => (
  <>
    {!lite && (
      <>
        <ellipse cx="82" cy="120" rx="8" ry="4.5" fill="#f9739a" opacity="0.4" />
        <ellipse cx="158" cy="120" rx="8" ry="4.5" fill="#f9739a" opacity="0.4" />
      </>
    )}
    <path d="M109 114c0-4 5-6 11-6s11 2 11 6c0 6-6 10-11 10s-11-4-11-10Z" fill={S.eye} />
    {!lite && <ellipse cx="115" cy="111.5" rx="3.5" ry="2" fill="#fff" opacity="0.55" />}
    <path d="M120 124v4" stroke={S.out} strokeWidth={3 * k} />
    <path
      d="M104 128c4 14 28 14 32 0-6 4-12 4-16 0-4 4-10 4-16 0Z"
      fill="#6b1f0c"
      stroke={S.out}
      strokeWidth={3 * k}
    />
    <path d="M112 136c2 6 14 6 16 0-4-3-12-3-16 0Z" fill="#fb7185" />
  </>
)

/** The whole head, still. Small sizes use bolder outlines and drop the finest details. */
export const ShepHead = ({ k = 1, lite = false }: Part = {}) => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <ShepEarLeft k={k} lite={lite} />
    <ShepEarRight k={k} lite={lite} />
    <ShepFace k={k} lite={lite} />
    <ShepEyes k={k} lite={lite} />
    <ShepMuzzle k={k} lite={lite} />
  </g>
)
