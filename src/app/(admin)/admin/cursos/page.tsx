import { requireSuperadminPage } from '@/lib/auth/guards';
import { createClient } from '@/lib/supabase/server';
import {
  CourseWizard,
  type WizardCourse,
} from '@/components/admin/CourseWizard';
import styles from '@/components/admin/AdminUI.module.scss';

export default async function AdminCoursesPage() {
  await requireSuperadminPage('courses');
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
          <h1 className={styles.title}>
            Cursos<span className={styles.accentDot}>.</span>
          </h1>
        </div>

        <div className={styles.headerCounters}>
          <span className={styles.counterPill}>
            Total <strong>{courseList.length}</strong>
          </span>
        </div>
      </header>

      <CourseWizard courses={courseList} />
    </div>
  );
}
