import { ChartConfig } from '@/types/chart';

type FormatConfig = Pick<ChartConfig, 'axisFormat' | 'axisDecimals' | 'axisCurrency'>;

/** Formats a chart value the way the reader's language writes numbers. */
export const formatValue = (value: number, config: FormatConfig, locale: string): string => {
  const decimals = config.axisDecimals;
  const options: Intl.NumberFormatOptions =
    decimals === undefined
      ? { maximumFractionDigits: 2 }
      : { minimumFractionDigits: decimals, maximumFractionDigits: decimals };

  switch (config.axisFormat) {
    case 'compact':
      return value.toLocaleString(locale, { maximumFractionDigits: decimals ?? 1, notation: 'compact' });
    case 'percent':
      return `${value.toLocaleString(locale, options)}${locale.startsWith('de') ? '\u00a0' : ''}%`;
    case 'currency': {
      const symbol = config.axisCurrency ?? '€';
      const number = Math.abs(value).toLocaleString(locale, options);
      const sign = value < 0 ? '-' : '';
      return locale.startsWith('de') ? `${sign}${number}\u00a0${symbol}` : `${sign}${symbol}${number}`;
    }
    default:
      return value.toLocaleString(locale, options);
  }
};

/** How numbers typed by the reader are meant. */
export const decimalMark = (locale: string): ',' | '.' => (locale.startsWith('de') ? ',' : '.');
