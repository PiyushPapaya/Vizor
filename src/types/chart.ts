export type ChartType = 
  | 'line' 
  | 'bar' 
  | 'barHorizontal'
  | 'pie' 
  | 'donut'
  | 'area' 
  | 'scatter' 
  | 'bubble'
  | 'radar'
  | 'radialBar'
  | 'composed'
  | 'funnel'
  | 'treemap'
  | 'waterfall';

export interface Dataset {
  id: string;
  name: string;
  /** `null` marks a missing value and is drawn as a gap. */
  values: (number | null)[];
  color: string;
  /** Set when the user picked a colour; otherwise the colour scheme decides. */
  customColor?: string;
  visible: boolean;
}

export interface ChartData {
  labels: string[];
  datasets: Dataset[];
}

export interface ChartAnnotation {
  id: string;
  type: 'line' | 'referenceLine' | 'area';
  label: string;
  value?: number;
  /** Vertical lines mark a category instead of a value. */
  category?: string;
  color: string;
  visible: boolean;
  orientation?: 'horizontal' | 'vertical';
  strokeDasharray?: string;
  y1?: number;
  y2?: number;
}

export interface ChartConfig {
  id: string;
  name: string;
  type: ChartType;
  title: string;
  subtitle?: string;
  source?: string;
  /** The series shown by chart types that can only show one. */
  seriesId?: string;
  xAxisLabel: string;
  yAxisLabel: string;
  showLegend: boolean;
  showGrid: boolean;
  showTooltip: boolean;
  backgroundColor: string;
  animated: boolean;
  stacked?: boolean;
  smooth?: boolean;
  // Customization options
  strokeWidth?: number;
  fontSize?: number;
  barRadius?: number;
  opacity?: number;
  showDataLabels?: boolean;
  legendPosition?: 'top' | 'bottom' | 'left' | 'right';
  colorScheme?: 'modern' | 'default' | 'vibrant' | 'pastel' | 'monochrome' | 'ocean' | 'sunset' | 'neon' | 'earth' | 'candy' | 'custom';
  customColors?: string[];
  gridType?: 'solid' | 'dashed' | 'dotted' | 'none';
  gridSize?: number;
  gridOpacity?: number;
  // Annotations
  annotations?: ChartAnnotation[];
  
  // === NEW: Axis Options ===
  xAxisMin?: number;
  xAxisMax?: number;
  yAxisMin?: number;
  yAxisMax?: number;
  yAxisTickCount?: number;
  axisFormat?: 'number' | 'currency' | 'percent' | 'compact';
  axisCurrency?: string; // e.g., '$', '€', '£'
  axisDecimals?: number;
  xAxisRotation?: number; // -90 to 90 degrees
  showXAxis?: boolean;
  showYAxis?: boolean;
  
  // === NEW: Chart-Specific Options ===
  // Pie/Donut
  pieStartAngle?: number;
  pieInnerRadius?: number; // 0-100 as percentage
  pieLabelPosition?: 'inside' | 'outside' | 'none';
  
  // Bar
  barGap?: number; // percentage gap between bars
  barCategoryGap?: number; // percentage gap between categories
  /** Value axis ends just above the data and columns stop growing at a sensible width. */
  fitted?: boolean;
  
  // Line/Area
  pointSize?: number;
  pointStyle?: 'circle' | 'square' | 'diamond' | 'triangle' | 'none';
  fillOpacity?: number; // for area charts
  
  // === NEW: Tooltip Options ===
  tooltipStyle?: 'default' | 'compact' | 'detailed';
  sharedTooltip?: boolean;
  
  // === NEW: Data Label Options ===
  dataLabelPosition?: 'top' | 'center' | 'bottom' | 'inside' | 'outside';
  dataLabelFormat?: 'value' | 'percent' | 'both';
}

export interface Project {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  data: ChartData;
  config: ChartConfig;
}

/** New charts. Order checked for neighbouring colours under colour vision deficiency, on both backgrounds. */
const MODERN_COLORS = [
  '#3D5AF1', // Royal blue
  '#12A594', // Teal
  '#E8590C', // Orange
  '#8E4EC6', // Violet
  '#C08A00', // Gold
  '#D6409F', // Pink
  '#2B8A3E', // Green
  '#0C8CE9', // Sky
];

/** Charts from before the modern palette, and links that name no palette. Must not change. */
export const CHART_COLORS = [
  '#1487C8', // Blue
  '#E8710A', // Orange
  '#6B5BD2', // Violet
  '#2E9E5B', // Green
  '#C2377B', // Magenta
  '#B8860B', // Gold
  '#0E9AA0', // Teal
  '#D23B3B', // Red
];

export const COLOR_SCHEMES = {
  modern: MODERN_COLORS,
  default: CHART_COLORS,
  vibrant: [
    'hsl(348, 83%, 62%)',  // Bright Red
    'hsl(176, 69%, 52%)',  // Turquoise
    'hsl(54, 91%, 62%)',   // Bright Yellow
    'hsl(158, 64%, 60%)',  // Mint
    'hsl(351, 76%, 68%)',  // Coral
    'hsl(261, 60%, 70%)'   // Lavender
  ],
  pastel: [
    'hsl(199, 53%, 78%)',  // Soft Blue
    'hsl(261, 51%, 78%)',  // Soft Purple
    'hsl(338, 68%, 84%)',  // Soft Pink
    'hsl(54, 77%, 88%)',   // Soft Yellow
    'hsl(158, 44%, 77%)',  // Soft Green
    'hsl(217, 50%, 80%)'   // Soft Indigo
  ],
  monochrome: [38, 66, 50, 78, 30, 58].map(lightness => `hsl(200, 72%, ${lightness}%)`),
  ocean: [
    'hsl(199, 84%, 55%)',  // Ocean Blue
    'hsl(184, 77%, 34%)',  // Deep Teal
    'hsl(172, 66%, 50%)',  // Turquoise
    'hsl(197, 71%, 73%)',  // Light Blue
    'hsl(210, 100%, 56%)', // Sky Blue
    'hsl(187, 85%, 43%)'   // Cyan
  ],
  sunset: [
    'hsl(14, 91%, 58%)',   // Coral
    'hsl(25, 95%, 63%)',   // Orange
    'hsl(45, 97%, 62%)',   // Gold
    'hsl(340, 82%, 52%)',  // Pink
    'hsl(291, 64%, 42%)',  // Purple
    'hsl(4, 90%, 58%)'     // Red
  ],
  neon: [
    '#FF006E',  // Hot pink
    '#00F5FF',  // Cyan
    '#FFBE0B',  // Yellow
    '#8338EC',  // Purple
    '#3A86FF',  // Blue
    '#FB5607'   // Orange
  ],
  earth: [
    '#2D6A4F',  // Forest green
    '#52B788',  // Green
    '#B7E4C7',  // Light green
    '#DDA15E',  // Tan
    '#BC6C25',  // Brown
    '#6C584C'   // Dark brown
  ],
  candy: [
    '#FFB6D9',  // Pink
    '#A8DADC',  // Light blue
    '#F4E285',  // Yellow
    '#D4A5A5',  // Rose
    '#B6E2D3',  // Mint
    '#E8C4D9'   // Lavender
  ],
};

/** What a setting means when a stored chart or a link leaves it out. New looks belong in NEW_CHART_STYLE. */
export const DEFAULT_CHART_CONFIG: ChartConfig = {
  id: '',
  name: 'Untitled Chart',
  type: 'bar',
  title: '',
  xAxisLabel: '',
  yAxisLabel: '',
  showLegend: true,
  showGrid: true,
  showTooltip: true,
  backgroundColor: 'transparent',
  animated: true,
  stacked: false,
  smooth: false,
  strokeWidth: 2,
  fontSize: 12,
  barRadius: 4,
  opacity: 100,
  legendPosition: 'top',
  colorScheme: 'default',
  // New defaults
  showXAxis: true,
  showYAxis: true,
  yAxisTickCount: 5,
  axisFormat: 'number',
  axisCurrency: '€',
  pieStartAngle: 0,
  pieInnerRadius: 0,
  pieLabelPosition: 'outside',
  barGap: 4,
  barCategoryGap: 20,
  fitted: false,
  pointSize: 4,
  pointStyle: 'circle',
  fillOpacity: 30,
  tooltipStyle: 'default',
  sharedTooltip: true,
  dataLabelPosition: 'top',
  dataLabelFormat: 'value',
};

/** The look of charts made from now on. */
export const NEW_CHART_STYLE = {
  colorScheme: 'modern',
  fitted: true,
  barRadius: 6,
  barCategoryGap: 30,
  strokeWidth: 2.5,
} satisfies Partial<ChartConfig>;
