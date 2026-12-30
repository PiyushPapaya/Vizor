import { ChartConfig, ChartData, CHART_COLORS, NEW_CHART_STYLE } from '@/types/chart';

/** Invented sample tables, so that people without data at hand can try things out. */
export interface Example {
  id: string;
  data: ChartData;
  config: Partial<ChartConfig>;
}

const table = (labels: string[], series: [string, (number | null)[]][]): ChartData => ({
  labels,
  datasets: series.map(([name, values], i) => ({ id: `s${i + 1}`, name, values, color: CHART_COLORS[i], visible: true })),
});

export const getExamples = (locale: string): Example[] => {
  const de = locale.startsWith('de');
  const pick = (german: string, english: string) => (de ? german : english);
  const months = de
    ? ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez']
    : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const examples: Example[] = [
    {
      id: 'sales',
      data: table(months.slice(0, 6), [
        [pick('Filiale Nord', 'North branch'), [42.5, 38.2, 51.4, 49.8, 56.1, 61.7]],
        [pick('Filiale Süd', 'South branch'), [31.0, 34.6, 33.9, 41.2, 44.8, 47.3]],
      ]),
      config: { type: 'bar', title: pick('Umsatz pro Monat', 'Revenue per month'), subtitle: pick('in Tausend Euro', 'in thousand euros') },
    },
    {
      id: 'survey',
      data: table(
        de ? ['Anfahrt und Lage', 'Öffnungszeiten', 'Auswahl', 'Beratung', 'Preise'] : ['Getting there', 'Opening hours', 'Selection', 'Advice', 'Prices'],
        [[pick('Zufrieden', 'Satisfied'), [81, 74, 69, 63, 48]]]
      ),
      config: {
        type: 'barHorizontal', title: pick('Beratung und Preise schneiden am schlechtesten ab', 'Advice and prices score lowest'),
        subtitle: pick('Anteil der Zufriedenen', 'Share of satisfied customers'), axisFormat: 'percent', showDataLabels: true, showYAxis: false, showGrid: false,
      },
    },
    {
      id: 'budget',
      data: table(
        de ? ['Miete', 'Essen', 'Mobilität', 'Freizeit', 'Rücklage'] : ['Rent', 'Food', 'Transport', 'Leisure', 'Savings'],
        [[pick('Anteil', 'Share'), [42, 23, 9, 14, 12]]]
      ),
      config: { type: 'donut', title: pick('Wohin das Monatsbudget geht', 'Where the monthly budget goes'), axisFormat: 'percent' },
    },
    {
      id: 'temperature',
      data: table(months, [
        [pick('Messstation A', 'Station A'), [1.2, 2.4, 6.1, 10.3, 14.9, 18.2, 20.1, 19.6, 15.2, 10.4, 5.3, 2.1]],
        [pick('Messstation B', 'Station B'), [-2.1, -1.0, 2.8, 7.2, 11.6, 14.8, null, 16.4, 12.1, 7.5, 2.2, -1.2]],
      ]),
      config: { type: 'line', title: pick('Temperatur im Jahresverlauf', 'Temperature over the year'), subtitle: '°C' },
    },
    {
      id: 'result',
      data: table(
        de ? ['Erlöse', 'Material', 'Personal', 'Miete', 'Förderung'] : ['Revenue', 'Materials', 'Staff', 'Rent', 'Grant'],
        [[pick('Tausend Euro', 'Thousand euros'), [240, -74, -98, -26, 15]]]
      ),
      config: { type: 'waterfall', title: pick('Vom Erlös zum Ergebnis', 'From revenue to result'), showDataLabels: true },
    },
    {
      id: 'study',
      data: table(Array.from({ length: 12 }, (_, i) => `P${i + 1}`), [
        [pick('Lernstunden', 'Hours studied'), [4, 7, 9, 12, 14, 15, 18, 21, 23, 26, 30, 33]],
        [pick('Punkte', 'Points'), [38, 45, 41, 52, 60, 55, 66, 71, 64, 79, 83, 88]],
      ]),
      config: { type: 'scatter', title: pick('Lernzeit und Punktzahl', 'Study time and points') },
    },
  ];
  return examples.map(e => ({ ...e, config: { ...NEW_CHART_STYLE, ...e.config } }));
};
