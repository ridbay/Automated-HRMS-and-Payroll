// One chart language: brand for the main series, then a fixed order of hues that
// stay distinguishable from each other. Greys carry axes and grid.
export const CHART = {
  primary: 'rgb(var(--color-primary-600))',
  primarySoft: 'rgb(var(--color-primary-300))',
  positive: '#0d9488',
  warning: '#d97706',
  negative: '#e11d48',
  neutral: '#94a3b8',
  grid: '#e2e8f0',
};

export const CHART_SERIES = [CHART.primary, '#0d9488', '#d97706', '#0284c7', '#e11d48', '#65a30d', '#94a3b8'];

export const axisTick = { fontSize: 12, fill: '#64748b' };

export const tooltipStyle = {
  borderRadius: '8px',
  border: '1px solid #e2e8f0',
  boxShadow: '0 8px 24px -4px rgb(15 23 42 / 0.12)',
  fontSize: '12px',
};
