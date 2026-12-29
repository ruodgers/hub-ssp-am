export type PanelIconKey =
  | 'mulheres'
  | 'criancas'
  | 'idoso'
  | 'roubo'
  | 'ambientais'
  | 'informaticos'
  | 'mortes'
  | 'drogas'
  | 'armas'
  | 'prisoes'
  | 'boletins'
  | 'cgd'
  | 'relatorio'
  | 'brasil'
  | 'mapas';

export interface StreamlitPanelLink {
  id: string;
  title: string;
  description: string;
  group: 'Indicadores criminais' | 'Consultas e gestão' | 'Mapas e referências';
  iconKey: PanelIconKey;
  streamlitUrl: string;
}

const STREAMLIT_BASE = (
  import.meta.env.VITE_STREAMLIT_BASE_URL as string | undefined
)?.replace(/\/$/, '');

function getRuntimeHost(): string {
  return typeof window !== 'undefined' && window.location.hostname
    ? window.location.hostname
    : '127.0.0.1';
}

function buildStreamlitUrl(
  slug: string,
  port: number,
  query = ''
): string {
  if (STREAMLIT_BASE) return `${STREAMLIT_BASE}/${slug}`;
  return `http://${getRuntimeHost()}:${port}${query}`;
}

export const STREAMLIT_PANELS: StreamlitPanelLink[] = [
  {
    id: 'violencia-mulher',
    title: 'Mulheres vítimas de violência doméstica',
    description: 'Registros da Lei Maria da Penha, perfil das vítimas e série anual.',
    group: 'Indicadores criminais',
    iconKey: 'mulheres',
    streamlitUrl: buildStreamlitUrl('violencia-mulher', 8501),
  },
  {
    id: 'violencia-mulher-taipy',
    title: 'Mulheres vítimas de violência · Versão Infográfico',
    description: 'Painel e infográfico interativo com metodologia detalhada.',
    group: 'Indicadores criminais',
    iconKey: 'mulheres',
    streamlitUrl: buildStreamlitUrl('violencia-mulher-taipy', 8505),
  },
  {
    id: 'criancas-adolescentes',
    title: 'Crimes contra crianças e adolescentes',
    description: 'Ocorrências contra vítimas de 0 a 17 anos, delegacias e bairros.',
    group: 'Indicadores criminais',
    iconKey: 'criancas',
    streamlitUrl: buildStreamlitUrl('criancas-adolescentes', 8502),
  },
  {
    id: 'criancas-adolescentes-infografico',
    title: 'Crimes contra crianças e adolescentes · Versão Infográfico',
    description: 'Painel e infográfico interativo com série consolidada e mapa territorial.',
    group: 'Indicadores criminais',
    iconKey: 'criancas',
    streamlitUrl: buildStreamlitUrl('criancas-adolescentes-infografico', 8506),
  },
  {
    id: 'pessoa-idosa',
    title: 'Crimes contra a pessoa idosa',
    description: 'Registros envolvendo vítimas com 60 anos ou mais no Amazonas.',
    group: 'Indicadores criminais',
    iconKey: 'idoso',
    streamlitUrl: buildStreamlitUrl('pessoa-idosa', 8503, '/?painel=idoso'),
  },
  {
    id: 'pessoa-idosa-infografico',
    title: 'Crimes contra a pessoa idosa · Versão Infográfico',
    description: 'Painel e infográfico interativo (60+ anos) com série consolidada e mapa territorial.',
    group: 'Indicadores criminais',
    iconKey: 'idoso',
    streamlitUrl: buildStreamlitUrl('pessoa-idosa-infografico', 8507),
  },
  {
    id: 'roubo-furto',
    title: 'Indicadores de roubo e furto',
    description: 'Ocorrências patrimoniais, variações CIESP e série oficial de roubos.',
    group: 'Indicadores criminais',
    iconKey: 'roubo',
    streamlitUrl: buildStreamlitUrl('roubo-furto', 8503, '/?painel=roubo-furto'),
  },
  {
    id: 'crimes-ambientais',
    title: 'Crimes ambientais',
    description: 'Ocorrências da Lei nº 9.605/1998 por fauna, flora e poluição.',
    group: 'Indicadores criminais',
    iconKey: 'ambientais',
    streamlitUrl: buildStreamlitUrl('crimes-ambientais', 8503, '/?painel=ambientais'),
  },
  {
    id: 'crimes-informaticos',
    title: 'Crimes informáticos e fraudes eletrônicas',
    description: 'Invasão de dispositivos, fraudes eletrônicas e furtos digitais.',
    group: 'Indicadores criminais',
    iconKey: 'informaticos',
    streamlitUrl: buildStreamlitUrl('crimes-informaticos', 8503, '/?painel=informaticos'),
  },
  {
    id: 'ocorrencias-morte',
    title: 'Ocorrências de morte',
    description: 'Mortes violentas intencionais (MVI), homicídios e série mensal.',
    group: 'Indicadores criminais',
    iconKey: 'mortes',
    streamlitUrl: buildStreamlitUrl('ocorrencias-morte', 8503, '/?painel=mortes'),
  },
  {
    id: 'apreensao-drogas',
    title: 'Apreensões de drogas',
    description: 'Quantitativo em quilogramas de entorpecentes apreendidos no estado.',
    group: 'Indicadores criminais',
    iconKey: 'drogas',
    streamlitUrl: buildStreamlitUrl('apreensao-drogas', 8503, '/?painel=drogas'),
  },
  {
    id: 'apreensao-drogas-infografico',
    title: 'Apreensões de drogas · Versão Infográfico',
    description: 'Série em kg (2015–2026), composição maconha vs. cocaína e rotas fluviais.',
    group: 'Indicadores criminais',
    iconKey: 'drogas',
    streamlitUrl: buildStreamlitUrl('apreensao-drogas-infografico', 8508),
  },
  {
    id: 'apreensao-armas',
    title: 'Apreensões de armas',
    description: 'Armas de fogo e artesanais retiradas de circulação por mês.',
    group: 'Indicadores criminais',
    iconKey: 'armas',
    streamlitUrl: buildStreamlitUrl('apreensao-armas', 8503, '/?painel=armas'),
  },
  {
    id: 'prisoes-mandados',
    title: 'Prisões em flagrante e cumprimento de mandados',
    description: 'Série mensal de mandados de prisão cumpridos no Amazonas.',
    group: 'Indicadores criminais',
    iconKey: 'prisoes',
    streamlitUrl: buildStreamlitUrl('prisoes-mandados', 8503, '/?painel=prisoes'),
  },
  {
    id: 'base-boletins',
    title: 'Consulta à base de boletins de ocorrência',
    description: 'Volume estadual de boletins por tipicidade, natureza e município.',
    group: 'Consultas e gestão',
    iconKey: 'boletins',
    streamlitUrl: buildStreamlitUrl('base-boletins', 8503, '/?painel=boletins'),
  },
  {
    id: 'ciclo-gestao-desempenho',
    title: 'Ciclo de Gestão para Desempenho',
    description: 'Central de acompanhamento de desempenho operacional.',
    group: 'Consultas e gestão',
    iconKey: 'cgd',
    streamlitUrl:
      'https://app.powerbi.com/view?r=eyJrIjoiYWQ1OTI2ODUtZjg2OS00NmJhLTgzMmUtNGI0ZjI3OGYxNWVlIiwidCI6Ijg1NDczOTk4LTFmODEtNDAxMS1iYzk3LTg3YWUwNGU2MTIwNCJ9',
  },
  {
    id: 'relatorio-estatistico',
    title: 'Relatório estatístico criminal',
    description: 'Documento consolidado de estatística criminal da SSP-AM.',
    group: 'Consultas e gestão',
    iconKey: 'relatorio',
    streamlitUrl:
      'https://drive.google.com/file/d/1No8XD6DL0Jkp8LhIdcuW1jeiKgcMh2Wk/view',
  },
  {
    id: 'indicadores-brasil',
    title: 'Indicadores criminais Brasil',
    description: 'Painel nacional comparativo do Ministério da Justiça.',
    group: 'Mapas e referências',
    iconKey: 'brasil',
    streamlitUrl:
      'https://app.powerbi.com/view?r=eyJrIjoiYThmMDBkNTYtOGU0Zi00MjUxLWJiMzAtZjFlMmYzYTgwOTBlIiwidCI6ImViMDkwNDIwLTQ0NGMtNDNmNy05MWYyLTRiOGRhNmJmZThlMSJ9',
  },
  {
    id: 'galeria-mapas-arcgis',
    title: 'Galeria de Mapas Geosegurança',
    description: 'Camadas espaciais, delegacias e regiões integradas de segurança.',
    group: 'Mapas e referências',
    iconKey: 'mapas',
    streamlitUrl:
      'https://geoseguranca.maps.arcgis.com/apps/instant/filtergallery/index.html?appid=059955b674924ce2b1a9366b5b5e54e1',
  },
];
