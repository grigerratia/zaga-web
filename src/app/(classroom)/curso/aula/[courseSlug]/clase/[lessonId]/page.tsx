import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  ClipboardList,
  ExternalLink,
  FolderOpen,
  VideoOff,
} from 'lucide-react';
import { requireCourseAccess } from '@/lib/auth/guards';
import { getSignedEmbedUrl } from '@/lib/bunny/stream';
import { getCourseSyllabusNav } from '@/lib/courses/syllabus';
import { isUuid } from '@/lib/security';
import { LessonCompleteButton } from '@/components/classroom/LessonCompleteButton';
import styles from '@/components/classroom/ClassroomContent.module.scss';

export default async function LessonDetailPage({
  params,
}: {
  params: Promise<{ courseSlug: string; lessonId: string }>;
}) {
  const { courseSlug, lessonId } = await params;
  if (!isUuid(lessonId)) notFound();

  const { supabase, user, course, isSuperadmin } =
    await requireCourseAccess(courseSlug);

  let lessonQuery = supabase
    .from('lessons')
    .select('*, modules!inner(title, position, course_id)')
    .eq('id', lessonId)
    .eq('modules.course_id', course.id);

  if (!isSuperadmin) {
    lessonQuery = lessonQuery.eq('is_published', true);
  }

  const [{ data: lesson }, { data: progress }, syllabusNav] = await Promise.all([
    lessonQuery.maybeSingle(),
    supabase
      .from('lesson_progress')
      .select('completed')
      .eq('user_id', user.id)
      .eq('lesson_id', lessonId)
      .maybeSingle(),
    getCourseSyllabusNav(supabase, {
      courseId: course.id,
      courseSlug: course.slug,
      currentType: 'lesson',
      currentId: lessonId,
      isSuperadmin,
    }),
  ]);

  if (!lesson) notFound();

  const signedVideoUrl = lesson.bunny_video_id
    ? getSignedEmbedUrl(lesson.bunny_video_id)
    : null;

  const mod = Array.isArray(lesson.modules)
    ? lesson.modules[0]
    : lesson.modules;

  const hasResources = Boolean(
    lesson.canva_template_url ||
      lesson.notion_template_url ||
      lesson.extra_resource_url
  );

  return (
    <div className={styles.pageStack}>
      <header className={styles.headerBar}>
        <span className={styles.kicker}>
          Módulo {mod?.position ?? 1} · {mod?.title ?? 'Clase'}
        </span>
        <h1 className={styles.title}>{lesson.title}</h1>
      </header>

      {signedVideoUrl ? (
        <div className={styles.videoFrame}>
          <iframe
            src={signedVideoUrl}
            allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            title={lesson.title}
          />
        </div>
      ) : (
        <div className={styles.emptyNotice}>
          <VideoOff size={18} strokeWidth={2} />
          <span>
            {lesson.bunny_video_id && isSuperadmin
              ? 'El video tiene ID asignado, pero faltan credenciales de firma de Bunny Stream en el servidor.'
              : 'Esta clase aún no tiene video asignado.'}
          </span>
        </div>
      )}

      <div className={styles.actionBar}>
        <div className={styles.navSide}>
          {syllabusNav.prev ? (
            <Link
              href={syllabusNav.prev.href}
              className={styles.navStepBtn}
              title={syllabusNav.prev.title}
            >
              <ArrowLeft size={15} strokeWidth={2} />
              <span>Anterior</span>
            </Link>
          ) : (
            <span className={styles.navPlaceholder} aria-hidden="true" />
          )}
        </div>

        <LessonCompleteButton
          lessonId={lesson.id}
          initialCompleted={Boolean(progress?.completed)}
        />

        <div className={styles.navSide}>
          {syllabusNav.next ? (
            <Link
              href={syllabusNav.next.href}
              className={styles.navNextBtn}
              title={syllabusNav.next.title}
            >
              <span>
                {syllabusNav.next.type === 'quiz'
                  ? 'Ir a evaluación'
                  : 'Siguiente'}
              </span>
              <ArrowRight size={15} strokeWidth={2} />
            </Link>
          ) : (
            <Link href="/curso/aula" className={styles.navNextBtn}>
              <span>Finalizar</span>
              <ArrowRight size={15} strokeWidth={2} />
            </Link>
          )}
        </div>
      </div>

      {(lesson.description || hasResources) && (
        <section className={styles.card} aria-label="Recursos de la clase">
          <h2 className={styles.cardTitle}>
            <FolderOpen size={17} strokeWidth={2} />
            Recursos
          </h2>

          {lesson.description && (
            <p className={styles.bodyText}>{lesson.description}</p>
          )}

          {hasResources && (
            <div className={styles.resourceRow}>
              {lesson.canva_template_url && (
                <a
                  href={lesson.canva_template_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.resourceBtn}
                >
                  <ExternalLink size={14} strokeWidth={2} />
                  Plantilla en Canva
                </a>
              )}
              {lesson.notion_template_url && (
                <a
                  href={lesson.notion_template_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.resourceBtn}
                >
                  <ExternalLink size={14} strokeWidth={2} />
                  Plantilla en Notion
                </a>
              )}
              {lesson.extra_resource_url && (
                <a
                  href={lesson.extra_resource_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.resourceBtn}
                >
                  <ExternalLink size={14} strokeWidth={2} />
                  Recurso adicional
                </a>
              )}
            </div>
          )}
        </section>
      )}

      {lesson.homework_instructions && (
        <section
          className={`${styles.card} ${styles.homeworkCard}`}
          aria-label="Tarea práctica"
        >
          <h2 className={styles.cardTitle}>
            <ClipboardList size={17} strokeWidth={2} />
            Tarea práctica
          </h2>
          <p className={styles.bodyText}>{lesson.homework_instructions}</p>
        </section>
      )}
    </div>
  );
}
