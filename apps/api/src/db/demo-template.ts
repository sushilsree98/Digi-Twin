import type { DataType, DisplayType } from '@prisma/client';

export interface DemoTagSourceTemplate {
  id: string;
  name: string;
  endpoint: string;
  method: string;
  headers: Record<string, string>;
}

export interface DemoTagFieldTemplate {
  id: string;
  label: string;
  sourceId: string;
  path: string;
  color: string;
}

export interface DemoChartSeriesTemplate {
  id: string;
  sourceId: string;
  arrayPath: string;
  valuePath: string;
  label: string;
  color: string;
}

export interface DemoChartConfigTemplate {
  sourceId: string;
  arrayPath: string;
  xPath: string;
  xLabel: string;
  yLabel: string;
  yFields: DemoChartSeriesTemplate[];
}

export interface DemoTagTemplate {
  label: string;
  positionX: number;
  positionY: number;
  positionZ: number;
  dataType: DataType;
  staticValue: string;
  apiEndpoint: string;
  apiMethod: string;
  apiHeaders: Record<string, string>;
  apiResponsePath: string;
  displayType: DisplayType;
  color: string;
  sources: DemoTagSourceTemplate[];
  fields: DemoTagFieldTemplate[];
  chartConfig: DemoChartConfigTemplate | null;
}

export const DEMO_DASHBOARD = {
  name: 'Demo Dashboard',
  description: 'A sample dashboard to get you started',
} as const;

export const DEMO_MODEL = {
  name: 'isometric_room',
  sourceFile: 'isometric-room.glb',
} as const;

export const DEMO_TAGS: DemoTagTemplate[] = [
  {
    label: 'Temp',
    positionX: -0.5908775524017589,
    positionY: 1.81149243120819,
    positionZ: -0.8539121150970459,
    dataType: 'STATIC',
    staticValue: '23',
    apiEndpoint: '',
    apiMethod: 'GET',
    apiHeaders: {},
    apiResponsePath: '',
    displayType: 'SINGLE_VALUE',
    color: '#10b981',
    sources: [],
    fields: [],
    chartConfig: null,
  },
  {
    label: 'Price',
    positionX: 0.7838773727417001,
    positionY: 1.155083059772074,
    positionZ: -0.2460956612924199,
    dataType: 'API',
    staticValue: '',
    apiEndpoint: 'https://fakestoreapi.com/products/1',
    apiMethod: 'GET',
    apiHeaders: {},
    apiResponsePath: 'rating.count',
    displayType: 'SINGLE_VALUE',
    color: '#ef4444',
    sources: [
      {
        id: 'src-price',
        name: 'Source 1',
        endpoint: 'https://fakestoreapi.com/products/1',
        method: 'GET',
        headers: {},
      },
    ],
    fields: [
      {
        id: 'fld-price',
        label: 'Price',
        sourceId: 'src-price',
        path: 'rating.count',
        color: '#f59e0b',
      },
    ],
    chartConfig: null,
  },
  {
    label: 'Table',
    positionX: -0.7862442359599879,
    positionY: 1.012414587590315,
    positionZ: -1,
    dataType: 'API',
    staticValue: '',
    apiEndpoint: 'https://fakestoreapi.com/products/1',
    apiMethod: 'GET',
    apiHeaders: {},
    apiResponsePath: '',
    displayType: 'MULTI_VALUE',
    color: '#6366f1',
    sources: [
      {
        id: 'src-table',
        name: 'Source 1',
        endpoint: 'https://fakestoreapi.com/products/1',
        method: 'GET',
        headers: {},
      },
    ],
    fields: [
      {
        id: 'fld-table-price',
        label: 'Value',
        sourceId: 'src-table',
        path: 'price',
        color: '#6366f1',
      },
      {
        id: 'fld-table-rating',
        label: 'Rating',
        sourceId: 'src-table',
        path: 'rating.rate',
        color: '#6366f1',
      },
    ],
    chartConfig: null,
  },
  {
    label: 'Chart',
    positionX: -0.9635171523725252,
    positionY: 0.6748579414696669,
    positionZ: -1,
    dataType: 'API',
    staticValue: '',
    apiEndpoint: 'https://fakestoreapi.com/products',
    apiMethod: 'GET',
    apiHeaders: {},
    apiResponsePath: '',
    displayType: 'CHART',
    color: '#6366f1',
    sources: [
      {
        id: 'src-chart',
        name: 'Source 1',
        endpoint: 'https://fakestoreapi.com/products',
        method: 'GET',
        headers: {},
      },
    ],
    fields: [
      {
        id: 'fld-chart',
        label: 'Value',
        sourceId: 'src-chart',
        path: '',
        color: '#6366f1',
      },
    ],
    chartConfig: {
      sourceId: 'src-chart',
      arrayPath: '',
      xPath: 'title',
      xLabel: '',
      yLabel: '',
      yFields: [
        {
          id: 'ser-chart-price',
          sourceId: 'src-chart',
          arrayPath: '',
          valuePath: 'price',
          label: '',
          color: '#6366f1',
        },
      ],
    },
  },
];
