import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import {
  CourseLanding,
  type CourseModuleItem,
} from '@/components/course/CourseLanding';

export const metadata: Metadata = {
  title: 'Curso: Gestión de redes sociales con IA | ZAGA Estudio Creativo',
  description:
    'Formación 100% grabada y a tu ritmo para crear estrategia, copys, diseño en Canva y flujo en Notion con inteligencia artificial.',
};

const FALLBACK_MODULES: CourseModuleItem[] = [
  { id: 'm-1', position: 1, title: 'Fundamentos: estrategia y audiencia' },
  {
    id: 'm-2',
    position: 2,
    title: 'IA para ideas y calendario de contenido',
  },
  { id: 'm-3', position: 3, title: 'IA para copys y guiones' },
  { id: 'm-4', position: 4, title: 'IA para diseño en Canva' },
  {
    id: 'm-5',
    position: 5,
    title: 'Organización en Notion (calendario y flujo de trabajo)',
  },
  { id: 'm-6', position: 6, title: 'Métricas y reporte mensual' },
  {
    id: 'm-7',
    position: 7,
    title: 'Bonus: plantillas y casos reales de ZAGA',
  },
];

const FALLBACK_COVER =
  'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1400&q=85';

export default async function CursoPage() {
  const supabase = await createClient();

  const [{ data: course }, { data: settings }] = await Promise.all([
    supabase
      .from('courses')
      .select(`
        id,
        slug,
        title,
        subtitle,
        description,
        cover_image_url,
        regular_price,
        launch_price,
        launch_deadline,
        modules ( id, title, position )
      `)
      .eq('is_published', true)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('site_settings')
      .select('whatsapp_number')
      .eq('id', 1)
      .maybeSingle(),
  ]);

  const whatsapp =
    settings?.whatsapp_number ??
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ??
    '584120837354';

  const isLaunchActive = Boolean(
    course?.launch_deadline && new Date(course.launch_deadline) > new Date()
  );
  const currentPrice = Number(
    isLaunchActive
      ? course?.launch_price ?? 97
      : course?.regular_price ?? 147
  );
  const regularPrice = Number(course?.regular_price ?? 147);

  const sortedModules: CourseModuleItem[] =
    course?.modules && course.modules.length > 0
      ? [...course.modules]
          .sort((a, b) => a.position - b.position)
          .map((m) => ({ id: m.id, title: m.title, position: m.position }))
      : FALLBACK_MODULES;

  return (
    <main>
      <CourseLanding
        title={course?.title ?? 'Gestión de redes sociales con IA'}
        lead={
          course?.subtitle ??
          course?.description ??
          'Modalidad 100% grabada y a tu ritmo, con acceso de por vida, plantillas en Notion y actualizaciones.'
        }
        coverImage={course?.cover_image_url ?? FALLBACK_COVER}
        price={currentPrice}
        comparePrice={regularPrice}
        launchDate={course?.launch_deadline ?? '2027-01-15T12:00:00-04:00'}
        isLaunchActive={isLaunchActive}
        modules={sortedModules}
        whatsapp={whatsapp}
      />
    </main>
  );
}