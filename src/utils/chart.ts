// One chart language: brand for the main series, then a fixed order of hues that
// stay distinguishable from each other. Greys carry axes and grid.
// The order passes the dataviz palette check (adjacent colour-blind separation of 12.5).
export const CHART = {
  primary: 'rgb(var(--color-primary-600))',
  primarySoft: 'rgb(var(--color-primary-300))',
  positive: '#0d9488',
  warning: '#d97706',
  negative: '#e11d48',
  neutral: '#9a9cab',
  grid: '#ececf1',
};

export const CHART_SERIES = [CHART.primary, '#0d9488', '#d97706', '#be185d', '#0284c7', '#65a30d', '#9a9cab'];

export const axisTick = { fontSize: 12, fill: '#636675' };
