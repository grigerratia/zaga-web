import type { ClothAnglePreset } from '@/components/ui/ChothImage';

export interface ServiceSpec {
  label: string;
  value: string;
}

export interface ServiceOutcome {
  num: string;
  title: string;
  desc: string;
}

export interface ServiceFaq {
  q: string;
  a: string;
}

export interface ServiceItem {
  slug: string;
  num: string;
  title: string;
  shortTitle: string;
  tagline: string;
  micro: string;
  description: string;
  leftTheme: 'light' | 'dark';
  heroImage: string;
  detailImage: string;
  angleMode: ClothAnglePreset;
  specs: [ServiceSpec, ServiceSpec, ServiceSpec];
  outcomes: [ServiceOutcome, ServiceOutcome, ServiceOutcome];
  capabilities: string[];
  faqs: [ServiceFaq, ServiceFaq, ServiceFaq];
}

export const SERVICES_DATA: ServiceItem[] = [
  {
    slug: 'gestion-redes-sociales',
    num: '01',
    title: 'Gestión de redes sociales',
    shortTitle: 'Gestión de redes',
    tagline:
      'Dirección visual, contenido editorial y consistencia mensual sin improvisar.',
    micro: 'Sistema visual continuo para marcas que buscan presencia real.',
    description:
      'Nos encargamos de tu comunicación digital de punta a punta: estrategia semanal, guiones, piezas visuales y flujo ordenado en Notion.',
    leftTheme: 'light',
    heroImage:
      'https://images.unsplash.com/photo-1611162617474-5b21e879e113?auto=format&fit=crop&w=1400&q=85',
    detailImage:
      'https://images.unsplash.com/photo-1600508774634-4e11d34730e2?auto=format&fit=crop&w=1400&q=85',
    angleMode: 'interactive',
    specs: [
      { label: 'Modalidad', value: 'Retainer mensual' },
      { label: 'Operación', value: 'Flujo en Notion' },
      { label: 'Ideal para', value: 'Marcas sin tiempo para producir' },
    ],
    outcomes: [
      {
        num: '01',
        title: 'Identidad reconocible',
        desc: 'Tu feed deja de verse genérico y adopta dirección de arte coherente en cada formato.',
      },
      {
        num: '02',
        title: 'Ritmo sin fricción',
        desc: 'Aprobaciones ordenadas por lote mensual para que no pierdas horas cada semana.',
      },
      {
        num: '03',
        title: 'Contenido con intención',
        desc: 'Cada Reel, carrusel o historia responde a un pilar de alcance, autoridad o venta.',
      },
    ],
    capabilities: [
      'Estrategia y pilares de contenido',
      'Dirección visual y estética de feed',
      'Guiones y redacción editorial',
      'Producción de Reels y carruseles',
      'Calendario y flujo en Notion',
      'Métricas y reporte mensual',
    ],
    faqs: [
      {
        q: '¿Necesito entregar el material grabado o ustedes lo producen?',
        a: 'Nos adaptamos a tu punto de partida: trabajamos con sesiones programadas, banco de marca o guías claras de grabación para tu equipo.',
      },
      {
        q: '¿Cómo apruebo las piezas antes de publicar?',
        a: 'Todo vive en un tablero compartido de Notion donde revisas copys, diseños y fechas antes de programar.',
      },
      {
        q: '¿Incluye manejo de mensajes o comunidad?',
        a: 'Definimos el alcance exacto según tu volumen diario para que las consultas comerciales nunca queden sin respuesta.',
      },
    ],
  },
  {
    slug: 'pauta-publicitaria',
    num: '02',
    title: 'Pauta publicitaria',
    shortTitle: 'Pauta publicitaria',
    tagline:
      'Inversión medible en Meta Ads con creativos diseñados para convertir.',
    micro: 'Inversión medible, creativos que retienen y conversión real.',
    description:
      'Estructuramos campañas orientadas a prospectos calificados y ventas reales, combinando segmentación precisa con anuncios que detienen el scroll.',
    leftTheme: 'dark',
    heroImage:
      'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1400&q=85',
    detailImage:
      'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1400&q=85',
    angleMode: 'diag-bl-tr',
    specs: [
      { label: 'Plataforma', value: 'Meta Ads' },
      { label: 'Seguimiento', value: 'Optimización semanal' },
      { label: 'Ideal para', value: 'Ofertas listas para escalar' },
    ],
    outcomes: [
      {
        num: '01',
        title: 'Cero presupuesto quemado',
        desc: 'Dejas atrás el botón "Promocionar" y pasas a campañas con objetivos y costos controlados.',
      },
      {
        num: '02',
        title: 'Creativos que venden',
        desc: 'Diseñamos variaciones visuales y ganchos pensados específicamente para retener atención.',
      },
      {
        num: '03',
        title: 'Lectura clara de retorno',
        desc: 'Reportes directos con las métricas que importan: costo por lead, clics útiles y conversión.',
      },
    ],
    capabilities: [
      'Arquitectura de campañas en Meta Ads',
      'Creativos diseñados para convertir',
      'Segmentación y audiencias activas',
      'Pruebas A/B de anuncios y copys',
      'Optimización continua de presupuesto',
      'Reportes claros orientados a retorno',
    ],
    faqs: [
      {
        q: '¿El presupuesto de inversión en anuncios está incluido en el fee?',
        a: 'No. La inversión publicitaria se paga directo desde tu cuenta comercial de Meta para que mantengas control total y transparencia.',
      },
      {
        q: '¿Qué presupuesto mínimo recomiendan para empezar?',
        a: 'Lo evaluamos según tu ticket y mercado, buscando un piso saludable que permita probar creativos y optimizar con datos reales.',
      },
      {
        q: '¿En cuánto tiempo se ven resultados?',
        a: 'Las primeras señales y leads llegan durante la primera semana de pauta; la optimización sólida se consolida entre los días 21 y 30.',
      },
    ],
  },
  {
    slug: 'zaga-in-house',
    num: '03',
    title: 'ZAGA IN HOUSE',
    shortTitle: 'ZAGA IN HOUSE',
    tagline:
      'Tu equipo creativo integrado con dirección, rodaje y ejecución continua.',
    micro: 'Tu equipo creativo integrado sin estructura pesada.',
    description:
      'Nos sumamos a tu operación como departamento creativo dedicado para marcas con lanzamientos frecuentes, campañas de alto impacto y demanda constante.',
    leftTheme: 'light',
    heroImage:
      'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?auto=format&fit=crop&w=1400&q=85',
    detailImage:
      'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1400&q=85',
    angleMode: 'bottom-top',
    specs: [
      { label: 'Modalidad', value: 'Presencial / Híbrido' },
      { label: 'Dedicación', value: 'Equipo integrado' },
      { label: 'Ideal para', value: 'Marcas con lanzamientos activos' },
    ],
    outcomes: [
      {
        num: '01',
        title: 'Velocidad de ejecución',
        desc: 'Dirección creativa, producción y diseño alineados en la misma mesa con tu área comercial.',
      },
      {
        num: '02',
        title: 'Estándar de estudio',
        desc: 'Elevas el nivel audiovisual y gráfico de toda tu marca sin contratar una nómina interna.',
      },
      {
        num: '03',
        title: 'Cobertura de campañas',
        desc: 'Desde lanzamientos y activaciones hasta piezas diarias listas para salir al aire.',
      },
    ],
    capabilities: [
      'Dirección creativa continua',
      'Jornadas de producción audiovisual',
      'Sistemas de diseño y plantillas de marca',
      'Acompañamiento en lanzamientos clave',
      'Integración directa con tu equipo comercial',
    ],
    faqs: [
      {
        q: '¿En qué se diferencia de la Gestión de redes tradicional?',
        a: 'ZAGA IN HOUSE va más allá del calendario mensual: incluye jornadas de producción dedicada, soporte en lanzamientos y dirección creativa directa.',
      },
      {
        q: '¿Pueden integrarse con nuestro equipo de ventas o marketing interno?',
        a: 'Sí. Trabajamos en coordinación directa con tus responsables internos para acelerar entregas y cuidar la coherencia de marca.',
      },
      {
        q: '¿Tiene un tiempo mínimo de compromiso?',
        a: 'Recomendamos ciclos trimestrales para estructurar el sistema visual, producir banco de contenido y medir impacto real.',
      },
    ],
  },
  {
    slug: 'asesorias-1-1',
    num: '04',
    title: 'Asesorías 1:1',
    shortTitle: 'Asesorías 1:1',
    tagline:
      'Diagnóstico directo, ruta accionable y sistemas con IA hechos a tu medida.',
    micro: 'Claridad estratégica en sesiones directas y accionables.',
    description:
      'Auditamos tus canales en vivo, destrabamos tu mensaje e instalamos un flujo práctico con Notion e inteligencia artificial para que ejecutes con criterio.',
    leftTheme: 'dark',
    heroImage:
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1400&q=85',
    detailImage:
      'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1400&q=85',
    angleMode: 'interactive',
    specs: [
      { label: 'Formato', value: 'Sesión 1:1 en vivo' },
      { label: 'Entregable', value: 'Hoja de ruta + Notion' },
      { label: 'Ideal para', value: 'Fundadores y equipos internos' },
    ],
    outcomes: [
      {
        num: '01',
        title: 'Diagnóstico sin rodeos',
        desc: 'Identificamos en una sesión qué frena tu alcance, tu mensaje o tu conversión.',
      },
      {
        num: '02',
        title: 'Flujo real con IA',
        desc: 'Configuramos prompts y procesos a medida para que produzcas en la mitad de tiempo.',
      },
      {
        num: '03',
        title: 'Plan listo para ejecutar',
        desc: 'Sales con prioridades claras para los próximos 90 días y la sesión grabada para consultar.',
      },
    ],
    capabilities: [
      'Auditoría completa de perfil y mensaje',
      'Hoja de ruta de contenido trimestral',
      'Implementación de flujos con IA',
      'Revisión de pauta y embudo comercial',
      'Sistema operativo en Notion',
    ],
    faqs: [
      {
        q: '¿Debo preparar algo antes de la sesión?',
        a: 'Te enviamos un brief breve al agendar para revisar tus cuentas y llegar a la llamada directo con hallazgos y propuestas.',
      },
      {
        q: '¿Puedo agendar una sola sesión o un acompañamiento?',
        a: 'Puedes tomar una sesión puntual de diagnóstico y ruta, o un bloque de seguimiento para implementar junto a tu equipo.',
      },
      {
        q: '¿Recibo grabación y material al finalizar?',
        a: 'Sí. Te entregamos el video de la sesión, los apuntes accionables y las plantillas trabajadas durante la reunión.',
      },
    ],
  },
];

export function getServiceBySlug(slug: string): ServiceItem | undefined {
  return SERVICES_DATA.find((s) => s.slug === slug);
}

export function getNextService(slug: string): ServiceItem {
  const idx = SERVICES_DATA.findIndex((s) => s.slug === slug);
  const nextIdx = idx >= 0 ? (idx + 1) % SERVICES_DATA.length : 0;
  return SERVICES_DATA[nextIdx];
}