import type { ClothAnglePreset } from '@/components/ui/ChothImage';

/* Reemplaza esta constante por la ruta de tu logo en /public, ej: '/images/zaga-logo.png' */
export const HERO_LOGO_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 220 220' fill='none'%3E%3Cpath d='M48 56 H172 L60 156 H172' stroke='%23FFFFFF' stroke-width='20' stroke-linecap='square' stroke-linejoin='miter'/%3E%3Cpath d='M62 184 Q110 202 158 184' stroke='%23F0325A' stroke-width='8' stroke-linecap='round'/%3E%3Ccircle cx='182' cy='156' r='10' fill='%23F0325A'/%3E%3C/svg%3E";

export interface PortfolioProject {
  slug: string;
  num: string;
  title: string;
  category: string;
  serviceSlug: string;
  summary: string;
  year: string;
  align: 'left' | 'right' | 'center';
  image: string;
  angleMode: ClothAnglePreset;
  deliverables: string[];
  impact: string;
}

export interface FloatRoute {
  fromX: string;
  fromY: string;
  toX: string;
  toY: string;
}

export interface HeroFloatCard {
  id: string;
  image: string;
  alt: string;
  width: string;
  aspect: string;
  duration: number;
  initialDelay: number;
  absorbWindow: [number, number];
  routes: [FloatRoute, FloatRoute, FloatRoute];
}

export const PORTFOLIO_PROJECTS: PortfolioProject[] = [
  {
    slug: 'kora-studio',
    num: '01',
    title: 'Kora Studio',
    category: 'Gestión de redes · Dirección visual',
    serviceSlug: 'gestion-redes-sociales',
    summary:
      'Rediseño editorial de feed, guiones de Reels y sistema mensual en Notion para escalar alcance orgánico.',
    year: '2026',
    align: 'left',
    image:
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1400&q=85',
    angleMode: 'interactive',
    deliverables: [
      'Dirección de arte y estética de feed',
      '12 piezas mensuales entre Reels y carruseles',
      'Tablero operativo y calendario en Notion',
    ],
    impact: '+210% en alcance orgánico sostenido en 90 días.',
  },
  {
    slug: 'velo-coffee',
    num: '02',
    title: 'Velo Coffee Roasters',
    category: 'Pauta publicitaria · Creativos',
    serviceSlug: 'pauta-publicitaria',
    summary:
      'Arquitectura de campañas en Meta Ads y creativos diseñados para conversión directa por WhatsApp.',
    year: '2026',
    align: 'right',
    image:
      'https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=1400&q=85',
    angleMode: 'diag-bl-tr',
    deliverables: [
      'Estructura de campañas de tráfico y conversión',
      'Pruebas A/B de ganchos visuales y copys',
      'Reporte semanal de costo por prospecto',
    ],
    impact: '3.8x retorno sobre inversión publicitaria en lanzamiento.',
  },
  {
    slug: 'noma-arquitectura',
    num: '03',
    title: 'Noma Arquitectura',
    category: 'ZAGA IN HOUSE · Producción',
    serviceSlug: 'zaga-in-house',
    summary:
      'Jornadas de rodaje, narrativa visual y sistema de piezas para posicionamiento de proyectos residenciales.',
    year: '2026',
    align: 'left',
    image:
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=85',
    angleMode: 'bottom-top',
    deliverables: [
      'Dirección creativa y rodaje en locación',
      'Sistema tipográfico y plantillas modulares',
      'Cobertura de campaña de preventa',
    ],
    impact: '100% de agenda de visitas comerciales cubierta en 6 semanas.',
  },
  {
    slug: 'pulse-fit',
    num: '04',
    title: 'Pulse Collective',
    category: 'Estrategia · Sistemas con IA',
    serviceSlug: 'asesorias-1-1',
    summary:
      'Auditoría de mensaje, entrenamiento de prompts a medida y flujo de producción para su equipo interno.',
    year: '2026',
    align: 'right',
    image:
      'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=1400&q=85',
    angleMode: 'interactive',
    deliverables: [
      'Hoja de ruta de contenido a 90 días',
      'Biblioteca de prompts editoriales con tono de marca',
      'Flujo de aprobación y métricas en Notion',
    ],
    impact: 'Reducción del 60% en horas semanales de producción.',
  },
  {
    slug: 'aurelia-watches',
    num: '05',
    title: 'Aurelia Atelier',
    category: 'Dirección visual · Lanzamiento',
    serviceSlug: 'zaga-in-house',
    summary:
      'Campaña integral de lanzamiento combinando fotografía de producto, Reels de alto contraste y Meta Ads.',
    year: '2026',
    align: 'center',
    image:
      'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=1400&q=85',
    angleMode: 'diag-bl-tr',
    deliverables: [
      'Concepto visual de colección y dirección de foto',
      'Secuencia de expectativa y lanzamiento en redes',
      'Pauta de retargeting para cierre de ventas',
    ],
    impact: 'Primera edición agotada en 11 días de campaña activa.',
  },
];

/* 20 piezas en 3 escalas reducidas (40%, 50% y 65% más pequeñas) cruzando más allá del viewport */
export const HERO_FLOAT_CARDS: HeroFloatCard[] = [
  {
    id: 'h-01',
    image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=420&q=80',
    alt: 'Kora Studio',
    width: 'clamp(76px, 8.2vw, 126px)',
    aspect: '16 / 10',
    duration: 8.2,
    initialDelay: 0,
    absorbWindow: [0.02, 0.24],
    routes: [
      { fromX: '-56vw', fromY: '-34vh', toX: '-16vw', toY: '-14vh' },
      { fromX: '44vw', fromY: '54vh', toX: '12vw', toY: '14vh' },
      { fromX: '-18vw', fromY: '-50vh', toX: '24vw', toY: '-22vh' },
    ],
  },
  {
    id: 'h-02',
    image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=420&q=80',
    alt: 'Noma Arquitectura',
    width: 'clamp(58px, 6.2vw, 94px)',
    aspect: '16 / 10',
    duration: 7.8,
    initialDelay: 0.4,
    absorbWindow: [0.05, 0.27],
    routes: [
      { fromX: '54vw', fromY: '-30vh', toX: '16vw', toY: '-10vh' },
      { fromX: '-52vw', fromY: '38vh', toX: '-14vw', toY: '6vh' },
      { fromX: '30vw', fromY: '62vh', toX: '42vw', toY: '4vh' },
    ],
  },
  {
    id: 'h-03',
    image: 'https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=420&q=80',
    alt: 'Velo Coffee',
    width: 'clamp(80px, 8.6vw, 132px)',
    aspect: '16 / 10.5',
    duration: 8.6,
    initialDelay: 0.9,
    absorbWindow: [0.08, 0.3],
    routes: [
      { fromX: '-52vw', fromY: '16vh', toX: '-18vw', toY: '-12vh' },
      { fromX: '18vw', fromY: '-50vh', toX: '50vw', toY: '-12vh' },
      { fromX: '-36vw', fromY: '60vh', toX: '6vw', toY: '30vh' },
    ],
  },
  {
    id: 'h-04',
    image: 'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?auto=format&fit=crop&w=420&q=80',
    alt: 'Dirección Creativa',
    width: 'clamp(40px, 4.4vw, 64px)',
    aspect: '4 / 3',
    duration: 7.4,
    initialDelay: 1.5,
    absorbWindow: [0.11, 0.33],
    routes: [
      { fromX: '-8vw', fromY: '-52vh', toX: '14vw', toY: '-18vh' },
      { fromX: '-56vw', fromY: '-12vh', toX: '-24vw', toY: '24vh' },
      { fromX: '48vw', fromY: '20vh', toX: '18vw', toY: '56vh' },
    ],
  },
  {
    id: 'h-05',
    image: 'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=420&q=80',
    alt: 'Aurelia Atelier',
    width: 'clamp(56px, 5.8vw, 88px)',
    aspect: '16 / 10',
    duration: 8.4,
    initialDelay: 2.1,
    absorbWindow: [0.14, 0.36],
    routes: [
      { fromX: '56vw', fromY: '14vh', toX: '20vw', toY: '-8vh' },
      { fromX: '-26vw', fromY: '-48vh', toX: '-54vw', toY: '-10vh' },
      { fromX: '16vw', fromY: '62vh', toX: '-20vw', toY: '28vh' },
    ],
  },
  {
    id: 'h-06',
    image: 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?auto=format&fit=crop&w=420&q=80',
    alt: 'Social Systems',
    width: 'clamp(42px, 4.6vw, 68px)',
    aspect: '4 / 3',
    duration: 7.9,
    initialDelay: 0.2,
    absorbWindow: [0.17, 0.39],
    routes: [
      { fromX: '-54vw', fromY: '48vh', toX: '-22vw', toY: '20vh' },
      { fromX: '36vw', fromY: '-48vh', toX: '8vw', toY: '-20vh' },
      { fromX: '-52vw', fromY: '-26vh', toX: '-16vw', toY: '-44vh' },
    ],
  },
  {
    id: 'h-07',
    image: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=420&q=80',
    alt: 'Pulse Collective',
    width: 'clamp(72px, 7.6vw, 118px)',
    aspect: '16 / 10',
    duration: 8.5,
    initialDelay: 2.8,
    absorbWindow: [0.2, 0.42],
    routes: [
      { fromX: '20vw', fromY: '58vh', toX: '48vw', toY: '18vh' },
      { fromX: '-46vw', fromY: '-36vh', toX: '-14vw', toY: '-6vh' },
      { fromX: '54vw', fromY: '-18vh', toX: '18vw', toY: '12vh' },
    ],
  },
  {
    id: 'h-08',
    image: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=420&q=80',
    alt: 'ZAGA In House',
    width: 'clamp(78px, 8.3vw, 128px)',
    aspect: '16 / 10',
    duration: 8.1,
    initialDelay: 1.2,
    absorbWindow: [0.23, 0.45],
    routes: [
      { fromX: '56vw', fromY: '52vh', toX: '24vw', toY: '26vh' },
      { fromX: '-22vw', fromY: '60vh', toX: '-50vw', toY: '18vh' },
      { fromX: '24vw', fromY: '-50vh', toX: '54vw', toY: '-18vh' },
    ],
  },
  {
    id: 'h-09',
    image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=420&q=80',
    alt: 'Pauta y Datos',
    width: 'clamp(40px, 4.2vw, 62px)',
    aspect: '4 / 3',
    duration: 7.6,
    initialDelay: 3.4,
    absorbWindow: [0.26, 0.48],
    routes: [
      { fromX: '-36vw', fromY: '-50vh', toX: '-2vw', toY: '-28vh' },
      { fromX: '56vw', fromY: '2vh', toX: '22vw', toY: '34vh' },
      { fromX: '-48vw', fromY: '30vh', toX: '-14vw', toY: '52vh' },
    ],
  },
  {
    id: 'h-10',
    image: 'https://images.unsplash.com/photo-1600508774634-4e11d34730e2?auto=format&fit=crop&w=420&q=80',
    alt: 'Estudio ZAGA',
    width: 'clamp(60px, 6.4vw, 96px)',
    aspect: '16 / 10.5',
    duration: 8.8,
    initialDelay: 0.7,
    absorbWindow: [0.29, 0.51],
    routes: [
      { fromX: '34vw', fromY: '-50vh', toX: '56vw', toY: '-6vh' },
      { fromX: '-56vw', fromY: '10vh', toX: '-18vw', toY: '32vh' },
      { fromX: '6vw', fromY: '64vh', toX: '34vw', toY: '32vh' },
    ],
  },
  {
    id: 'h-11',
    image: 'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=420&q=80',
    alt: 'Asesorías 1:1',
    width: 'clamp(52px, 5.5vw, 84px)',
    aspect: '16 / 10',
    duration: 7.5,
    initialDelay: 4.1,
    absorbWindow: [0.32, 0.54],
    routes: [
      { fromX: '-20vw', fromY: '58vh', toX: '-52vw', toY: '32vh' },
      { fromX: '44vw', fromY: '-34vh', toX: '14vw', toY: '-48vh' },
      { fromX: '-58vw', fromY: '-18vh', toX: '-24vw', toY: '10vh' },
    ],
  },
  {
    id: 'h-12',
    image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=420&q=80',
    alt: 'Estrategia Digital',
    width: 'clamp(76px, 8vw, 122px)',
    aspect: '16 / 10',
    duration: 8.3,
    initialDelay: 1.9,
    absorbWindow: [0.35, 0.57],
    routes: [
      { fromX: '-38vw', fromY: '-18vh', toX: '-6vw', toY: '-30vh' },
      { fromX: '38vw', fromY: '32vh', toX: '10vw', toY: '58vh' },
      { fromX: '54vw', fromY: '-38vh', toX: '22vw', toY: '-4vh' },
    ],
  },
  {
    id: 'h-13',
    image: 'https://images.unsplash.com/photo-1508921912186-1d1a45ebb3c1?auto=format&fit=crop&w=420&q=80',
    alt: 'Editorial Visual',
    width: 'clamp(38px, 4vw, 58px)',
    aspect: '5 / 4',
    duration: 7.7,
    initialDelay: 4.8,
    absorbWindow: [0.38, 0.6],
    routes: [
      { fromX: '14vw', fromY: '-52vh', toX: '-18vw', toY: '-32vh' },
      { fromX: '-54vw', fromY: '26vh', toX: '-18vw', toY: '56vh' },
      { fromX: '52vw', fromY: '40vh', toX: '18vw', toY: '16vh' },
    ],
  },
  {
    id: 'h-14',
    image: 'https://images.unsplash.com/photo-1558655146-d09347e92766?auto=format&fit=crop&w=420&q=80',
    alt: 'Sistema Gráfico',
    width: 'clamp(58px, 6vw, 92px)',
    aspect: '16 / 10',
    duration: 8.7,
    initialDelay: 2.5,
    absorbWindow: [0.41, 0.63],
    routes: [
      { fromX: '58vw', fromY: '-6vh', toX: '24vw', toY: '18vh' },
      { fromX: '-44vw', fromY: '-46vh', toX: '-12vw', toY: '-16vh' },
      { fromX: '-14vw', fromY: '64vh', toX: '18vw', toY: '36vh' },
    ],
  },
  {
    id: 'h-15',
    image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=420&q=80',
    alt: 'Campaña Moda',
    width: 'clamp(44px, 4.6vw, 68px)',
    aspect: '4 / 3',
    duration: 8.0,
    initialDelay: 5.2,
    absorbWindow: [0.44, 0.66],
    routes: [
      { fromX: '-58vw', fromY: '6vh', toX: '-24vw', toY: '-16vh' },
      { fromX: '28vw', fromY: '58vh', toX: '54vw', toY: '20vh' },
      { fromX: '24vw', fromY: '-52vh', toX: '2vw', toY: '-22vh' },
    ],
  },
  {
    id: 'h-16',
    image: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=420&q=80',
    alt: 'Equipo Creativo',
    width: 'clamp(74px, 7.8vw, 120px)',
    aspect: '16 / 10',
    duration: 8.9,
    initialDelay: 3.1,
    absorbWindow: [0.47, 0.69],
    routes: [
      { fromX: '24vw', fromY: '-20vh', toX: '54vw', toY: '-40vh' },
      { fromX: '-54vw', fromY: '44vh', toX: '-20vw', toY: '12vh' },
      { fromX: '-28vw', fromY: '-50vh', toX: '-54vw', toY: '-18vh' },
    ],
  },
  {
    id: 'h-17',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=420&q=80',
    alt: 'Producto & Audio',
    width: 'clamp(42px, 4.4vw, 64px)',
    aspect: '5 / 4',
    duration: 7.3,
    initialDelay: 5.9,
    absorbWindow: [0.5, 0.72],
    routes: [
      { fromX: '44vw', fromY: '56vh', toX: '12vw', toY: '30vh' },
      { fromX: '-22vw', fromY: '-52vh', toX: '-48vw', toY: '-28vh' },
      { fromX: '54vw', fromY: '-14vh', toX: '22vw', toY: '-34vh' },
    ],
  },
  {
    id: 'h-18',
    image: 'https://images.unsplash.com/photo-1515378791036-0648a3ef77b2?auto=format&fit=crop&w=420&q=80',
    alt: 'Flujos con IA',
    width: 'clamp(62px, 6.5vw, 98px)',
    aspect: '16 / 10',
    duration: 8.4,
    initialDelay: 1.0,
    absorbWindow: [0.53, 0.75],
    routes: [
      { fromX: '-42vw', fromY: '44vh', toX: '-10vw', toY: '58vh' },
      { fromX: '52vw', fromY: '-28vh', toX: '20vw', toY: '4vh' },
      { fromX: '-54vw', fromY: '-22vh', toX: '-20vw', toY: '-40vh' },
    ],
  },
  {
    id: 'h-19',
    image: 'https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=420&q=80',
    alt: 'Producción Comercial',
    width: 'clamp(54px, 5.6vw, 86px)',
    aspect: '4 / 3',
    duration: 7.9,
    initialDelay: 6.4,
    absorbWindow: [0.56, 0.78],
    routes: [
      { fromX: '-8vw', fromY: '64vh', toX: '-38vw', toY: '30vh' },
      { fromX: '18vw', fromY: '-50vh', toX: '48vw', toY: '-22vh' },
      { fromX: '48vw', fromY: '26vh', toX: '16vw', toY: '54vh' },
    ],
  },
  {
    id: 'h-20',
    image: 'https://images.unsplash.com/photo-1618005198919-d3d4b5a92ead?auto=format&fit=crop&w=420&q=80',
    alt: 'Arte Generativo',
    width: 'clamp(74px, 7.9vw, 122px)',
    aspect: '16 / 10',
    duration: 8.5,
    initialDelay: 3.7,
    absorbWindow: [0.59, 0.82],
    routes: [
      { fromX: '48vw', fromY: '32vh', toX: '18vw', toY: '52vh' },
      { fromX: '-56vw', fromY: '-8vh', toX: '-20vw', toY: '-26vh' },
      { fromX: '30vw', fromY: '-50vh', toX: '4vw', toY: '-30vh' },
    ],
  },
];