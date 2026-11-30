// a dtcg color in any of its 14 spaces → srgb, since flutter's Color has no oklch. pure.
// out-of-gamut colors keep their lightness & hue & give up chroma (in oklch) until they fit.

type V3 = [number, number, number]
type M3 = [V3, V3, V3]

const mul = (m: M3, v: V3): V3 => m.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]) as V3
const inv = ([[a, b, c], [d, e, f], [g, h, i]]: M3): M3 => {
  const A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, det = a * A + b * B + c * C
  return [[A / det, (c * h - b * i) / det, (b * f - c * e) / det], [B / det, (a * i - c * g) / det, (c * d - a * f) / det], [C / det, (b * g - a * h) / det, (a * e - b * d) / det]]
}

// linear rgb → xyz, from css color 4. prophoto's is d50, the rest d65
const SRGB: M3 = [[0.41239079926595934, 0.357584339383878, 0.1804807884018343], [0.21263900587151027, 0.715168678767756, 0.07219231536073371], [0.01933081871559182, 0.11919477979462598, 0.9505321522496607]]
const P3: M3 = [[0.4865709486482162, 0.26566769316909306, 0.1982172852343625], [0.2289745640697488, 0.6917385218365064, 0.079286914093745], [0, 0.04511338185890264, 1.043944368900976]]
const A98: M3 = [[0.5766690429101305, 0.1855582379065463, 0.1882286462349947], [0.29734497525053605, 0.6273635662554661, 0.0752914584939978], [0.02703136138641234, 0.07068885253582723, 0.9913375368376388]]
const PROPHOTO: M3 = [[0.7977604896723027, 0.13518583717574031, 0.0313493495815248], [0.2880711282292934, 0.7118432178101014, 0.00008565396060525902], [0, 0, 0.8251046025104601]]
const REC2020: M3 = [[0.6369580483012914, 0.14461690358620832, 0.1688809751641721], [0.2627002120112671, 0.6779980715188708, 0.05930171646986196], [0, 0.028072693049087428, 1.060985057710791]]
const D50_D65: M3 = [[0.9554734527042182, -0.023098536874261423, 0.0632593086610217], [-0.028369706963208136, 1.0099954580058226, 0.021041398966943008], [0.012314001688319899, -0.020507696433477912, 1.3303659366080753]]
// oklab: xyz → lms, then lms' (cube roots) → lab
const LMS: M3 = [[0.819022437996703, 0.3619062600528904, -0.1288737815209879], [0.0329836539323885, 0.9292868615863434, 0.0361446663506424], [0.0481771893596242, 0.2642395317527308, 0.6335478284694309]]
const OKLAB: M3 = [[0.210454268309314, 0.7936177747023054, -0.0040720430116193], [1.9779985324311684, -2.42859224204858, 0.450593709617411], [0.0259040424655478, 0.7827717124575296, -0.8086757549230774]]
const XYZ_SRGB = inv(SRGB), XYZ_LMS = inv(LMS), LAB_LMS = inv(OKLAB)

const signed = (f: (x: number) => number) => (x: number) => Math.sign(x) * f(Math.abs(x))
const srgbToLinear = signed(x => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
const linearToSrgb = signed(x => (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055))
const a98ToLinear = signed(x => x ** (563 / 256))
const prophotoToLinear = signed(x => (x <= 16 / 512 ? x / 16 : x ** 1.8))
const rec2020ToLinear = signed(x => (x < 0.018053968510807 * 4.5 ? x / 4.5 : ((x + 0.09929682680944) / 1.09929682680944) ** (1 / 0.45)))

const rad = (deg: number) => (deg * Math.PI) / 180
const polar = ([l, c, h]: V3): V3 => [l, c * Math.cos(rad(h)), c * Math.sin(rad(h))]

function hslToSrgb([h, s, l]: V3): V3 {
  s /= 100
  l /= 100
  const f = (n: number) => {
    const k = (n + h / 30) % 12
    return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))
  }
  return [f(0), f(8), f(4)]
}
function hwbToSrgb([h, w, b]: V3): V3 {
  w /= 100
  b /= 100
  if (w + b >= 1) return [w / (w + b), w / (w + b), w / (w + b)]
  return hslToSrgb([h, 100, 50]).map(c => c * (1 - w - b) + w) as V3
}
// cie lab, d50
function labToXyz([l, a, b]: V3): V3 {
  const k = 24389 / 27, e = 216 / 24389, fy = (l + 16) / 116, fx = a / 500 + fy, fz = fy - b / 200
  const x = fx ** 3 > e ? fx ** 3 : (116 * fx - 16) / k, y = l > k * e ? fy ** 3 : l / k, z = fz ** 3 > e ? fz ** 3 : (116 * fz - 16) / k
  return [(x * 0.3457) / 0.3585, y, (z * (1 - 0.3457 - 0.3585)) / 0.3585]
}
const oklabToXyz = (lab: V3) => mul(XYZ_LMS, mul(LAB_LMS, lab).map(x => x ** 3) as V3)
const xyzToOklab = (xyz: V3) => mul(OKLAB, mul(LMS, xyz).map(Math.cbrt) as V3)
const rgb = (m: M3, linear: (x: number) => number) => (c: V3) => mul(m, c.map(linear) as V3)
const hue = (c: V3): V3 => [((c[0] % 360) + 360) % 360, c[1], c[2]]

/** each dtcg color space → xyz d65 */
const TO_XYZ: Record<string, (c: V3) => V3> = {
  srgb: rgb(SRGB, srgbToLinear),
  "srgb-linear": c => mul(SRGB, c),
  hsl: c => rgb(SRGB, srgbToLinear)(hslToSrgb(hue(c))),
  hwb: c => rgb(SRGB, srgbToLinear)(hwbToSrgb(hue(c))),
  lab: c => mul(D50_D65, labToXyz(c)),
  lch: c => mul(D50_D65, labToXyz(polar(c))),
  oklab: oklabToXyz,
  oklch: c => oklabToXyz(polar(c)),
  "display-p3": rgb(P3, srgbToLinear),
  "a98-rgb": rgb(A98, a98ToLinear),
  "prophoto-rgb": c => mul(D50_D65, rgb(PROPHOTO, prophotoToLinear)(c)),
  rec2020: rgb(REC2020, rec2020ToLinear),
  "xyz-d65": c => c,
  "xyz-d50": c => mul(D50_D65, c),
}

const fits = (c: V3) => c.every(x => x >= -1e-4 && x <= 1 + 1e-4)

/** a resolved dtcg color value → srgb red, green, blue & alpha, each 0 to 1. undefined if it isn't a color */
export function toSrgb(value: any): [r: number, g: number, b: number, a: number] | undefined {
  const to = TO_XYZ[value?.colorSpace], c = value?.components, a = value?.alpha ?? 1
  if (!to || !Array.isArray(c) || c.length !== 3 || typeof a !== "number") return
  const xyz = to(c.map(x => (typeof x === "number" ? x : 0)) as V3) // "none" reads as 0
  let lin = mul(XYZ_SRGB, xyz)
  if (!fits(lin)) {
    const [l, x, y] = xyzToOklab(xyz), L = Math.min(1, Math.max(0, l))
    const at = (k: number) => mul(XYZ_SRGB, oklabToXyz([L, x * k, y * k]))
    let lo = 0, hi = 1
    for (let i = 0; i < 24; i++) fits(at((lo + hi) / 2)) ? (lo = (lo + hi) / 2) : (hi = (lo + hi) / 2)
    lin = at(lo)
  }
  const [r, g, b] = lin.map(x => Math.min(1, Math.max(0, linearToSrgb(x)))) as V3
  return [r, g, b, Math.min(1, Math.max(0, a))]
}
