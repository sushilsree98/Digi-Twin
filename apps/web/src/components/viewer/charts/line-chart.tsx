'use client';

import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler,
  type ChartOptions,
  type Scale,
} from 'chart.js';
import type { ChartData } from '@/lib/tag-live';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler
);

interface Props {
  data: ChartData;
  height?: number;
  xLabel?: string;
  yLabel?: string;
  showLegend?: boolean;
}

export function LineChart({ data, height = 160, xLabel, yLabel, showLegend }: Props) {
  const hasAxisTitles = Boolean(xLabel || yLabel);
  const tickFontSize = hasAxisTitles ? 11 : 9;

  const options: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        display: showLegend ?? data.datasets.length > 1,
        labels: {
          usePointStyle: true,
          pointStyle: 'circle',
          boxWidth: 8,
          boxHeight: 8,
          font: { size: hasAxisTitles ? 12 : 10 },
        },
      },
      tooltip: { enabled: true },
    },
    scales: {
      x: {
        ticks: {
          font: { size: tickFontSize },
          autoSkip: true,
          maxRotation: hasAxisTitles ? 45 : 0,
          minRotation: 0,
          maxTicksLimit: hasAxisTitles ? 16 : 6,
          // Truncate long category labels so multiple fit on the axis. The full
          // value is still shown in the tooltip.
          callback(this: Scale, value): string {
            const label = this.getLabelForValue(value as number);
            return typeof label === 'string' && label.length > 16
              ? `${label.slice(0, 14)}…`
              : String(label);
          },
        },
        title: xLabel ? { display: true, text: xLabel, font: { size: 12, weight: 'bold' } } : undefined,
      },
      y: {
        ticks: { font: { size: tickFontSize } },
        title: yLabel ? { display: true, text: yLabel, font: { size: 12, weight: 'bold' } } : undefined,
      },
    },
    elements: { point: { radius: 2 }, line: { tension: 0.3 } },
  };

  const chartData = {
    labels: data.labels,
    datasets: data.datasets.map((d) => ({ ...d, borderWidth: 2, fill: false })),
  };

  return (
    <div style={{ height }}>
      <Line data={chartData} options={options} />
    </div>
  );
}
