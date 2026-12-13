import type { SupabaseClient } from '@supabase/supabase-js';

export interface SyllabusNavItem {
  type: 'lesson' | 'quiz';
  id: string;
  title: string;
  href: string;
  moduleTitle: string;
  modulePosition: number;
}

export interface SyllabusNavResult {
  prev: SyllabusNavItem | null;
  next: SyllabusNavItem | null;
  index: number;
  total: number;
}

interface RawModuleRow {
  id: string;
  title: string;
  position: number;
  lessons: Array<{
    id: string;
    title: string;
    position: number;
    is_published: boolean;
  }> | null;
  quizzes: Array<{
    id: string;
    title: string;
    is_published: boolean;
  }> | null;
}

/**
 * Construye el orden secuencial del temario (clases + evaluaciones por módulo)
 * y devuelve los enlaces Anterior / Siguiente para el elemento actual.
 */
export async function getCourseSyllabusNav(
  supabase: SupabaseClient,
  {
    courseId,
    courseSlug,
    currentType,
    currentId,
    isSuperadmin = false,
  }: {
    courseId: string;
    courseSlug: string;
    currentType: 'lesson' | 'quiz';
    currentId: string;
    isSuperadmin?: boolean;
  }
): Promise<SyllabusNavResult> {
  const { data: modules } = await supabase
    .from('modules')
    .select(`
      id,
      title,
      position,
      lessons ( id, title, position, is_published ),
      quizzes ( id, title, is_published )
    `)
    .eq('course_id', courseId);

  const sortedModules = [...((modules as RawModuleRow[] | null) ?? [])].sort(
    (a, b) => a.position - b.position
  );

  const items: SyllabusNavItem[] = [];

  for (const mod of sortedModules) {
    const lessons = [...(mod.lessons ?? [])]
      .filter((l) => l.is_published || (isSuperadmin && l.id === currentId))
      .sort((a, b) => a.position - b.position);

    for (const lesson of lessons) {
      items.push({
        type: 'lesson',
        id: lesson.id,
        title: lesson.title,
        href: `/curso/aula/${courseSlug}/clase/${lesson.id}`,
        moduleTitle: mod.title,
        modulePosition: mod.position,
      });
    }

    const quizzes = [...(mod.quizzes ?? [])]
      .filter((q) => q.is_published || (isSuperadmin && q.id === currentId))
      .sort((a, b) => a.title.localeCompare(b.title));

    for (const quiz of quizzes) {
      items.push({
        type: 'quiz',
        id: quiz.id,
        title: quiz.title,
        href: `/curso/aula/${courseSlug}/prueba/${quiz.id}`,
        moduleTitle: mod.title,
        modulePosition: mod.position,
      });
    }
  }

  const index = items.findIndex(
    (item) => item.type === currentType && item.id === currentId
  );

  return {
    prev: index > 0 ? items[index - 1] : null,
    next: index >= 0 && index < items.length - 1 ? items[index + 1] : null,
    index,
    total: items.length,
  };
}
