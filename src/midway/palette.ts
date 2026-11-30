import { theme } from '../carnival';

const { colors } = theme;

/**
 * The midway map's snowy Christmas palette, after the film Jingle All the Way.
 * Tent reds, creams and golds come from the carnival theme; the winter sky,
 * the snow (still called grass, since it covers the grass tiles), the paths
 * and other scenery shades only the map uses live here.
 */
export const palette = {
  sky: '#8fb3d9',
  skyHigh: '#3d5f95',
  cloud: '#eef3fa',
  cloudShade: '#c9d6e8',
  haze: '#c4d8ec',

  grass: '#e9f1f8',
  grassDark: '#c3d4e6',
  grassEdge: '#aabfd6',
  grassLight: '#f7fbff',
  path: '#c9b9a6',
  pathShade: '#b3a28d',
  hedge: '#2f7a4a',
  hedgeDark: '#1f5c37',
  hedgeLight: '#40955c',
  shadow: 'rgba(40, 60, 100, 0.22)',

  red: colors.stripeA,
  redShade: '#b8283a',
  cream: colors.stripeB,
  creamShade: '#e3d9c2',
  gold: colors.accent,
  goldShade: '#e0a91c',
  green: '#2f8f4e',
  greenShade: '#21683a',
  sky2: colors.water,
  pink: '#ff8fa3',
  pinkShade: '#e0697f',
  purple: '#c084fc',
  wood: colors.wood,
  woodDark: '#6b4429',
  woodLight: '#b7834f',
  board: '#c8955b',
  metal: '#e9e4f2',
  metalShade: '#b9b0cc',
  ink: colors.background,
  opening: '#4a2a28',
  closed: '#a99cc4',
  closedShade: '#8a7daa',
  white: '#ffffff',
  snow: 'rgba(255, 255, 255, 0.85)',

  skins: ['#f1c27d', '#c68642', '#8d5524', '#e0ac69', '#ffdbac'],
  hairs: ['#3b2219', '#1b1035', '#a55728', '#e6c35c', '#6b4429'],
  // Winter coats, and a few Christmas jumpers.
  shirts: [colors.stripeA, '#2f8f4e', '#3d5f95', colors.danger, '#7a3b8f', colors.stripeB],
  pants: ['#2d3a6b', '#3b2a4f', '#5a4a3a'],
  bunting: [colors.stripeA, colors.accent, '#2f8f4e', colors.stripeB],
  balloons: [colors.stripeA, colors.accent, '#2f8f4e', colors.stripeB, '#3d5f95'],
} as const;
