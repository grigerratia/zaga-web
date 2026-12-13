import { notFound } from 'next/navigation';
import {
  ClipboardList,
  ExternalLink,
  FolderOpen,
  VideoOff,
} from 'lucide-react';
import { requireCourseAccess } from '@/lib/auth/guards';
import { getSignedEmbedUrl } from '@/lib/bunny/stream';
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

  const [{ data: lesson }, { data: progress }] = await Promise.all([
    lessonQuery.maybeSingle(),
    supabase
      .from('lesson_progress')
      .select('completed')
      .eq('user_id', user.id)
      .eq('lesson_id', lessonId)
      .maybeSingle(),
  ]);

  if (!lesson) notFound();

  const signedVideoUrl = lesson.bunny_video_id
    ? getSignedEmbedUrl(lesson.bunny_video_id)
    : null;

  const mod = Array.isArray(lesson.modules)
    ? lesson.modules[0]
    : lesson.modules;
  const moduleNum = mod?.position ? String(mod.position).padStart(2, '0') : '01';

  const hasResources = Boolean(
    lesson.canva_template_url ||
      lesson.notion_template_url ||
      lesson.extra_resource_url
  );

  return (
    <div className={styles.pageStack}>
      <header className={styles.headerBar}>
        <div className={styles.headerText}>
          <span className={styles.kicker}>
            Módulo {moduleNum} · {mod?.title ?? 'Clase'}
          </span>
          <h1 className={styles.title}>
            {lesson.title}
            <span className={styles.accentDot}>.</span>
          </h1>
        </div>

        <div className={styles.headerAction}>
          <LessonCompleteButton
            lessonId={lesson.id}
            initialCompleted={Boolean(progress?.completed)}
          />
        </div>
      </header>

      {/* Video protegido de Bunny Stream */}
      {signedVideoUrl ? (
        <div className={styles.videoStage}>
          <span className={styles.cornerTL} aria-hidden="true" />
          <span className={styles.cornerBR} aria-hidden="true" />
          <div className={styles.videoFrame}>
            <iframe
              src={signedVideoUrl}
              allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
              title={lesson.title}
            />
          </div>
          <div className={styles.videoMetaBar}>
            <span>ZAGA · Reproducción protegida</span>
            <strong>Módulo {moduleNum}</strong>
          </div>
        </div>
      ) : (
        <div className={styles.emptyNotice}>
          <VideoOff size={18} strokeWidth={2} />
          <span>Esta clase aún no tiene video asignado.</span>
        </div>
      )}

      {/* Descripción y enlaces descargables de Canva / Notion */}
      {(lesson.description || hasResources) && (
        <section className={styles.card} aria-label="Material de la clase">
          <span className={styles.cornerTL} aria-hidden="true" />
          <span className={styles.cornerBR} aria-hidden="true" />

          <span className={styles.cardKicker}>
            <FolderOpen size={14} strokeWidth={2.2} />
            Recursos y guía
          </span>
          <h2 className={styles.cardTitle}>Material de la clase</h2>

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
                  className={`${styles.resourceBtn} ${styles.resourceBtnFuchsia}`}
                >
                  <ExternalLink size={14} strokeWidth={2.2} />
                  Usar plantilla en Canva
                </a>
              )}
              {lesson.notion_template_url && (
                <a
                  href={lesson.notion_template_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${styles.resourceBtn} ${styles.resourceBtnNavy}`}
                >
                  <ExternalLink size={14} strokeWidth={2.2} />
                  Duplicar plantilla en Notion
                </a>
              )}
              {lesson.extra_resource_url && (
                <a
                  href={lesson.extra_resource_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${styles.resourceBtn} ${styles.resourceBtnGhost}`}
                >
                  <ExternalLink size={14} strokeWidth={2.2} />
                  Recurso adicional
                </a>
              )}
            </div>
          )}
        </section>
      )}

      {/* Tarea práctica */}
      {lesson.homework_instructions && (
        <section
          className={`${styles.card} ${styles.homeworkCard}`}
          aria-label="Tarea práctica"
        >
          <span className={styles.cardKicker}>
            <ClipboardList size={14} strokeWidth={2.2} />
            Acción recomendada
          </span>
          <h2 className={styles.cardTitle}>Tarea práctica</h2>
          <p className={styles.bodyText}>{lesson.homework_instructions}</p>
        </section>
      )}
    </div>
  );
}
