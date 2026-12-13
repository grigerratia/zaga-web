'use client';

import { KeyboardEvent, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CheckSquare,
  CircleDot,
  Edit3,
  ExternalLink,
  Plus,
  TextCursorInput,
  ToggleLeft,
  Trash2,
} from 'lucide-react';
import {
  addQuizQuestionAction,
  createModuleAction,
  createQuizAction,
  deleteLessonAction,
  deleteModuleAction,
  deleteQuizAction,
  deleteQuizQuestionAction,
  upsertCourseAction,
  upsertLessonAction,
} from '@/app/(admin)/admin/actions';
import { EASE_ZAGA } from '@/components/motion/MotionPrimitives';
import { BunnyVideoUploader } from './BunnyVideoUploader';
import { CloudinaryImageUploader } from './CloudinaryImageUploader';
import ui from './AdminUI.module.scss';
import styles from './CourseWizard.module.scss';

export type QuestionType =
  | 'single_choice'
  | 'multiple_choice'
  | 'true_false'
  | 'fill_blank';

export interface WizardQuestion {
  id: string;
  question_type: QuestionType;
  question_text: string;
  options: string[];
  correct_answer: number | number[] | string[];
  explanation: string | null;
  position: number;
}

export interface WizardQuiz {
  id: string;
  title: string;
  passing_score: number;
  quiz_questions: WizardQuestion[];
}

export interface WizardLesson {
  id: string;
  title: string;
  description: string | null;
  bunny_video_id: string | null;
  canva_template_url: string | null;
  notion_template_url: string | null;
  extra_resource_url: string | null;
  homework_instructions: string | null;
  position: number;
}

export interface WizardModule {
  id: string;
  title: string;
  position: number;
  lessons: WizardLesson[];
  quizzes: WizardQuiz[];
}

export interface WizardCourse {
  id: string;
  slug: string;
  title: string;
  cover_image_url: string | null;
  subtitle: string | null;
  description: string | null;
  regular_price: number;
  launch_price: number;
  launch_deadline: string | null;
  max_spots: number | null;
  is_published: boolean;
  modules: WizardModule[];
}

const QUESTION_TYPES: Array<{
  id: QuestionType;
  label: string;
  desc: string;
  Icon: typeof CircleDot;
}> = [
  {
    id: 'single_choice',
    label: 'Selección simple',
    desc: 'El alumno elige una respuesta',
    Icon: CircleDot,
  },
  {
    id: 'multiple_choice',
    label: 'Selección múltiple',
    desc: 'Varias respuestas correctas',
    Icon: CheckSquare,
  },
  {
    id: 'true_false',
    label: 'Verdadero o Falso',
    desc: 'Afirmación rápida',
    Icon: ToggleLeft,
  },
  {
    id: 'fill_blank',
    label: 'Autocompletado',
    desc: 'Escribir palabra o frase clave',
    Icon: TextCursorInput,
  },
];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

/** Permite escribir guiones mientras el usuario edita manualmente el slug. */
function sanitizeSlugTyping(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+/, '');
}

function isoToLocalDatetimeInput(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const COURSE_TOTAL_FIELDS = 7;

export function CourseWizard({ courses }: { courses: WizardCourse[] }) {
  const router = useRouter();

  const [mode, setMode] = useState<'hub' | 'editor'>('hub');
  const [selectedCourseId, setSelectedCourseId] = useState<string>('new');
  const [macroStep, setMacroStep] = useState<1 | 2 | 3 | 4>(1);
  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const activeCourse = useMemo(
    () => courses.find((c) => c.id === selectedCourseId) ?? null,
    [courses, selectedCourseId]
  );

  const sortedModules = useMemo(
    () =>
      [...(activeCourse?.modules ?? [])].sort((a, b) => a.position - b.position),
    [activeCourse]
  );

  // ---------------- PASO 1: 1 CAMPO POR PANTALLA ----------------
  const [fieldIndex, setFieldIndex] = useState<number>(0);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [regularPrice, setRegularPrice] = useState('147');
  const [launchPrice, setLaunchPrice] = useState('97');
  const [launchDeadline, setLaunchDeadline] = useState('');
  const [maxSpots, setMaxSpots] = useState('');
  const [savingCourse, setSavingCourse] = useState(false);

  // ---------------- PASO 2: MÓDULOS ----------------
  const [newModuleTitle, setNewModuleTitle] = useState('');
  const [savingModule, setSavingModule] = useState(false);

  // ---------------- PASO 3: CLASES ----------------
  const [activeModuleId, setActiveModuleId] = useState('');
  const effectiveModuleId =
    sortedModules.find((m) => m.id === activeModuleId)?.id ??
    sortedModules[0]?.id ??
    '';
  const currentModule =
    sortedModules.find((m) => m.id === effectiveModuleId) ?? null;

  const [lessonFlowOpen, setLessonFlowOpen] = useState(false);
  const [lessonSubStep, setLessonSubStep] = useState<0 | 1 | 2 | 3>(0);
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonVideoId, setLessonVideoId] = useState('');
  const [lessonCanva, setLessonCanva] = useState('');
  const [lessonNotion, setLessonNotion] = useState('');
  const [lessonExtra, setLessonExtra] = useState('');
  const [lessonDesc, setLessonDesc] = useState('');
  const [lessonHomework, setLessonHomework] = useState('');
  const [savingLesson, setSavingLesson] = useState(false);

  // ---------------- PASO 4: PRUEBAS ----------------
  const [newQuizTitle, setNewQuizTitle] = useState('');
  const [newQuizPassing, setNewQuizPassing] = useState('70');
  const [savingQuiz, setSavingQuiz] = useState(false);
  const [selectedQuizId, setSelectedQuizId] = useState('');

  const moduleQuizzes = currentModule?.quizzes ?? [];
  const effectiveQuiz =
    moduleQuizzes.find((q) => q.id === selectedQuizId) ??
    moduleQuizzes[0] ??
    null;

  const [questionFlowOpen, setQuestionFlowOpen] = useState(false);
  const [questionSubStep, setQuestionSubStep] = useState<0 | 1 | 2 | 3>(0);
  const [qType, setQType] = useState<QuestionType>('single_choice');
  const [qText, setQText] = useState('');
  const [qOptions, setQOptions] = useState<string[]>(['', '', '']);
  const [qSingleCorrect, setQSingleCorrect] = useState<number>(0);
  const [qMultiCorrect, setQMultiCorrect] = useState<number[]>([0]);
  const [qTrueFalseCorrect, setQTrueFalseCorrect] = useState<0 | 1>(0);
  const [qFillAnswers, setQFillAnswers] = useState('');
  const [qExplanation, setQExplanation] = useState('');
  const [savingQuestion, setSavingQuestion] = useState(false);

  function openNewCourse() {
    setSelectedCourseId('new');
    setTitle('');
    setSlug('');
    setCoverUrl('');
    setSubtitle('');
    setDescription('');
    setRegularPrice('147');
    setLaunchPrice('97');
    setLaunchDeadline('');
    setMaxSpots('');
    setActiveModuleId('');
    setSelectedQuizId('');
    setNewModuleTitle('');
    setNewQuizTitle('');
    setLessonFlowOpen(false);
    setQuestionFlowOpen(false);
    setFieldIndex(0);
    setMacroStep(1);
    setFeedback(null);
    setMode('editor');
  }

  function openExistingCourse(
    course: WizardCourse,
    startStep: 1 | 2 | 3 | 4 = 1
  ) {
    const safeStep =
      startStep > 2 && (course.modules?.length ?? 0) === 0 ? 2 : startStep;
    setSelectedCourseId(course.id);
    setTitle(course.title);
    setSlug(course.slug);
    setCoverUrl(course.cover_image_url ?? '');
    setSubtitle(course.subtitle ?? '');
    setDescription(course.description ?? '');
    setRegularPrice(String(course.regular_price));
    setLaunchPrice(String(course.launch_price));
    setLaunchDeadline(isoToLocalDatetimeInput(course.launch_deadline));
    setMaxSpots(course.max_spots ? String(course.max_spots) : '');
    setActiveModuleId('');
    setSelectedQuizId('');
    setNewModuleTitle('');
    setNewQuizTitle('');
    setFieldIndex(0);
    setMacroStep(safeStep);
    setLessonFlowOpen(false);
    setQuestionFlowOpen(false);
    setFeedback(null);
    setMode('editor');
  }

  function handleCourseFieldEnter(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (fieldIndex === 0 && !title.trim()) return;
    if (fieldIndex === 0 && !slug.trim()) {
      setSlug(slugify(title));
    }
    if (fieldIndex < COURSE_TOTAL_FIELDS - 1) {
      setFieldIndex((prev) => prev + 1);
    }
  }

  async function saveCourse(goToStep2: boolean) {
    if (savingCourse) return;
    if (!title.trim()) {
      setFeedback({ type: 'err', text: 'Escribe al menos el título del curso.' });
      setFieldIndex(0);
      return;
    }

    const cleanSlug = slugify(slug || title);
    setSlug(cleanSlug);
    setSavingCourse(true);
    setFeedback(null);

    try {
      const deadlineIso = launchDeadline
        ? new Date(launchDeadline).toISOString()
        : '';

      const res = await upsertCourseAction({
        id: activeCourse?.id,
        slug: cleanSlug,
        title: title.trim(),
        cover_image_url: coverUrl,
        subtitle: subtitle.trim(),
        description: description.trim(),
        regular_price: Number(regularPrice || 0),
        launch_price: Number(launchPrice || 0),
        launch_deadline: deadlineIso,
        max_spots: maxSpots ? Number(maxSpots) : null,
        is_published: activeCourse?.is_published ?? true,
      });

      if (!res.ok) {
        setFeedback({ type: 'err', text: res.error });
        return;
      }

      if (res.data?.id) setSelectedCourseId(res.data.id);
      setFeedback({ type: 'ok', text: 'Curso guardado con éxito.' });
      router.refresh();
      if (goToStep2) setMacroStep(2);
    } catch {
      setFeedback({
        type: 'err',
        text: 'Error de conexión al guardar el curso. Intenta de nuevo.',
      });
    } finally {
      setSavingCourse(false);
    }
  }

  async function handleAddModule() {
    if (savingModule || !activeCourse || !newModuleTitle.trim()) return;
    setSavingModule(true);
    setFeedback(null);

    try {
      const nextPos =
        sortedModules.reduce((max, m) => Math.max(max, m.position), 0) + 1;

      const res = await createModuleAction({
        course_id: activeCourse.id,
        title: newModuleTitle.trim(),
        position: nextPos,
      });

      if (!res.ok) {
        setFeedback({ type: 'err', text: res.error });
        return;
      }
      setNewModuleTitle('');
      setFeedback({ type: 'ok', text: 'Módulo añadido.' });
      router.refresh();
    } catch {
      setFeedback({
        type: 'err',
        text: 'Error de conexión al añadir el módulo.',
      });
    } finally {
      setSavingModule(false);
    }
  }

  function startNewLesson() {
    setEditingLessonId(null);
    setLessonTitle('');
    setLessonVideoId('');
    setLessonCanva('');
    setLessonNotion('');
    setLessonExtra('');
    setLessonDesc('');
    setLessonHomework('');
    setLessonSubStep(0);
    setLessonFlowOpen(true);
    setFeedback(null);
  }

  function startEditLesson(lesson: WizardLesson) {
    setEditingLessonId(lesson.id);
    setLessonTitle(lesson.title);
    setLessonVideoId(lesson.bunny_video_id ?? '');
    setLessonCanva(lesson.canva_template_url ?? '');
    setLessonNotion(lesson.notion_template_url ?? '');
    setLessonExtra(lesson.extra_resource_url ?? '');
    setLessonDesc(lesson.description ?? '');
    setLessonHomework(lesson.homework_instructions ?? '');
    setLessonSubStep(0);
    setLessonFlowOpen(true);
    setFeedback(null);
  }

  async function saveLesson() {
    if (savingLesson) return;
    if (!currentModule || !lessonTitle.trim()) {
      setFeedback({ type: 'err', text: 'Escribe el título de la clase.' });
      return;
    }
    setSavingLesson(true);
    setFeedback(null);

    try {
      const pos = editingLessonId
        ? currentModule.lessons.find((l) => l.id === editingLessonId)?.position ?? 1
        : currentModule.lessons.reduce((max, l) => Math.max(max, l.position), 0) + 1;

      const res = await upsertLessonAction({
        id: editingLessonId ?? undefined,
        module_id: currentModule.id,
        title: lessonTitle.trim(),
        description: lessonDesc.trim(),
        bunny_video_id: lessonVideoId,
        canva_template_url: lessonCanva.trim(),
        notion_template_url: lessonNotion.trim(),
        extra_resource_url: lessonExtra.trim(),
        homework_instructions: lessonHomework.trim(),
        position: pos,
        is_published: true,
      });

      if (!res.ok) {
        setFeedback({ type: 'err', text: res.error });
        return;
      }

      setLessonFlowOpen(false);
      setFeedback({ type: 'ok', text: 'Clase guardada correctamente.' });
      router.refresh();
    } catch {
      setFeedback({
        type: 'err',
        text: 'Error de conexión al guardar la clase.',
      });
    } finally {
      setSavingLesson(false);
    }
  }

  async function handleCreateQuiz() {
    if (savingQuiz || !currentModule || !newQuizTitle.trim()) return;
    setSavingQuiz(true);
    setFeedback(null);

    try {
      const res = await createQuizAction({
        module_id: currentModule.id,
        title: newQuizTitle.trim(),
        passing_score: Number(newQuizPassing || 70),
        is_published: true,
      });

      if (!res.ok) {
        setFeedback({ type: 'err', text: res.error });
        return;
      }

      setNewQuizTitle('');
      if (res.data?.id) setSelectedQuizId(res.data.id);
      setFeedback({ type: 'ok', text: 'Evaluación creada.' });
      router.refresh();
    } catch {
      setFeedback({
        type: 'err',
        text: 'Error de conexión al crear la evaluación.',
      });
    } finally {
      setSavingQuiz(false);
    }
  }

  function startNewQuestion() {
    setQType('single_choice');
    setQText('');
    setQOptions(['', '', '']);
    setQSingleCorrect(0);
    setQMultiCorrect([0]);
    setQTrueFalseCorrect(0);
    setQFillAnswers('');
    setQExplanation('');
    setQuestionSubStep(0);
    setQuestionFlowOpen(true);
    setFeedback(null);
  }

  async function saveQuestion() {
    if (savingQuestion || !effectiveQuiz || !qText.trim()) return;
    setSavingQuestion(true);
    setFeedback(null);

    try {
      const nextPos =
        (effectiveQuiz.quiz_questions ?? []).reduce(
          (max, q) => Math.max(max, q.position),
          0
        ) + 1;
      let payload: unknown;

      if (qType === 'single_choice') {
        const mapped = qOptions
          .map((text, oldIdx) => ({ text: text.trim(), oldIdx }))
          .filter((item) => item.text.length > 0);
        const remappedIdx = mapped.findIndex(
          (item) => item.oldIdx === qSingleCorrect
        );
        if (remappedIdx === -1) {
          setFeedback({
            type: 'err',
            text: 'La opción marcada como correcta no puede estar vacía.',
          });
          return;
        }
        payload = {
          quiz_id: effectiveQuiz.id,
          question_type: 'single_choice',
          question_text: qText.trim(),
          options: mapped.map((m) => m.text),
          correct_answer: remappedIdx,
          explanation: qExplanation.trim(),
          position: nextPos,
        };
      } else if (qType === 'multiple_choice') {
        const mapped = qOptions
          .map((text, oldIdx) => ({ text: text.trim(), oldIdx }))
          .filter((item) => item.text.length > 0);
        const remappedIndices = mapped
          .map((item, newIdx) =>
            qMultiCorrect.includes(item.oldIdx) ? newIdx : -1
          )
          .filter((idx) => idx >= 0);
        if (remappedIndices.length === 0) {
          setFeedback({
            type: 'err',
            text: 'Marca al menos una opción con texto como correcta.',
          });
          return;
        }
        payload = {
          quiz_id: effectiveQuiz.id,
          question_type: 'multiple_choice',
          question_text: qText.trim(),
          options: mapped.map((m) => m.text),
          correct_answer: remappedIndices,
          explanation: qExplanation.trim(),
          position: nextPos,
        };
      } else if (qType === 'true_false') {
        payload = {
          quiz_id: effectiveQuiz.id,
          question_type: 'true_false',
          question_text: qText.trim(),
          options: ['Verdadero', 'Falso'],
          correct_answer: qTrueFalseCorrect,
          explanation: qExplanation.trim(),
          position: nextPos,
        };
      } else {
        const accepted = qFillAnswers
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        payload = {
          quiz_id: effectiveQuiz.id,
          question_type: 'fill_blank',
          question_text: qText.trim(),
          options: [],
          correct_answer: accepted,
          explanation: qExplanation.trim(),
          position: nextPos,
        };
      }

      const res = await addQuizQuestionAction(payload);

      if (!res.ok) {
        setFeedback({ type: 'err', text: res.error });
        return;
      }

      setQuestionFlowOpen(false);
      setFeedback({ type: 'ok', text: 'Pregunta añadida a la evaluación.' });
      router.refresh();
    } catch {
      setFeedback({
        type: 'err',
        text: 'Error de conexión al guardar la pregunta.',
      });
    } finally {
      setSavingQuestion(false);
    }
  }

  // =========================================================================
  // VISTA INICIAL: HUB DE CURSOS
  // =========================================================================
  if (mode === 'hub') {
    return (
      <div className={styles.wizardShell}>
        <div className={styles.hubTopRow}>
          <div>
            <span className={ui.panelKicker}>Catálogo activo</span>
            <h2 className={ui.panelTitle}>Tus cursos en ZAGA</h2>
          </div>

          <button
            type="button"
            onClick={openNewCourse}
            className={ui.btnPrimary}
          >
            <Plus size={15} strokeWidth={2.2} />
            Crear nuevo curso
          </button>
        </div>

        {courses.length === 0 ? (
          <div className={ui.panelCard}>
            <span className={styles.cornerTL} aria-hidden="true" />
            <span className={styles.cornerBR} aria-hidden="true" />
            <h3 className={ui.panelTitle} style={{ marginBottom: '0.5rem' }}>
              Aún no hay cursos creados
            </h3>
            <p className={styles.hint} style={{ marginBottom: '1.5rem' }}>
              Inicia tu primer curso paso a paso: precio, portada, módulos,
              clases en video y pruebas interactivas.
            </p>
            <button
              type="button"
              onClick={openNewCourse}
              className={ui.btnPrimary}
            >
              <Plus size={15} strokeWidth={2.2} />
              Crear primer curso
            </button>
          </div>
        ) : (
          <div className={styles.hubGrid}>
            {courses.map((c) => {
              const modCount = c.modules?.length ?? 0;
              const lessonCount = (c.modules ?? []).reduce(
                (acc, m) => acc + (m.lessons?.length ?? 0),
                0
              );

              return (
                <article key={c.id} className={styles.courseTile}>
                  <span className={styles.cornerTL} aria-hidden="true" />
                  <span className={styles.cornerBR} aria-hidden="true" />

                  <div className={styles.tileMedia}>
                    {c.cover_image_url ? (
                      <img src={c.cover_image_url} alt={c.title} />
                    ) : (
                      <span className={styles.tileMediaFallback}>
                        ZAGA STUDIO
                      </span>
                    )}
                  </div>

                  <div className={styles.tileBody}>
                    <h3>{c.title}</h3>
                    <div className={styles.tileMeta}>
                      <span>{modCount} módulos</span>
                      <span>·</span>
                      <span>{lessonCount} clases</span>
                      <span>·</span>
                      <strong>${c.launch_price} USD</strong>
                    </div>

                    <div className={styles.tileActions}>
                      <button
                        type="button"
                        onClick={() => openExistingCourse(c, 1)}
                        className={ui.btnSmGhost}
                      >
                        Editar datos
                      </button>
                      <button
                        type="button"
                        onClick={() => openExistingCourse(c, 3)}
                        className={ui.btnSmNavy}
                      >
                        Clases y pruebas
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VISTA EDITOR CONVERSACIONAL (4 MACRO-PASOS)
  // =========================================================================
  return (
    <div className={styles.wizardShell}>
      <nav className={styles.editorNav} aria-label="Pasos del creador de cursos">
        <button
          type="button"
          onClick={() => setMode('hub')}
          className={styles.backLinkBtn}
        >
          <ArrowLeft size={14} strokeWidth={2.2} />
          Mis cursos
        </button>

        <div className={styles.macroSteps}>
          {[
            { num: 1 as const, code: '01', label: 'Datos' },
            { num: 2 as const, code: '02', label: 'Módulos' },
            { num: 3 as const, code: '03', label: 'Clases' },
            { num: 4 as const, code: '04', label: 'Pruebas' },
          ].map((s) => (
            <button
              key={s.num}
              type="button"
              disabled={
                (s.num > 1 && !activeCourse) ||
                (s.num > 2 && sortedModules.length === 0)
              }
              onClick={() => {
                setMacroStep(s.num);
                setLessonFlowOpen(false);
                setQuestionFlowOpen(false);
                setFeedback(null);
              }}
              className={`${styles.macroPill} ${
                macroStep === s.num ? styles.active : ''
              }`}
            >
              <span>{s.code}</span>
              {s.label}
            </button>
          ))}
        </div>
      </nav>

      <AnimatePresence mode="wait">
        {feedback && (
          <motion.div
            key={`${feedback.type}-${feedback.text}`}
            className={`${ui.alert} ${
              feedback.type === 'ok' ? ui.alertOk : ''
            }`}
            style={{ marginBottom: 0 }}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.24, ease: EASE_ZAGA }}
            role={feedback.type === 'err' ? 'alert' : 'status'}
          >
            {feedback.type === 'ok' ? (
              <CheckCircle2 size={17} strokeWidth={2} />
            ) : (
              <AlertCircle size={17} strokeWidth={2} />
            )}
            <div className={ui.alertBody}>{feedback.text}</div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===================== MACRO-PASO 1: DATOS DEL CURSO ===================== */}
      {macroStep === 1 && (
        <section className={styles.stageCard}>
          <span className={styles.cornerTL} aria-hidden="true" />
          <span className={styles.cornerBR} aria-hidden="true" />

          <motion.div
            key={`course-field-${fieldIndex}`}
            className={styles.stageInner}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: EASE_ZAGA }}
          >
            <span className={styles.eyebrow}>
              Paso 01 · Campo {fieldIndex + 1} de {COURSE_TOTAL_FIELDS}
            </span>

            {fieldIndex === 0 && (
              <>
                <h2 className={styles.prompt}>¿Cómo se llamará este curso?</h2>
                <p className={styles.hint}>
                  Usa un nombre claro y directo. Será el título principal en la
                  página de venta y el aula.
                </p>
                <div className={styles.underlineField}>
                  <input
                    autoFocus
                    className={styles.zenInput}
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (!activeCourse) setSlug(slugify(e.target.value));
                    }}
                    onKeyDown={handleCourseFieldEnter}
                    placeholder="Ej. Gestión de redes sociales con IA"
                  />
                </div>
              </>
            )}

            {fieldIndex === 1 && (
              <>
                <h2 className={styles.prompt}>URL amigable del curso</h2>
                <p className={styles.hint}>
                  Se genera automáticamente desde el título, pero puedes
                  ajustarla si lo prefieres.
                </p>
                <div className={styles.underlineField}>
                  <input
                    autoFocus
                    className={styles.zenInput}
                    value={slug}
                    onChange={(e) => setSlug(sanitizeSlugTyping(e.target.value))}
                    onBlur={() => setSlug((prev) => slugify(prev))}
                    onKeyDown={handleCourseFieldEnter}
                    placeholder="gestion-redes-sociales-ia"
                  />
                </div>
              </>
            )}

            {fieldIndex === 2 && (
              <>
                <h2 className={styles.prompt}>Imagen de portada</h2>
                <p className={styles.hint}>
                  Esta portada se mostrará en el catálogo de cursos y en la
                  vista de alumnos.
                </p>
                <CloudinaryImageUploader
                  value={coverUrl}
                  onChange={setCoverUrl}
                />
              </>
            )}

            {fieldIndex === 3 && (
              <>
                <h2 className={styles.prompt}>Promesa o subtítulo breve</h2>
                <p className={styles.hint}>
                  Una frase corta que resuma el formato y el beneficio
                  principal.
                </p>
                <div className={styles.underlineField}>
                  <input
                    autoFocus
                    className={styles.zenInput}
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    onKeyDown={handleCourseFieldEnter}
                    placeholder="100% grabado, a tu ritmo y con acceso de por vida"
                  />
                </div>
              </>
            )}

            {fieldIndex === 4 && (
              <>
                <h2 className={styles.prompt}>Descripción del curso</h2>
                <p className={styles.hint}>
                  Cuenta qué logrará el alumno al completar los módulos.
                </p>
                <div className={styles.underlineField}>
                  <textarea
                    autoFocus
                    className={styles.zenTextarea}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Aprende a planificar, redactar, diseñar y medir redes sociales..."
                  />
                </div>
              </>
            )}

            {fieldIndex === 5 && (
              <>
                <h2 className={styles.prompt}>Define la inversión (USD)</h2>
                <p className={styles.hint}>
                  El precio regular aparecerá tachado mientras la oferta de
                  lanzamiento esté activa.
                </p>
                <div className={styles.dualGrid}>
                  <div>
                    <span className={styles.dualLabel}>Precio regular</span>
                    <div className={styles.underlineField}>
                      <input
                        autoFocus
                        type="number"
                        step="0.01"
                        className={styles.zenInput}
                        value={regularPrice}
                        onChange={(e) => setRegularPrice(e.target.value)}
                        onKeyDown={handleCourseFieldEnter}
                      />
                    </div>
                  </div>
                  <div>
                    <span className={styles.dualLabel}>
                      Precio de lanzamiento
                    </span>
                    <div className={styles.underlineField}>
                      <input
                        type="number"
                        step="0.01"
                        className={styles.zenInput}
                        value={launchPrice}
                        onChange={(e) => setLaunchPrice(e.target.value)}
                        onKeyDown={handleCourseFieldEnter}
                      />
                    </div>
                  </div>
                </div>
              </>
            )}

            {fieldIndex === 6 && (
              <>
                <h2 className={styles.prompt}>Fecha límite y cupos</h2>
                <p className={styles.hint}>
                  Ambos campos son opcionales. La fecha activa el contador
                  regresivo en la página de venta.
                </p>
                <div className={styles.dualGrid}>
                  <div>
                    <span className={styles.dualLabel}>
                      Límite oferta lanzamiento
                    </span>
                    <div className={styles.underlineField}>
                      <input
                        type="datetime-local"
                        className={`${styles.zenInput} ${styles.zenInputMd}`}
                        value={launchDeadline}
                        onChange={(e) => setLaunchDeadline(e.target.value)}
                      />
                    </div>
                  </div>
                  <div>
                    <span className={styles.dualLabel}>Cupos máximos</span>
                    <div className={styles.underlineField}>
                      <input
                        type="number"
                        className={styles.zenInput}
                        value={maxSpots}
                        onChange={(e) => setMaxSpots(e.target.value)}
                        placeholder="Ilimitado"
                      />
                    </div>
                  </div>
                </div>
              </>
            )}

            <div className={styles.stageControls}>
              <div className={styles.arrowGroup}>
                {fieldIndex > 0 && (
                  <button
                    type="button"
                    onClick={() => setFieldIndex((prev) => prev - 1)}
                    className={ui.btnGhost}
                  >
                    <ArrowLeft size={15} strokeWidth={2.2} />
                    Anterior
                  </button>
                )}

                {fieldIndex < COURSE_TOTAL_FIELDS - 1 && (
                  <button
                    type="button"
                    disabled={fieldIndex === 0 && !title.trim()}
                    onClick={() => {
                      if (fieldIndex === 0 && !slug.trim()) {
                        setSlug(slugify(title));
                      }
                      setFieldIndex((prev) => prev + 1);
                    }}
                    className={ui.btnNavy}
                  >
                    Siguiente
                    <ArrowRight size={15} strokeWidth={2.2} />
                  </button>
                )}
              </div>

              {fieldIndex < COURSE_TOTAL_FIELDS - 1 &&
                fieldIndex !== 2 &&
                fieldIndex !== 4 && (
                  <span className={styles.enterHint}>
                    Pulsa Enter para continuar
                  </span>
                )}
            </div>
          </motion.div>

          <div className={styles.editorBottom}>
            <div className={styles.progressDots} aria-label="Campos del paso 1">
              {Array.from({ length: COURSE_TOTAL_FIELDS }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setFieldIndex(idx)}
                  aria-label={`Ir al campo ${idx + 1}`}
                  className={`${styles.dotBtn} ${
                    idx === fieldIndex
                      ? styles.active
                      : idx < fieldIndex
                        ? styles.done
                        : ''
                  }`}
                />
              ))}
            </div>

            <div className={styles.saveActions}>
              <button
                type="button"
                disabled={savingCourse || !title.trim()}
                onClick={() => saveCourse(false)}
                className={ui.btnGhost}
              >
                {savingCourse ? 'Guardando...' : 'Solo guardar'}
              </button>
              <button
                type="button"
                disabled={savingCourse || !title.trim()}
                onClick={() => saveCourse(true)}
                className={ui.btnPrimary}
              >
                Guardar y pasar al paso 2
                <ArrowRight size={15} strokeWidth={2.2} />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ===================== MACRO-PASO 2: MÓDULOS ===================== */}
      {macroStep === 2 && !activeCourse && (
        <section className={styles.stageCard}>
          <div className={styles.stageInner}>
            <span className={styles.eyebrow}>Paso 02 · Estructura</span>
            <p className={styles.hint}>Cargando curso recién creado...</p>
          </div>
        </section>
      )}
      {macroStep === 2 && activeCourse && (
        <section className={styles.stageCard}>
          <span className={styles.cornerTL} aria-hidden="true" />
          <span className={styles.cornerBR} aria-hidden="true" />

          <motion.div
            key="macro-step-2"
            className={styles.stageInner}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: EASE_ZAGA }}
          >
            <span className={styles.eyebrow}>Paso 02 · Estructura</span>
            <h2 className={styles.prompt}>Agrega los módulos del curso</h2>
            <p className={styles.hint}>
              Escribe el nombre de un módulo y pulsa Enter para añadirlo al
              instante.
            </p>

            <div className={styles.inlineAddRow}>
              <div
                className={`${styles.underlineField} ${styles.inlineAddGrow}`}
              >
                <input
                  autoFocus
                  className={`${styles.zenInput} ${styles.zenInputMd}`}
                  value={newModuleTitle}
                  onChange={(e) => setNewModuleTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddModule();
                    }
                  }}
                  placeholder="Ej. Fundamentos: estrategia y audiencia"
                />
              </div>
              <button
                type="button"
                disabled={savingModule || !newModuleTitle.trim()}
                onClick={handleAddModule}
                className={ui.btnNavy}
              >
                <Plus size={15} strokeWidth={2.2} />
                Añadir
              </button>
            </div>

            {sortedModules.length > 0 && (
              <div className={styles.itemsList}>
                {sortedModules.map((mod) => (
                  <div key={mod.id} className={styles.itemRow}>
                    <div>
                      <strong>
                        {String(mod.position).padStart(2, '0')}. {mod.title}
                      </strong>
                      <small>
                        {mod.lessons?.length ?? 0} clases ·{' '}
                        {mod.quizzes?.length ?? 0} pruebas
                      </small>
                    </div>
                    <button
                      type="button"
                      className={`${styles.iconBtn} ${styles.iconBtnDanger}`}
                      onClick={async () => {
                        if (!confirm('¿Eliminar este módulo y sus videos?'))
                          return;
                        await deleteModuleAction(mod.id);
                        router.refresh();
                      }}
                      aria-label={`Eliminar módulo ${mod.title}`}
                    >
                      <Trash2 size={14} strokeWidth={2} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </motion.div>

          <div className={styles.editorBottom}>
            <button
              type="button"
              onClick={() => setMacroStep(1)}
              className={styles.backLinkBtn}
            >
              <ArrowLeft size={14} strokeWidth={2.2} />
              Volver al paso 1
            </button>
            <button
              type="button"
              disabled={sortedModules.length === 0}
              onClick={() => setMacroStep(3)}
              className={ui.btnPrimary}
            >
              Continuar a Clases
              <ArrowRight size={15} strokeWidth={2.2} />
            </button>
          </div>
        </section>
      )}

      {/* ===================== MACRO-PASO 3: CLASES ===================== */}
      {macroStep === 3 && activeCourse && (
        <section className={styles.stageCard}>
          <span className={styles.cornerTL} aria-hidden="true" />
          <span className={styles.cornerBR} aria-hidden="true" />

          <div className={styles.stageInner}>
            <span className={styles.eyebrow}>Paso 03 · Contenido en video</span>

            {!lessonFlowOpen ? (
              <>
                <h2 className={styles.prompt}>Clases por módulo</h2>
                <div className={styles.pillTabs}>
                  {sortedModules.map((mod) => (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => setActiveModuleId(mod.id)}
                      className={`${styles.pillTab} ${
                        effectiveModuleId === mod.id ? styles.active : ''
                      }`}
                    >
                      M{mod.position}. {mod.title}
                    </button>
                  ))}
                </div>

                {currentModule && (
                  <>
                    {(currentModule.lessons ?? []).length > 0 && (
                      <div className={styles.itemsList}>
                        {[...(currentModule.lessons ?? [])]
                          .sort((a, b) => a.position - b.position)
                          .map((lesson) => (
                            <div key={lesson.id} className={styles.itemRow}>
                              <div>
                                <strong>
                                  {String(lesson.position).padStart(2, '0')}.{' '}
                                  {lesson.title}
                                </strong>
                                <small>
                                  {lesson.bunny_video_id
                                    ? 'Video listo'
                                    : 'Sin video'}
                                  {lesson.canva_template_url ? ' · Canva' : ''}
                                  {lesson.notion_template_url
                                    ? ' · Notion'
                                    : ''}
                                </small>
                              </div>
                              <div className={styles.rowActions}>
                                <button
                                  type="button"
                                  className={styles.iconBtn}
                                  onClick={() => startEditLesson(lesson)}
                                  aria-label={`Editar clase ${lesson.title}`}
                                >
                                  <Edit3 size={14} strokeWidth={2} />
                                </button>
                                <button
                                  type="button"
                                  className={`${styles.iconBtn} ${styles.iconBtnDanger}`}
                                  onClick={async () => {
                                    if (
                                      !confirm(
                                        '¿Eliminar esta clase y su video?'
                                      )
                                    )
                                      return;
                                    await deleteLessonAction(lesson.id);
                                    router.refresh();
                                  }}
                                  aria-label={`Eliminar clase ${lesson.title}`}
                                >
                                  <Trash2 size={14} strokeWidth={2} />
                                </button>
                              </div>
                            </div>
                          ))}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={startNewLesson}
                      className={ui.btnNavy}
                    >
                      <Plus size={15} strokeWidth={2.2} />
                      Agregar clase a Módulo {currentModule.position}
                    </button>
                  </>
                )}
              </>
            ) : (
              <motion.div
                key={`lesson-sub-${lessonSubStep}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, ease: EASE_ZAGA }}
              >
                <div style={{ marginBottom: '1rem' }}>
                  <button
                    type="button"
                    className={styles.backLinkBtn}
                    onClick={() => setLessonFlowOpen(false)}
                  >
                    <ArrowLeft size={14} strokeWidth={2.2} />
                    Cancelar y volver a lista
                  </button>
                </div>

                {lessonSubStep === 0 && (
                  <>
                    <h2 className={styles.prompt}>Título de la clase</h2>
                    <p className={styles.hint}>
                      Se usará también para nombrar automáticamente el video en
                      Bunny Stream.
                    </p>
                    <div className={styles.underlineField}>
                      <input
                        autoFocus
                        className={styles.zenInput}
                        value={lessonTitle}
                        onChange={(e) => setLessonTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && lessonTitle.trim()) {
                            e.preventDefault();
                            setLessonSubStep(1);
                          }
                        }}
                        placeholder="Ej. Cómo definir tu cliente ideal con IA"
                      />
                    </div>
                  </>
                )}

                {lessonSubStep === 1 && (
                  <>
                    <h2 className={styles.prompt}>
                      Sube el video de «{lessonTitle}»
                    </h2>
                    <p className={styles.hint}>
                      Si decides reemplazarlo después, el archivo anterior se
                      eliminará automáticamente.
                    </p>
                    <BunnyVideoUploader
                      key={editingLessonId ?? lessonTitle}
                      lessonTitle={lessonTitle}
                      currentVideoId={lessonVideoId}
                      onUploaded={setLessonVideoId}
                    />
                  </>
                )}

                {lessonSubStep === 2 && (
                  <>
                    <h2 className={styles.prompt}>
                      Plantillas y recursos (opcional)
                    </h2>
                    <p className={styles.hint}>
                      Pega enlaces de Canva, Notion o algún material
                      complementario.
                    </p>
                    <div className={styles.fieldStack}>
                      <div className={styles.underlineField}>
                        <input
                          className={`${styles.zenInput} ${styles.zenInputMd}`}
                          type="url"
                          value={lessonCanva}
                          onChange={(e) => setLessonCanva(e.target.value)}
                          placeholder="Enlace plantilla Canva (https://...)"
                        />
                      </div>
                      <div className={styles.underlineField}>
                        <input
                          className={`${styles.zenInput} ${styles.zenInputMd}`}
                          type="url"
                          value={lessonNotion}
                          onChange={(e) => setLessonNotion(e.target.value)}
                          placeholder="Enlace plantilla Notion (https://...)"
                        />
                      </div>
                      <div className={styles.underlineField}>
                        <input
                          className={`${styles.zenInput} ${styles.zenInputMd}`}
                          type="url"
                          value={lessonExtra}
                          onChange={(e) => setLessonExtra(e.target.value)}
                          placeholder="Otro recurso descargable (opcional)"
                        />
                      </div>
                    </div>
                  </>
                )}

                {lessonSubStep === 3 && (
                  <>
                    <h2 className={styles.prompt}>Notas y tarea práctica</h2>
                    <p className={styles.hint}>
                      Explica qué debe aplicar el alumno al terminar esta clase.
                    </p>
                    <div className={styles.fieldStack}>
                      <div className={styles.underlineField}>
                        <textarea
                          className={styles.zenTextarea}
                          value={lessonDesc}
                          onChange={(e) => setLessonDesc(e.target.value)}
                          placeholder="Resumen o notas de la clase (opcional)..."
                        />
                      </div>
                      <div className={styles.underlineField}>
                        <textarea
                          className={styles.zenTextarea}
                          value={lessonHomework}
                          onChange={(e) => setLessonHomework(e.target.value)}
                          placeholder="Consigna de la tarea práctica (opcional)..."
                        />
                      </div>
                    </div>
                  </>
                )}

                <div className={styles.stageControls}>
                  <div className={styles.arrowGroup}>
                    {lessonSubStep > 0 && (
                      <button
                        type="button"
                        className={ui.btnGhost}
                        onClick={() =>
                          setLessonSubStep(
                            (prev) => (prev - 1) as 0 | 1 | 2 | 3
                          )
                        }
                      >
                        <ArrowLeft size={15} strokeWidth={2.2} />
                        Anterior
                      </button>
                    )}

                    {lessonSubStep < 3 ? (
                      <button
                        type="button"
                        disabled={lessonSubStep === 0 && !lessonTitle.trim()}
                        className={ui.btnNavy}
                        onClick={() =>
                          setLessonSubStep(
                            (prev) => (prev + 1) as 0 | 1 | 2 | 3
                          )
                        }
                      >
                        Siguiente
                        <ArrowRight size={15} strokeWidth={2.2} />
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={savingLesson}
                        onClick={saveLesson}
                        className={ui.btnPrimary}
                      >
                        {savingLesson ? 'Guardando...' : 'Guardar clase'}
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </div>

          <div className={styles.editorBottom}>
            <button
              type="button"
              onClick={() => setMacroStep(2)}
              className={styles.backLinkBtn}
            >
              <ArrowLeft size={14} strokeWidth={2.2} />
              Volver a Módulos
            </button>
            <button
              type="button"
              onClick={() => setMacroStep(4)}
              className={ui.btnPrimary}
            >
              Continuar a Pruebas
              <ArrowRight size={15} strokeWidth={2.2} />
            </button>
          </div>
        </section>
      )}

      {/* ===================== MACRO-PASO 4: PRUEBAS ===================== */}
      {macroStep === 4 && activeCourse && (
        <section className={styles.stageCard}>
          <span className={styles.cornerTL} aria-hidden="true" />
          <span className={styles.cornerBR} aria-hidden="true" />

          <div className={styles.stageInner}>
            <span className={styles.eyebrow}>
              Paso 04 · Evaluaciones interactivas
            </span>

            {!questionFlowOpen ? (
              <>
                <h2 className={styles.prompt}>Pruebas por módulo</h2>
                <div className={styles.pillTabs}>
                  {sortedModules.map((mod) => (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => {
                        setActiveModuleId(mod.id);
                        setSelectedQuizId('');
                      }}
                      className={`${styles.pillTab} ${
                        effectiveModuleId === mod.id ? styles.active : ''
                      }`}
                    >
                      M{mod.position}. {mod.title}
                    </button>
                  ))}
                </div>

                {currentModule && (
                  <>
                    <div
                      className={styles.inlineAddRow}
                      style={{ marginBottom: '1.5rem' }}
                    >
                      <div
                        className={`${styles.underlineField} ${styles.inlineAddGrow}`}
                      >
                        <input
                          className={`${styles.zenInput} ${styles.zenInputMd}`}
                          value={newQuizTitle}
                          onChange={(e) => setNewQuizTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleCreateQuiz();
                            }
                          }}
                          placeholder="Nombre de nueva prueba..."
                        />
                      </div>

                      <div
                        className={`${styles.underlineField} ${styles.inlineScoreInput}`}
                      >
                        <input
                          type="number"
                          min={1}
                          max={100}
                          className={`${styles.zenInput} ${styles.zenInputMd}`}
                          value={newQuizPassing}
                          onChange={(e) => setNewQuizPassing(e.target.value)}
                          title="Nota mínima %"
                          aria-label="Nota mínima porcentual"
                        />
                      </div>

                      <button
                        type="button"
                        disabled={!newQuizTitle.trim()}
                        onClick={handleCreateQuiz}
                        className={ui.btnGhost}
                      >
                        <Plus size={15} strokeWidth={2.2} />
                        Crear prueba
                      </button>
                    </div>

                    {moduleQuizzes.length > 0 && (
                      <div className={styles.pillTabs}>
                        {moduleQuizzes.map((qz) => (
                          <button
                            key={qz.id}
                            type="button"
                            onClick={() => setSelectedQuizId(qz.id)}
                            className={`${styles.pillTab} ${
                              effectiveQuiz?.id === qz.id ? styles.active : ''
                            }`}
                          >
                            {qz.title} ({qz.passing_score}%)
                          </button>
                        ))}
                      </div>
                    )}

                    {effectiveQuiz && (
                      <>
                        {(effectiveQuiz.quiz_questions ?? []).length > 0 && (
                          <div className={styles.itemsList}>
                            {[...(effectiveQuiz.quiz_questions ?? [])]
                              .sort((a, b) => a.position - b.position)
                              .map((q, idx) => (
                                <div key={q.id} className={styles.itemRow}>
                                  <div>
                                    <span className={styles.itemTag}>
                                      {
                                        QUESTION_TYPES.find(
                                          (t) => t.id === q.question_type
                                        )?.label
                                      }
                                    </span>
                                    <strong>
                                      {idx + 1}. {q.question_text}
                                    </strong>
                                  </div>
                                  <button
                                    type="button"
                                    className={`${styles.iconBtn} ${styles.iconBtnDanger}`}
                                    onClick={async () => {
                                      await deleteQuizQuestionAction(q.id);
                                      router.refresh();
                                    }}
                                    aria-label="Eliminar pregunta"
                                  >
                                    <Trash2 size={14} strokeWidth={2} />
                                  </button>
                                </div>
                              ))}
                          </div>
                        )}

                        <div className={styles.arrowGroup}>
                          <button
                            type="button"
                            onClick={startNewQuestion}
                            className={ui.btnNavy}
                          >
                            <Plus size={15} strokeWidth={2.2} />
                            Añadir pregunta
                          </button>
                          <button
                            type="button"
                            className={ui.btnGhost}
                            onClick={async () => {
                              if (!confirm('¿Eliminar esta prueba completa?'))
                                return;
                              await deleteQuizAction(effectiveQuiz.id);
                              setSelectedQuizId('');
                              router.refresh();
                            }}
                          >
                            Eliminar prueba
                          </button>
                        </div>
                      </>
                    )}
                  </>
                )}
              </>
            ) : (
              <motion.div
                key={`q-sub-${questionSubStep}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, ease: EASE_ZAGA }}
              >
                <div style={{ marginBottom: '1rem' }}>
                  <button
                    type="button"
                    className={styles.backLinkBtn}
                    onClick={() => setQuestionFlowOpen(false)}
                  >
                    <ArrowLeft size={14} strokeWidth={2.2} />
                    Volver a la prueba
                  </button>
                </div>

                {questionSubStep === 0 && (
                  <>
                    <h2 className={styles.prompt}>
                      ¿Qué tipo de pregunta quieres crear?
                    </h2>
                    <div className={styles.choiceGrid}>
                      {QUESTION_TYPES.map(({ id, label, desc, Icon }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            setQType(id);
                            setQuestionSubStep(1);
                          }}
                          className={`${styles.choiceBtn} ${
                            qType === id ? styles.active : ''
                          }`}
                        >
                          <strong>
                            <Icon size={16} strokeWidth={2} />
                            {label}
                          </strong>
                          <small>{desc}</small>
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {questionSubStep === 1 && (
                  <>
                    <h2 className={styles.prompt}>
                      {qType === 'fill_blank'
                        ? 'Escribe la frase con espacio (___)'
                        : 'Escribe el enunciado de la pregunta'}
                    </h2>
                    <p className={styles.hint}>
                      {qType === 'fill_blank'
                        ? 'Ejemplo: En ZAGA planificamos el calendario editorial dentro de ___.'
                        : 'Sé claro y directo para que el alumno responda sin ambigüedades.'}
                    </p>
                    <div className={styles.underlineField}>
                      <input
                        autoFocus
                        className={styles.zenInput}
                        value={qText}
                        onChange={(e) => setQText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && qText.trim()) {
                            e.preventDefault();
                            setQuestionSubStep(2);
                          }
                        }}
                        placeholder="Escribe aquí..."
                      />
                    </div>
                  </>
                )}

                {questionSubStep === 2 && (
                  <>
                    <h2 className={styles.prompt}>
                      Define la respuesta correcta
                    </h2>

                    {(qType === 'single_choice' ||
                      qType === 'multiple_choice') && (
                      <div>
                        <p className={styles.hint}>
                          {qType === 'single_choice'
                            ? 'Escribe las opciones y marca la única correcta.'
                            : 'Escribe las opciones y marca todas las correctas.'}
                        </p>
                        {qOptions.map((opt, idx) => (
                          <div key={idx} className={styles.optionEditorRow}>
                            {qType === 'single_choice' ? (
                              <input
                                type="radio"
                                name="zen-single-ans"
                                checked={qSingleCorrect === idx}
                                onChange={() => setQSingleCorrect(idx)}
                              />
                            ) : (
                              <input
                                type="checkbox"
                                checked={qMultiCorrect.includes(idx)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setQMultiCorrect([...qMultiCorrect, idx]);
                                  } else {
                                    setQMultiCorrect(
                                      qMultiCorrect.filter((i) => i !== idx)
                                    );
                                  }
                                }}
                              />
                            )}
                            <div className={styles.underlineField}>
                              <input
                                className={`${styles.zenInput} ${styles.zenInputMd}`}
                                value={opt}
                                onChange={(e) => {
                                  const next = [...qOptions];
                                  next[idx] = e.target.value;
                                  setQOptions(next);
                                }}
                                placeholder={`Opción ${idx + 1}`}
                              />
                            </div>
                            {qOptions.length > 2 && (
                              <button
                                type="button"
                                className={`${styles.iconBtn} ${styles.iconBtnDanger}`}
                                onClick={() => {
                                  setQOptions(
                                    qOptions.filter((_, i) => i !== idx)
                                  );
                                  setQSingleCorrect((prev) =>
                                    prev === idx
                                      ? 0
                                      : prev > idx
                                        ? prev - 1
                                        : prev
                                  );
                                  setQMultiCorrect((prev) =>
                                    prev
                                      .filter((i) => i !== idx)
                                      .map((i) => (i > idx ? i - 1 : i))
                                  );
                                }}
                                aria-label={`Eliminar opción ${idx + 1}`}
                              >
                                <Trash2 size={14} strokeWidth={2} />
                              </button>
                            )}
                          </div>
                        ))}
                        {qOptions.length < 6 && (
                          <button
                            type="button"
                            className={ui.btnSmGhost}
                            style={{ marginTop: '0.5rem' }}
                            onClick={() => setQOptions([...qOptions, ''])}
                          >
                            <Plus size={13} strokeWidth={2.2} />
                            Otra opción
                          </button>
                        )}
                      </div>
                    )}

                    {qType === 'true_false' && (
                      <div className={styles.choiceGrid}>
                        <button
                          type="button"
                          onClick={() => setQTrueFalseCorrect(0)}
                          className={`${styles.choiceBtn} ${
                            qTrueFalseCorrect === 0 ? styles.active : ''
                          }`}
                        >
                          <strong>Verdadero</strong>
                        </button>
                        <button
                          type="button"
                          onClick={() => setQTrueFalseCorrect(1)}
                          className={`${styles.choiceBtn} ${
                            qTrueFalseCorrect === 1 ? styles.active : ''
                          }`}
                        >
                          <strong>Falso</strong>
                        </button>
                      </div>
                    )}

                    {qType === 'fill_blank' && (
                      <>
                        <p className={styles.hint}>
                          Separa respuestas válidas o sinónimos con coma (ignora
                          mayúsculas y tildes).
                        </p>
                        <div className={styles.underlineField}>
                          <input
                            autoFocus
                            className={styles.zenInput}
                            value={qFillAnswers}
                            onChange={(e) => setQFillAnswers(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && qFillAnswers.trim()) {
                                e.preventDefault();
                                setQuestionSubStep(3);
                              }
                            }}
                            placeholder="Ej. Notion, notion.so"
                          />
                        </div>
                      </>
                    )}
                  </>
                )}

                {questionSubStep === 3 && (
                  <>
                    <h2 className={styles.prompt}>
                      Retroalimentación (opcional)
                    </h2>
                    <p className={styles.hint}>
                      Un breve mensaje que el alumno verá al recibir su
                      calificación.
                    </p>
                    <div className={styles.underlineField}>
                      <input
                        autoFocus
                        className={styles.zenInput}
                        value={qExplanation}
                        onChange={(e) => setQExplanation(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            saveQuestion();
                          }
                        }}
                        placeholder="Ej. Exacto, Notion centraliza el calendario editorial."
                      />
                    </div>
                  </>
                )}

                <div className={styles.stageControls}>
                  <div className={styles.arrowGroup}>
                    {questionSubStep > 0 && (
                      <button
                        type="button"
                        className={ui.btnGhost}
                        onClick={() =>
                          setQuestionSubStep(
                            (prev) => (prev - 1) as 0 | 1 | 2 | 3
                          )
                        }
                      >
                        <ArrowLeft size={15} strokeWidth={2.2} />
                        Anterior
                      </button>
                    )}

                    {questionSubStep > 0 && questionSubStep < 3 && (
                      <button
                        type="button"
                        disabled={
                          (questionSubStep === 1 && !qText.trim()) ||
                          (questionSubStep === 2 &&
                            (((qType === 'single_choice' ||
                              qType === 'multiple_choice') &&
                              qOptions.filter((o) => o.trim().length > 0)
                                .length < 2) ||
                              (qType === 'fill_blank' && !qFillAnswers.trim())))
                        }
                        className={ui.btnNavy}
                        onClick={() =>
                          setQuestionSubStep(
                            (prev) => (prev + 1) as 0 | 1 | 2 | 3
                          )
                        }
                      >
                        Siguiente
                        <ArrowRight size={15} strokeWidth={2.2} />
                      </button>
                    )}

                    {questionSubStep === 3 && (
                      <button
                        type="button"
                        disabled={savingQuestion}
                        onClick={saveQuestion}
                        className={ui.btnPrimary}
                      >
                        {savingQuestion ? 'Guardando...' : 'Guardar pregunta'}
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </div>

          <div className={styles.editorBottom}>
            <button
              type="button"
              onClick={() => setMacroStep(3)}
              className={styles.backLinkBtn}
            >
              <ArrowLeft size={14} strokeWidth={2.2} />
              Volver a Clases
            </button>
            <a
              href={`/curso/aula/${activeCourse.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className={ui.btnPrimary}
            >
              Previsualizar en el Aula
              <ExternalLink size={14} strokeWidth={2.2} />
            </a>
          </div>
        </section>
      )}
    </div>
  );
}