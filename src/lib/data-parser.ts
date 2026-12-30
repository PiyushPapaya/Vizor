import { ChartData, CHART_COLORS } from '@/types/chart';
import { generateId, interpret, readExcel, readJSON, readText } from './table-import';

export { generateId };

export const parseCSV = (content: string, locale?: string): ChartData =>
  interpret(readText(content, ''), {}, locale).data;

export const parseJSON = (content: string): ChartData => interpret(readJSON(content, '')).data;

export const parseExcel = async (file: File): Promise<ChartData> =>
  interpret(await readExcel(await file.arrayBuffer(), file.name)).data;

export const generateSampleData = (): ChartData => {
  return {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
    datasets: [
      {
        id: generateId(),
        name: 'Revenue',
        values: [4500, 5200, 4800, 6100, 5800, 7200, 6800, 7500],
        color: CHART_COLORS[0],
        visible: true,
      },
      {
        id: generateId(),
        name: 'Expenses',
        values: [3200, 3800, 3500, 4200, 3900, 4800, 4500, 5100],
        color: CHART_COLORS[1],
        visible: true,
      },
      {
        id: generateId(),
        name: 'Profit',
        values: [1300, 1400, 1300, 1900, 1900, 2400, 2300, 2400],
        color: CHART_COLORS[2],
        visible: true,
      },
    ],
  };
};

export const generateRandomData = (labels: number = 12, datasets: number = 2): ChartData => {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const dataLabels = months.slice(0, labels);
  
  return {
    labels: dataLabels,
    datasets: Array.from({ length: datasets }, (_, i) => ({
      id: generateId(),
      name: `Dataset ${i + 1}`,
      values: Array.from({ length: labels }, () => Math.floor(Math.random() * 1000) + 100),
      color: CHART_COLORS[i % CHART_COLORS.length],
      visible: true,
    })),
  };
};
