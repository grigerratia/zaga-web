import { createClient } from '@/lib/supabase/server';
import {
  CourseWizard,
  type WizardCourse,
} from '@/components/admin/CourseWizard';
import styles from '@/components/admin/AdminUI.module.scss';

export default async function AdminCoursesPage() {
  const supabase = await createClient();

  const { data: courses } = await supabase
    .from('courses')
    .select(`
      *,
      modules (
        *,
        lessons (*),
        quizzes (
          *,
          quiz_questions (*)
        )
      )
    `)
    .order('created_at', { ascending: true });

  const courseList = (courses ?? []) as unknown as WizardCourse[];

  return (
    <div className={styles.pageStack}>
      <header className={styles.headerBar}>
        <div className={styles.headerText}>
          <span className={styles.kicker}>Estudio de creación · ZAGA</span>
          <h1 className={styles.title}>
            Cursos, clases y pruebas<span className={styles.accentDot}>.</span>
          </h1>
          <p className={styles.subtitle}>
            Sigue los 4 pasos para configurar precios, portadas, módulos, clases
            en video y evaluaciones interactivas.
          </p>
        </div>

        <div className={styles.headerCounters}>
          <span className={styles.counterPill}>
            Cursos <strong>{courseList.length}</strong>
          </span>
        </div>
      </header>

      <CourseWizard courses={courseList} />
    </div>
  );
}