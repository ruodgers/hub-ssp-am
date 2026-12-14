export type PanelCategory = 'indicadores' | 'consultas' | 'gestao';

export interface MonthlyPoint {
  month: string;
  2024: number;
  2025: number;
  2026: number;
}

export interface TypificationItem {
  label: string;
  count2025: number;
  count2026: number;
}

export interface MunicipalityItem {
  name: string;
  region: 'Manaus' | 'Região Metropolitana' | 'Interior';
  count2025: number;
  count2026: number;
}

export interface PanelRecord {
  id: string;
  title: string;
  shortTitle: string;
  category: PanelCategory;
  categoryLabel: string;
  description: string;
  unitLabel: string;
  source: string;
  updatedAt: string;
  total2024: number;
  total2025: number;
  total2026: number;
  manausShare: number;
  clearanceRate: number;
  monthlySeries: MonthlyPoint[];
  byTypification: TypificationItem[];
  byMunicipality: MunicipalityItem[];
}

const MONTHS = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
];

function buildMonthlySeries(
  base2024: number,
  base2025: number,
  base2026: number,
  weights: number[]
): MonthlyPoint[] {
  return MONTHS.map((month, idx) => {
    const w = weights[idx % weights.length];
    return {
      month,
      2024: Math.round((base2024 / 12) * w),
      2025: Math.round((base2025 / 12) * w),
      2026: Math.round((base2026 / 12) * w),
    };
  });
}

const STANDARD_WEIGHTS = [
  1.04, 0.94, 1.02, 0.97, 1.01, 0.95, 1.03, 1.06, 0.98, 1.05, 0.96, 0.99,
];

function buildMunicipalities(
  total2025: number,
  total2026: number,
  manausRatio: number
): MunicipalityItem[] {
  const interiorWeights: Array<{
    name: string;
    region: 'Região Metropolitana' | 'Interior';
    w: number;
  }> = [
    { name: 'Manacapuru', region: 'Região Metropolitana', w: 0.16 },
    { name: 'Iranduba', region: 'Região Metropolitana', w: 0.12 },
    { name: 'Itacoatiara', region: 'Interior', w: 0.15 },
    { name: 'Parintins', region: 'Interior', w: 0.14 },
    { name: 'Coari', region: 'Interior', w: 0.11 },
    { name: 'Tefé', region: 'Interior', w: 0.10 },
    { name: 'Tabatinga', region: 'Interior', w: 0.09 },
    { name: 'Humaitá', region: 'Interior', w: 0.07 },
    { name: 'Maués', region: 'Interior', w: 0.06 },
  ];

  const manaus2025 = Math.round(total2025 * manausRatio);
  const manaus2026 = Math.round(total2026 * manausRatio);
  const rest2025 = total2025 - manaus2025;
  const rest2026 = total2026 - manaus2026;

  return [
    {
      name: 'Manaus',
      region: 'Manaus',
      count2025: manaus2025,
      count2026: manaus2026,
    },
    ...interiorWeights.map((item) => ({
      name: item.name,
      region: item.region,
      count2025: Math.round(rest2025 * item.w),
      count2026: Math.round(rest2026 * item.w),
    })),
  ];
}

export const PANELS: PanelRecord[] = [
  {
    id: 'violencia-mulher',
    title: 'Mulheres vítimas de violência doméstica',
    shortTitle: 'Violência contra a mulher',
    category: 'indicadores',
    categoryLabel: 'Indicadores',
    description:
      'Monitoramento estadual de registros de violência doméstica, ameaça, lesão corporal e medidas protetivas.',
    unitLabel: 'registros',
    source: 'CIESP / Sistema Procedimentos Policiais',
    updatedAt: 'Atualizado em dez/2026',
    total2024: 39669,
    total2025: 42370,
    total2026: 40812,
    manausShare: 0.71,
    clearanceRate: 78,
    monthlySeries: buildMonthlySeries(39669, 42370, 40812, STANDARD_WEIGHTS),
    byTypification: [
      { label: 'Ameaça (Lei Maria da Penha)', count2025: 15890, count2026: 15120 },
      { label: 'Lesão corporal dolosa', count2025: 11420, count2026: 10940 },
      { label: 'Injúria / Violência psicológica', count2025: 8340, count2026: 8190 },
      { label: 'Descumprimento de medida protetiva', count2025: 4180, count2026: 4112 },
      { label: 'Outras tipificações', count2025: 2540, count2026: 2450 },
    ],
    byMunicipality: buildMunicipalities(42370, 40812, 0.71),
  },
  {
    id: 'criancas-adolescentes',
    title: 'Crimes contra crianças e adolescentes',
    shortTitle: 'Crianças e adolescentes',
    category: 'indicadores',
    categoryLabel: 'Indicadores',
    description:
      'Série estadual de ocorrências envolvendo crianças e adolescentes, com recorte por tipificação e região.',
    unitLabel: 'ocorrências',
    source: 'CIESP / DEPCA',
    updatedAt: 'Atualizado em dez/2026',
    total2024: 3840,
    total2025: 3695,
    total2026: 3510,
    manausShare: 0.64,
    clearanceRate: 74,
    monthlySeries: buildMonthlySeries(3840, 3695, 3510, STANDARD_WEIGHTS),
    byTypification: [
      { label: 'Maus-tratos e abandono', count2025: 1190, count2026: 1120 },
      { label: 'Estupro de vulnerável', count2025: 1045, count2026: 990 },
      { label: 'Lesão corporal', count2025: 820, count2026: 785 },
      { label: 'Ameaça e constrangimento', count2025: 640, count2026: 615 },
    ],
    byMunicipality: buildMunicipalities(3695, 3510, 0.64),
  },
  {
    id: 'pessoa-idosa',
    title: 'Crimes contra a pessoa idosa',
    shortTitle: 'Pessoa idosa',
    category: 'indicadores',
    categoryLabel: 'Indicadores',
    description:
      'Acompanhamento de ocorrências de maus-tratos, apropriação de bens, estelionato e violência contra idosos.',
    unitLabel: 'ocorrências',
    source: 'CIESP / Delegacia do Idoso',
    updatedAt: 'Atualizado em dez/2026',
    total2024: 2910,
    total2025: 3120,
    total2026: 2980,
    manausShare: 0.76,
    clearanceRate: 69,
    monthlySeries: buildMonthlySeries(2910, 3120, 2980, STANDARD_WEIGHTS),
    byTypification: [
      { label: 'Estelionato / Fraude financeira', count2025: 1180, count2026: 1140 },
      { label: 'Ameaça e injúria', count2025: 890, count2026: 845 },
      { label: 'Maus-tratos e negligência', count2025: 610, count2026: 580 },
      { label: 'Apropriação de proventos', count2025: 440, count2026: 415 },
    ],
    byMunicipality: buildMunicipalities(3120, 2980, 0.76),
  },
  {
    id: 'roubo-furto',
    title: 'Indicadores de roubo e furto',
    shortTitle: 'Roubo e furto',
    category: 'indicadores',
    categoryLabel: 'Indicadores',
    description:
      'Análise de crimes contra o patrimônio: roubo e furto a transeunte, residências, veículos e comércios.',
    unitLabel: 'ocorrências',
    source: 'CIESP / Sinesp-MJSP',
    updatedAt: 'Atualizado em dez/2026',
    total2024: 58420,
    total2025: 53180,
    total2026: 48940,
    manausShare: 0.82,
    clearanceRate: 31,
    monthlySeries: buildMonthlySeries(58420, 53180, 48940, STANDARD_WEIGHTS),
    byTypification: [
      { label: 'Furto de aparelho celular', count2025: 18420, count2026: 16890 },
      { label: 'Roubo a transeunte', count2025: 14910, count2026: 13520 },
      { label: 'Furto em residência / comércio', count2025: 11240, count2026: 10610 },
      { label: 'Roubo / Furto de veículos', count2025: 5110, count2026: 4680 },
      { label: 'Roubo em transporte coletivo', count2025: 3500, count2026: 3240 },
    ],
    byMunicipality: buildMunicipalities(53180, 48940, 0.82),
  },
  {
    id: 'crimes-ambientais',
    title: 'Crimes ambientais',
    shortTitle: 'Crimes ambientais',
    category: 'indicadores',
    categoryLabel: 'Indicadores',
    description:
      'Registros policiais relacionados a desmatamento ilegal, maus-tratos a animais, poluição e pesca predatória.',
    unitLabel: 'registros',
    source: 'CIESP / DEMA / BPAmb',
    updatedAt: 'Atualizado em dez/2026',
    total2024: 1420,
    total2025: 1580,
    total2026: 1495,
    manausShare: 0.44,
    clearanceRate: 62,
    monthlySeries: buildMonthlySeries(1420, 1580, 1495, STANDARD_WEIGHTS),
    byTypification: [
      { label: 'Maus-tratos a animais', count2025: 620, count2026: 590 },
      { label: 'Desmatamento / Queimada ilegal', count2025: 430, count2026: 395 },
      { label: 'Poluição sonora e ambiental', count2025: 310, count2026: 300 },
      { label: 'Transporte ilegal de fauna/flora', count2025: 220, count2026: 210 },
    ],
    byMunicipality: buildMunicipalities(1580, 1495, 0.44),
  },
  {
    id: 'crimes-informaticos',
    title: 'Crimes informáticos e fraudes eletrônicas',
    shortTitle: 'Crimes cibernéticos',
    category: 'indicadores',
    categoryLabel: 'Indicadores',
    description:
      'Evolução de estelionatos virtuais, clonagem de aplicativos, invasão de dispositivos e fraudes via Pix.',
    unitLabel: 'ocorrências',
    source: 'CIESP / DRCC',
    updatedAt: 'Atualizado em dez/2026',
    total2024: 19450,
    total2025: 22680,
    total2026: 24190,
    manausShare: 0.84,
    clearanceRate: 24,
    monthlySeries: buildMonthlySeries(19450, 22680, 24190, STANDARD_WEIGHTS),
    byTypification: [
      { label: 'Estelionato eletrônico / Pix', count2025: 13200, count2026: 14250 },
      { label: 'Clonagem de WhatsApp / Redes', count2025: 4980, count2026: 5190 },
      { label: 'Compras fraudulentas online', count2025: 2890, count2026: 3040 },
      { label: 'Invasão de dispositivo / Extorsão', count2025: 1610, count2026: 1710 },
    ],
    byMunicipality: buildMunicipalities(22680, 24190, 0.84),
  },
  {
    id: 'base-boletins',
    title: 'Consulta à base de boletins de ocorrência',
    shortTitle: 'Boletins de ocorrência',
    category: 'consultas',
    categoryLabel: 'Consultas e arquivos',
    description:
      'Volume consolidado de boletins de ocorrência registrados nas delegacias da capital, interior e delegacia virtual.',
    unitLabel: 'boletins',
    source: 'CIESP / Delegacia Virtual & DIPs',
    updatedAt: 'Atualizado em dez/2026',
    total2024: 198400,
    total2025: 204150,
    total2026: 197820,
    manausShare: 0.74,
    clearanceRate: 52,
    monthlySeries: buildMonthlySeries(198400, 204150, 197820, STANDARD_WEIGHTS),
    byTypification: [
      { label: 'Boletins via Delegacia Virtual', count2025: 89400, count2026: 91200 },
      { label: 'Atendimento presencial em DIPs', count2025: 81250, count2026: 75420 },
      { label: 'Delegacias Especializadas', count2025: 33500, count2026: 31200 },
    ],
    byMunicipality: buildMunicipalities(204150, 197820, 0.74),
  },
  {
    id: 'ocorrencias-morte',
    title: 'Ocorrências de morte (CVLI / MVI)',
    shortTitle: 'Ocorrências de morte',
    category: 'indicadores',
    categoryLabel: 'Indicadores',
    description:
      'Série histórica de Mortes Violentas Intencionais (homicídio doloso, latrocínio, feminicídio e lesão seguida de morte).',
    unitLabel: 'vítimas',
    source: 'CIESP / DEHS / Nota Técnica 002/2025',
    updatedAt: 'Atualizado em dez/2026',
    total2024: 912,
    total2025: 834,
    total2026: 768,
    manausShare: 0.69,
    clearanceRate: 48,
    monthlySeries: buildMonthlySeries(912, 834, 768, STANDARD_WEIGHTS),
    byTypification: [
      { label: 'Homicídio doloso', count2025: 742, count2026: 684 },
      { label: 'Latrocínio (roubo seguido de morte)', count2025: 44, count2026: 38 },
      { label: 'Feminicídio', count2025: 29, count2026: 27 },
      { label: 'Lesão corporal seguida de morte', count2025: 19, count2026: 19 },
    ],
    byMunicipality: buildMunicipalities(834, 768, 0.69),
  },
  {
    id: 'apreensao-drogas',
    title: 'Apreensões de drogas',
    shortTitle: 'Apreensões de drogas',
    category: 'indicadores',
    categoryLabel: 'Indicadores',
    description:
      'Quantitativo em quilogramas de entorpecentes apreendidos pelas forças estaduais de segurança no Amazonas.',
    unitLabel: 'kg apreendidos',
    source: 'CIESP / DENARC / PMAM',
    updatedAt: 'Atualizado em dez/2026',
    total2024: 34200,
    total2025: 41850,
    total2026: 45120,
    manausShare: 0.52,
    clearanceRate: 91,
    monthlySeries: buildMonthlySeries(34200, 41850, 45120, STANDARD_WEIGHTS),
    byTypification: [
      { label: 'Maconha / Skunk', count2025: 28900, count2026: 31400 },
      { label: 'Pasta base / Cocaína', count2025: 11400, count2026: 12120 },
      { label: 'Oxi / Crack e sintéticos', count2025: 1550, count2026: 1600 },
    ],
    byMunicipality: buildMunicipalities(41850, 45120, 0.52),
  },
  {
    id: 'apreensao-armas',
    title: 'Apreensões de armas',
    shortTitle: 'Apreensões de armas',
    category: 'indicadores',
    categoryLabel: 'Indicadores',
    description:
      'Armas de fogo retiradas de circulação em operações ostensivas e cumprimento de mandados no estado.',
    unitLabel: 'armas',
    source: 'CIESP / PMAM / PCAM',
    updatedAt: 'Atualizado em dez/2026',
    total2024: 1640,
    total2025: 1790,
    total2026: 1865,
    manausShare: 0.67,
    clearanceRate: 88,
    monthlySeries: buildMonthlySeries(1640, 1790, 1865, STANDARD_WEIGHTS),
    byTypification: [
      { label: 'Revólveres e pistolas', count2025: 1120, count2026: 1185 },
      { label: 'Espingardas e carabinas', count2025: 410, count2026: 420 },
      { label: 'Armas de fabricação caseira', count2025: 260, count2026: 260 },
    ],
    byMunicipality: buildMunicipalities(1790, 1865, 0.67),
  },
  {
    id: 'prisoes-mandados',
    title: 'Prisões em flagrante e cumprimento de mandados',
    shortTitle: 'Prisões e mandados',
    category: 'indicadores',
    categoryLabel: 'Indicadores',
    description:
      'Produtividade operacional de prisões em flagrante, recaptura de foragidos e mandados judiciais cumpridos.',
    unitLabel: 'prisões',
    source: 'CIESP / PMAM / PCAM',
    updatedAt: 'Atualizado em dez/2026',
    total2024: 11280,
    total2025: 12140,
    total2026: 12690,
    manausShare: 0.68,
    clearanceRate: 85,
    monthlySeries: buildMonthlySeries(11280, 12140, 12690, STANDARD_WEIGHTS),
    byTypification: [
      { label: 'Prisões em flagrante delito', count2025: 8420, count2026: 8740 },
      { label: 'Mandados de prisão cumpridos', count2025: 2690, count2026: 2880 },
      { label: 'Recaptura de foragidos', count2025: 1030, count2026: 1070 },
    ],
    byMunicipality: buildMunicipalities(12140, 12690, 0.68),
  },
  {
    id: 'ciclo-gestao-desempenho',
    title: 'Ciclo de Gestão para Desempenho (CGD)',
    shortTitle: 'Ciclo de Gestão (CGD)',
    category: 'gestao',
    categoryLabel: 'Gestão operacional',
    description:
      'Painel local de acompanhamento das metas integradas por Área Integrada de Segurança Pública (AISP) e metas do programa.',
    unitLabel: 'ações avaliadas',
    source: 'SEAGI / CIESP / SSP-AM',
    updatedAt: 'Atualizado em dez/2026',
    total2024: 480,
    total2025: 540,
    total2026: 590,
    manausShare: 0.72,
    clearanceRate: 89,
    monthlySeries: buildMonthlySeries(480, 540, 590, STANDARD_WEIGHTS),
    byTypification: [
      { label: 'Metas de redução de CVLI atingidas', count2025: 185, count2026: 204 },
      { label: 'Metas de redução patrimonial', count2025: 162, count2026: 178 },
      { label: 'Operações integradas em AISPs', count2025: 193, count2026: 208 },
    ],
    byMunicipality: buildMunicipalities(540, 590, 0.72),
  },
];

// ============================================================
// NÚMEROS CONSOLIDADOS DO ANUÁRIO (2015–2025)
// ============================================================
export const CONSOLIDATED_YEARS = [
  2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025,
] as const;

export interface ConsolidatedIndicator {
  name: string;
  values: Record<number, number>;
}

export interface ConsolidatedTable {
  id: string;
  title: string;
  unit: string;
  indicators: ConsolidatedIndicator[];
}

export const CONSOLIDATED_TABLES: ConsolidatedTable[] = [
  {
    id: 'mulheres',
    title: 'Mulheres vítimas de violência doméstica',
    unit: 'registros',
    indicators: [
      {
        name: 'Total de registros (Lei Maria da Penha)',
        values: {
          2015: 24180,
          2016: 25890,
          2017: 27410,
          2018: 29120,
          2019: 31450,
          2020: 32980,
          2021: 34820,
          2022: 36540,
          2023: 38110,
          2024: 39669,
          2025: 42370,
        },
      },
      {
        name: 'Ameaça contra a mulher',
        values: {
          2015: 9420,
          2016: 10110,
          2017: 10840,
          2018: 11390,
          2019: 12180,
          2020: 12640,
          2021: 13210,
          2022: 13940,
          2023: 14520,
          2024: 15010,
          2025: 15890,
        },
      },
      {
        name: 'Lesão corporal dolosa',
        values: {
          2015: 7110,
          2016: 7490,
          2017: 7820,
          2018: 8240,
          2019: 8810,
          2020: 9120,
          2021: 9640,
          2022: 10020,
          2023: 10480,
          2024: 10890,
          2025: 11420,
        },
      },
    ],
  },
  {
    id: 'patrimonio',
    title: 'Patrimônio (roubo e furto)',
    unit: 'ocorrências',
    indicators: [
      {
        name: 'Roubo e furto consolidados',
        values: {
          2015: 62140,
          2016: 65420,
          2017: 67890,
          2018: 66310,
          2019: 64120,
          2020: 55840,
          2021: 59210,
          2022: 61480,
          2023: 60120,
          2024: 58420,
          2025: 53180,
        },
      },
      {
        name: 'Roubo a transeunte',
        values: {
          2015: 19400,
          2016: 20810,
          2017: 21450,
          2018: 20120,
          2019: 19240,
          2020: 15890,
          2021: 16940,
          2022: 17420,
          2023: 16810,
          2024: 15980,
          2025: 14910,
        },
      },
    ],
  },
  {
    id: 'celulares',
    title: 'Celulares roubados e furtados',
    unit: 'aparelhos',
    indicators: [
      {
        name: 'Total de celulares subtraídos',
        values: {
          2015: 18420,
          2016: 21310,
          2017: 24890,
          2018: 26410,
          2019: 27940,
          2020: 22180,
          2021: 24910,
          2022: 26340,
          2023: 25120,
          2024: 23410,
          2025: 18420,
        },
      },
    ],
  },
  {
    id: 'drogas',
    title: 'Drogas apreendidas',
    unit: 'kg',
    indicators: [
      {
        name: 'Total de entorpecentes apreendidos (kg)',
        values: {
          2015: 9840,
          2016: 12190,
          2017: 14620,
          2018: 16840,
          2019: 19410,
          2020: 22890,
          2021: 25410,
          2022: 28940,
          2023: 31280,
          2024: 34200,
          2025: 41850,
        },
      },
    ],
  },
  {
    id: 'armas',
    title: 'Armas apreendidas',
    unit: 'unidades',
    indicators: [
      {
        name: 'Armas de fogo apreendidas',
        values: {
          2015: 1120,
          2016: 1210,
          2017: 1340,
          2018: 1290,
          2019: 1380,
          2020: 1410,
          2021: 1490,
          2022: 1530,
          2023: 1590,
          2024: 1640,
          2025: 1790,
        },
      },
    ],
  },
  {
    id: 'ciberneticos',
    title: 'Crimes cibernéticos e fraudes',
    unit: 'ocorrências',
    indicators: [
      {
        name: 'Estelionatos e fraudes eletrônicas',
        values: {
          2015: 1840,
          2016: 2410,
          2017: 3290,
          2018: 4820,
          2019: 6940,
          2020: 11420,
          2021: 14180,
          2022: 16890,
          2023: 18120,
          2024: 19450,
          2025: 22680,
        },
      },
    ],
  },
];

// ============================================================
// GEOPORTAL LOCAL (DIPs E MUNICÍPIOS DO AMAZONAS)
// ============================================================
export interface GeoPoint {
  id: string;
  name: string;
  layer: 'dip' | 'municipio' | 'especializada';
  zone: string;
  address: string;
  lat: number;
  lng: number;
  occurrences2026: number;
  aisp: string;
}

export const GEOPORTAL_POINTS: GeoPoint[] = [
  {
    id: 'dip-1',
    name: '1º DIP — Praça 14 de Janeiro',
    layer: 'dip',
    zone: 'Zona Sul',
    address: 'Av. Duque de Caxias, 1928 · Praça 14, Manaus',
    lat: -3.1286,
    lng: -60.0149,
    occurrences2026: 4820,
    aisp: 'AISP 01',
  },
  {
    id: 'dip-6',
    name: '6º DIP — Cidade Nova',
    layer: 'dip',
    zone: 'Zona Norte',
    address: 'Av. Noel Nutels, s/n · Cidade Nova, Manaus',
    lat: -3.0352,
    lng: -59.9856,
    occurrences2026: 7490,
    aisp: 'AISP 06',
  },
  {
    id: 'dip-9',
    name: '9º DIP — São José Operário',
    layer: 'dip',
    zone: 'Zona Leste',
    address: 'Av. Cosme Ferreira, 3295 · São José, Manaus',
    lat: -3.0772,
    lng: -59.9412,
    occurrences2026: 6340,
    aisp: 'AISP 09',
  },
  {
    id: 'dip-10',
    name: '10º DIP — Alvorada',
    layer: 'dip',
    zone: 'Zona Centro-Oeste',
    address: 'Av. Desembargador João Machado, s/n · Alvorada, Manaus',
    lat: -3.0815,
    lng: -60.0448,
    occurrences2026: 4190,
    aisp: 'AISP 10',
  },
  {
    id: 'dip-12',
    name: '12º DIP — Flores / Parque das Laranjeiras',
    layer: 'dip',
    zone: 'Zona Centro-Sul',
    address: 'Av. Prof. Nilton Lins, s/n · Flores, Manaus',
    lat: -3.0681,
    lng: -60.0085,
    occurrences2026: 4910,
    aisp: 'AISP 12',
  },
  {
    id: 'dip-14',
    name: '14º DIP — Tancredo Neves',
    layer: 'dip',
    zone: 'Zona Leste',
    address: 'Av. Autaz Mirim, 8540 · Tancredo Neves, Manaus',
    lat: -3.0589,
    lng: -59.9278,
    occurrences2026: 6810,
    aisp: 'AISP 14',
  },
  {
    id: 'dip-19',
    name: '19º DIP — Ponta Negra / Santo Agostinho',
    layer: 'dip',
    zone: 'Zona Oeste',
    address: 'Av. Coronel Teixeira, s/n · Ponta Negra, Manaus',
    lat: -3.0872,
    lng: -60.0884,
    occurrences2026: 3560,
    aisp: 'AISP 19',
  },
  {
    id: 'dehs',
    name: 'DEHS — Delegacia de Homicídios e Sequestros',
    layer: 'especializada',
    zone: 'Zona Leste',
    address: 'Av. Autaz Mirim, 270 · Jorge Teixeira, Manaus',
    lat: -3.0714,
    lng: -59.9369,
    occurrences2026: 768,
    aisp: 'Especializada',
  },
  {
    id: 'deccm',
    name: 'DECCM — Delegacia Especializada em Crimes contra a Mulher',
    layer: 'especializada',
    zone: 'Zona Centro-Sul',
    address: 'Av. Mário Ypiranga, 3395 · Parque 10, Manaus',
    lat: -3.0846,
    lng: -60.0221,
    occurrences2026: 14210,
    aisp: 'Especializada',
  },
  {
    id: 'mun-manacapuru',
    name: 'Manacapuru (Regional Metropolitana)',
    layer: 'municipio',
    zone: 'Região Metropolitana',
    address: 'Delegacia Interativa de Manacapuru',
    lat: -3.2997,
    lng: -60.6206,
    occurrences2026: 5480,
    aisp: 'RISP Metropolitana',
  },
  {
    id: 'mun-itacoatiara',
    name: 'Itacoatiara (Polo Médio Amazonas)',
    layer: 'municipio',
    zone: 'Interior',
    address: '2ª Delegacia Regional de Itacoatiara',
    lat: -3.1431,
    lng: -58.4442,
    occurrences2026: 4920,
    aisp: 'RISP Médio Amazonas',
  },
  {
    id: 'mun-parintins',
    name: 'Parintins (Polo Baixo Amazonas)',
    layer: 'municipio',
    zone: 'Interior',
    address: '3ª Delegacia Interativa de Parintins',
    lat: -2.6287,
    lng: -56.7358,
    occurrences2026: 4610,
    aisp: 'RISP Baixo Amazonas',
  },
  {
    id: 'mun-coari',
    name: 'Coari (Polo Médio Solimões)',
    layer: 'municipio',
    zone: 'Interior',
    address: 'Delegacia Interativa de Coari',
    lat: -4.085,
    lng: -63.1414,
    occurrences2026: 3420,
    aisp: 'RISP Solimões',
  },
  {
    id: 'mun-tefe',
    name: 'Tefé (Polo Médio Solimões)',
    layer: 'municipio',
    zone: 'Interior',
    address: '5ª Delegacia Regional de Tefé',
    lat: -3.3544,
    lng: -64.7114,
    occurrences2026: 3110,
    aisp: 'RISP Solimões',
  },
  {
    id: 'mun-tabatinga',
    name: 'Tabatinga (Polo Alto Solimões)',
    layer: 'municipio',
    zone: 'Interior',
    address: '4ª Delegacia Regional de Tabatinga',
    lat: -4.2525,
    lng: -69.9383,
    occurrences2026: 2940,
    aisp: 'RISP Alto Solimões',
  },
];

// ============================================================
// ANUÁRIOS, NOTAS TÉCNICAS E NORMAS
// ============================================================
export interface DocumentItem {
  id: string;
  title: string;
  subtitle: string;
  type: 'Nota Técnica' | 'Norma / MJSP' | 'Anuário';
  url: string;
}

export const TECHNICAL_NOTES: DocumentItem[] = [
  {
    id: 'nt-003-2022',
    title: 'Nota Técnica nº 003/2022',
    subtitle:
      'Padronização da contabilização e classificação de ocorrências criminais no Amazonas.',
    type: 'Nota Técnica',
    url: 'https://www.ssp.am.gov.br/ssp-dados/',
  },
  {
    id: 'nt-004-2022',
    title: 'Nota Técnica nº 004/2022',
    subtitle:
      'Critérios de consolidação territorial por Áreas Integradas de Segurança Pública (AISP).',
    type: 'Nota Técnica',
    url: 'https://www.ssp.am.gov.br/ssp-dados/',
  },
  {
    id: 'nt-002-2025',
    title: 'Nota Técnica nº 002/2025',
    subtitle:
      'Atualização metodológica para Mortes Violentas Intencionais (MVI) e revisão de série.',
    type: 'Nota Técnica',
    url: 'https://www.ssp.am.gov.br/ssp-dados/',
  },
];

export const NORMS_DOCS: DocumentItem[] = [
  {
    id: 'portaria-229',
    title: 'Portaria MJSP nº 229/2018',
    subtitle:
      'Diretrizes nacionais de envio de dados e integração estatística ao Sinesp.',
    type: 'Norma / MJSP',
    url: 'https://www.ssp.am.gov.br/ssp-dados/',
  },
  {
    id: 'resolucao-6',
    title: 'Resolução ConSinesp/MJSP nº 6/2021',
    subtitle:
      'Regras de governança e padronização de indicadores nacionais de segurança pública.',
    type: 'Norma / MJSP',
    url: 'https://www.ssp.am.gov.br/ssp-dados/',
  },
  {
    id: 'catalogo-sinesp',
    title: 'Catálogo de Classificação Estatística',
    subtitle:
      'Dicionário oficial de tipificações e regras de enquadramento de indicadores criminais.',
    type: 'Norma / MJSP',
    url: 'https://www.ssp.am.gov.br/ssp-dados/',
  },
];
