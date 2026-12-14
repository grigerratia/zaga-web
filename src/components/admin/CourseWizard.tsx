'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  CircleDot,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Plus,
  TextCursorInput,
  ToggleLeft,
  Trash2,
} from 'lucide-react';
import {
  createModuleAction,
  createQuizAction,
  deleteCourseAction,
  deleteLessonAction,
  deleteModuleAction,
  deleteQuizAction,
  deleteQuizQuestionAction,
  duplicateQuizQuestionAction,
  reorderLessonsAction,
  reorderModulesAction,
  reorderQuizQuestionsAction,
  toggleCoursePublishedAction,
  updateModuleAction,
  updateQuizAction,
  upsertCourseAction,
  upsertLessonAction,
  upsertQuizQuestionAction,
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
  description?: string | null;
  passing_score: number;
  is_published?: boolean;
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
  is_published?: boolean;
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
  Icon: typeof CircleDot;
}> = [
  { id: 'single_choice', label: 'Selección simple', Icon: CircleDot },
  { id: 'multiple_choice', label: 'Selección múltiple', Icon: CheckSquare },
  { id: 'true_false', label: 'Verdadero / Falso', Icon: ToggleLeft },
  { id: 'fill_blank', label: 'Autocompletado', Icon: TextCursorInput },
];

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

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

function swapItems<T>(arr: T[], idxA: number, idxB: number): T[] {
  const next = [...arr];
  const temp = next[idxA];
  next[idxA] = next[idxB];
  next[idxB] = temp;
  return next;
}

function summarizeCorrectAnswer(q: WizardQuestion): string {
  if (q.question_type === 'single_choice') {
    const idx = typeof q.correct_answer === 'number' ? q.correct_answer : 0;
    return `Correcta: ${OPTION_LETTERS[idx] ?? idx + 1}`;
  }
  if (q.question_type === 'multiple_choice') {
    const indices = Array.isArray(q.correct_answer)
      ? (q.correct_answer as number[])
      : [];
    return `Correctas: ${indices.map((i) => OPTION_LETTERS[i] ?? i + 1).join(', ')}`;
  }
  if (q.question_type === 'true_false') {
    return Number(q.correct_answer) === 0 ? 'Correcta: Verdadero' : 'Correcta: Falso';
  }
  const words = Array.isArray(q.correct_answer)
    ? (q.correct_answer as string[]).join(', ')
    : '';
  return words ? `Acepta: ${words}` : 'Autocompletado';
}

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

  // ---------------- PASO 1: DATOS DEL CURSO (1 VISTA) ----------------
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [regularPrice, setRegularPrice] = useState('147');
  const [launchPrice, setLaunchPrice] = useState('97');
  const [launchDeadline, setLaunchDeadline] = useState('');
  const [maxSpots, setMaxSpots] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [savingCourse, setSavingCourse] = useState(false);

  // ---------------- PASO 2: MÓDULOS ----------------
  const [newModuleTitle, setNewModuleTitle] = useState('');
  const [savingModule, setSavingModule] = useState(false);
  const [editingModuleId, setEditingModuleId] = useState<string | null>(null);
  const [editingModuleTitle, setEditingModuleTitle] = useState('');

  // ---------------- PASO 3: CLASES (1 VISTA) ----------------
  const [activeModuleId, setActiveModuleId] = useState('');
  const effectiveModuleId =
    sortedModules.find((m) => m.id === activeModuleId)?.id ??
    sortedModules[0]?.id ??
    '';
  const currentModule =
    sortedModules.find((m) => m.id === effectiveModuleId) ?? null;
  const sortedLessons = useMemo(
    () =>
      [...(currentModule?.lessons ?? [])].sort((a, b) => a.position - b.position),
    [currentModule]
  );

  const [lessonFlowOpen, setLessonFlowOpen] = useState(false);
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonVideoId, setLessonVideoId] = useState('');
  const [lessonCanva, setLessonCanva] = useState('');
  const [lessonNotion, setLessonNotion] = useState('');
  const [lessonExtra, setLessonExtra] = useState('');
  const [lessonDesc, setLessonDesc] = useState('');
  const [lessonHomework, setLessonHomework] = useState('');
  const [showLessonResources, setShowLessonResources] = useState(false);
  const [showLessonNotes, setShowLessonNotes] = useState(false);
  const [savingLesson, setSavingLesson] = useState(false);

  // ---------------- PASO 4: PRUEBAS ENRIQUECIDAS ----------------
  const [newQuizTitle, setNewQuizTitle] = useState('');
  const [newQuizPassing, setNewQuizPassing] = useState('70');
  const [savingQuiz, setSavingQuiz] = useState(false);
  const [selectedQuizId, setSelectedQuizId] = useState('');

  const moduleQuizzes = useMemo(() => currentModule?.quizzes ?? [], [currentModule]);
  const effectiveQuiz =
    moduleQuizzes.find((q) => q.id === selectedQuizId) ??
    moduleQuizzes[0] ??
    null;

  const [quizDraftForId, setQuizDraftForId] = useState<string>('');
  const [editQuizTitle, setEditQuizTitle] = useState('');
  const [editQuizDesc, setEditQuizDesc] = useState('');
  const [editQuizPassing, setEditQuizPassing] = useState('70');
  const [savingQuizSettings, setSavingQuizSettings] = useState(false);

  const [questionFlowOpen, setQuestionFlowOpen] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [qType, setQType] = useState<QuestionType>('single_choice');
  const [qText, setQText] = useState('');
  const [qOptions, setQOptions] = useState<string[]>(['', '', '']);
  const [qSingleCorrect, setQSingleCorrect] = useState<number>(0);
  const [qMultiCorrect, setQMultiCorrect] = useState<number[]>([0]);
  const [qTrueFalseCorrect, setQTrueFalseCorrect] = useState<0 | 1>(0);
  const [qFillAnswers, setQFillAnswers] = useState('');
  const [qExplanation, setQExplanation] = useState('');
  const [savingQuestion, setSavingQuestion] = useState(false);

  function syncQuizDraft(quiz: WizardQuiz | null) {
    if (!quiz) {
      setQuizDraftForId('');
      setEditQuizTitle('');
      setEditQuizDesc('');
      setEditQuizPassing('70');
      return;
    }
    setQuizDraftForId(quiz.id);
    setEditQuizTitle(quiz.title);
    setEditQuizDesc(quiz.description ?? '');
    setEditQuizPassing(String(quiz.passing_score));
  }

  if (effectiveQuiz && quizDraftForId !== effectiveQuiz.id) {
    syncQuizDraft(effectiveQuiz);
  }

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
    setIsPublished(true);
    setActiveModuleId('');
    setSelectedQuizId('');
    setNewModuleTitle('');
    setNewQuizTitle('');
    setLessonFlowOpen(false);
    setQuestionFlowOpen(false);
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
    setIsPublished(course.is_published ?? true);
    setActiveModuleId('');
    setSelectedQuizId('');
    setQuizDraftForId('');
    setNewModuleTitle('');
    setNewQuizTitle('');
    setMacroStep(safeStep);
    setLessonFlowOpen(false);
    setQuestionFlowOpen(false);
    setFeedback(null);
    setMode('editor');
  }

  const savingsPct = useMemo(() => {
    const reg = Number(regularPrice || 0);
    const launch = Number(launchPrice || 0);
    if (reg <= 0 || launch <= 0 || launch >= reg) return 0;
    return Math.round(((reg - launch) / reg) * 100);
  }, [regularPrice, launchPrice]);

  async function saveCourse(goToStep2: boolean) {
    if (savingCourse) return;
    if (!title.trim()) {
      setFeedback({ type: 'err', text: 'Escribe el título del curso.' });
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
        is_published: isPublished,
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

  async function handleDeleteCourse() {
    if (!activeCourse) return;
    if (
      !confirm(
        `¿Eliminar «${activeCourse.title}», sus módulos, clases y pruebas? Esta acción no se puede deshacer.`
      )
    ) {
      return;
    }
    const res = await deleteCourseAction(activeCourse.id);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    setFeedback({ type: 'ok', text: 'Curso eliminado.' });
    setMode('hub');
    router.refresh();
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

  async function handleSaveModuleRename(modId: string) {
    if (!editingModuleTitle.trim()) return;
    const res = await updateModuleAction({
      id: modId,
      title: editingModuleTitle.trim(),
    });
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    setEditingModuleId(null);
    setFeedback({ type: 'ok', text: 'Módulo renombrado.' });
    router.refresh();
  }

  async function handleMoveModule(idx: number, dir: -1 | 1) {
    if (!activeCourse) return;
    const target = idx + dir;
    if (target < 0 || target >= sortedModules.length) return;
    const reordered = swapItems(sortedModules, idx, target);
    const res = await reorderModulesAction({
      parent_id: activeCourse.id,
      ordered_ids: reordered.map((m) => m.id),
    });
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    router.refresh();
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
    setShowLessonResources(false);
    setShowLessonNotes(false);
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
    setShowLessonResources(
      Boolean(
        lesson.canva_template_url ||
          lesson.notion_template_url ||
          lesson.extra_resource_url
      )
    );
    setShowLessonNotes(
      Boolean(lesson.description || lesson.homework_instructions)
    );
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

  async function handleMoveLesson(idx: number, dir: -1 | 1) {
    if (!currentModule) return;
    const target = idx + dir;
    if (target < 0 || target >= sortedLessons.length) return;
    const reordered = swapItems(sortedLessons, idx, target);
    const res = await reorderLessonsAction({
      parent_id: currentModule.id,
      ordered_ids: reordered.map((l) => l.id),
    });
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    router.refresh();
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
      if (res.data?.id) {
        setSelectedQuizId(res.data.id);
        setQuizDraftForId('');
      }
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

  async function handleSaveQuizSettings() {
    if (!effectiveQuiz || savingQuizSettings || !editQuizTitle.trim()) return;
    setSavingQuizSettings(true);
    setFeedback(null);
    try {
      const res = await updateQuizAction({
        id: effectiveQuiz.id,
        title: editQuizTitle.trim(),
        description: editQuizDesc.trim(),
        passing_score: Math.min(100, Math.max(1, Number(editQuizPassing || 70))),
        is_published: effectiveQuiz.is_published ?? true,
      });
      if (!res.ok) {
        setFeedback({ type: 'err', text: res.error });
        return;
      }
      setFeedback({ type: 'ok', text: 'Ajustes de la evaluación guardados.' });
      router.refresh();
    } catch {
      setFeedback({ type: 'err', text: 'Error al guardar ajustes.' });
    } finally {
      setSavingQuizSettings(false);
    }
  }

  function resetQuestionForm() {
    setEditingQuestionId(null);
    setQType('single_choice');
    setQText('');
    setQOptions(['', '', '']);
    setQSingleCorrect(0);
    setQMultiCorrect([0]);
    setQTrueFalseCorrect(0);
    setQFillAnswers('');
    setQExplanation('');
  }

  function startNewQuestion() {
    resetQuestionForm();
    setQuestionFlowOpen(true);
    setFeedback(null);
  }

  function startEditQuestion(q: WizardQuestion) {
    setEditingQuestionId(q.id);
    setQType(q.question_type);
    setQText(q.question_text);
    setQExplanation(q.explanation ?? '');

    if (q.question_type === 'single_choice') {
      setQOptions(q.options.length >= 2 ? q.options : ['', '']);
      setQSingleCorrect(typeof q.correct_answer === 'number' ? q.correct_answer : 0);
    } else if (q.question_type === 'multiple_choice') {
      setQOptions(q.options.length >= 2 ? q.options : ['', '']);
      setQMultiCorrect(
        Array.isArray(q.correct_answer) ? (q.correct_answer as number[]) : [0]
      );
    } else if (q.question_type === 'true_false') {
      setQTrueFalseCorrect(Number(q.correct_answer) === 1 ? 1 : 0);
    } else {
      setQFillAnswers(
        Array.isArray(q.correct_answer) ? (q.correct_answer as string[]).join(', ') : ''
      );
    }
    setQuestionFlowOpen(true);
    setFeedback(null);
  }

  async function saveQuestion(addAnother: boolean) {
    if (savingQuestion || !effectiveQuiz || !qText.trim()) return;
    setSavingQuestion(true);
    setFeedback(null);

    try {
      const existingPos = editingQuestionId
        ? effectiveQuiz.quiz_questions?.find((q) => q.id === editingQuestionId)
            ?.position ?? 1
        : (effectiveQuiz.quiz_questions ?? []).reduce(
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
        if (mapped.length < 2 || remappedIdx === -1) {
          setFeedback({
            type: 'err',
            text: 'Escribe al menos 2 opciones y marca una opción válida como correcta.',
          });
          return;
        }
        payload = {
          id: editingQuestionId ?? undefined,
          quiz_id: effectiveQuiz.id,
          question_type: 'single_choice',
          question_text: qText.trim(),
          options: mapped.map((m) => m.text),
          correct_answer: remappedIdx,
          explanation: qExplanation.trim(),
          position: existingPos,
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
        if (mapped.length < 2 || remappedIndices.length === 0) {
          setFeedback({
            type: 'err',
            text: 'Escribe al menos 2 opciones y marca al menos una correcta.',
          });
          return;
        }
        payload = {
          id: editingQuestionId ?? undefined,
          quiz_id: effectiveQuiz.id,
          question_type: 'multiple_choice',
          question_text: qText.trim(),
          options: mapped.map((m) => m.text),
          correct_answer: remappedIndices,
          explanation: qExplanation.trim(),
          position: existingPos,
        };
      } else if (qType === 'true_false') {
        payload = {
          id: editingQuestionId ?? undefined,
          quiz_id: effectiveQuiz.id,
          question_type: 'true_false',
          question_text: qText.trim(),
          options: ['Verdadero', 'Falso'],
          correct_answer: qTrueFalseCorrect,
          explanation: qExplanation.trim(),
          position: existingPos,
        };
      } else {
        const accepted = qFillAnswers
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        if (accepted.length === 0) {
          setFeedback({
            type: 'err',
            text: 'Escribe al menos una respuesta aceptada.',
          });
          return;
        }
        payload = {
          id: editingQuestionId ?? undefined,
          quiz_id: effectiveQuiz.id,
          question_type: 'fill_blank',
          question_text: qText.trim(),
          options: [],
          correct_answer: accepted,
          explanation: qExplanation.trim(),
          position: existingPos,
        };
      }

      const res = await upsertQuizQuestionAction(payload);
      if (!res.ok) {
        setFeedback({ type: 'err', text: res.error });
        return;
      }

      if (addAnother && !editingQuestionId) {
        resetQuestionForm();
        setFeedback({ type: 'ok', text: 'Pregunta guardada. Crea la siguiente.' });
      } else {
        setQuestionFlowOpen(false);
        setFeedback({
          type: 'ok',
          text: editingQuestionId ? 'Pregunta actualizada.' : 'Pregunta añadida.',
        });
      }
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

  const sortedQuestions = useMemo(
    () =>
      [...(effectiveQuiz?.quiz_questions ?? [])].sort(
        (a, b) => a.position - b.position
      ),
    [effectiveQuiz]
  );

  async function handleMoveQuestion(idx: number, dir: -1 | 1) {
    if (!effectiveQuiz) return;
    const target = idx + dir;
    if (target < 0 || target >= sortedQuestions.length) return;
    const reordered = swapItems(sortedQuestions, idx, target);
    const res = await reorderQuizQuestionsAction({
      parent_id: effectiveQuiz.id,
      ordered_ids: reordered.map((q) => q.id),
    });
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    router.refresh();
  }

  const requiredCorrectCount = useMemo(() => {
    const total = sortedQuestions.length;
    if (total === 0) return 0;
    const pct = Math.min(100, Math.max(1, Number(editQuizPassing || 70)));
    return Math.ceil((pct / 100) * total);
  }, [sortedQuestions.length, editQuizPassing]);

  const [hubBusyId, setHubBusyId] = useState<string | null>(null);

  async function handleToggleHubPublished(course: WizardCourse) {
    setHubBusyId(course.id);
    setFeedback(null);
    try {
      const res = await toggleCoursePublishedAction(
        course.id,
        !course.is_published
      );
      if (!res.ok) {
        setFeedback({ type: 'err', text: res.error });
        return;
      }
      setFeedback({ type: 'ok', text: res.message ?? 'Estado actualizado.' });
      router.refresh();
    } catch {
      setFeedback({ type: 'err', text: 'Error al cambiar el estado del curso.' });
    } finally {
      setHubBusyId(null);
    }
  }

  async function handleDeleteHubCourse(course: WizardCourse) {
    if (
      !confirm(
        `¿Eliminar «${course.title}», sus módulos, clases y pruebas? Esta acción no se puede deshacer.`
      )
    ) {
      return;
    }
    setHubBusyId(course.id);
    setFeedback(null);
    try {
      const res = await deleteCourseAction(course.id);
      if (!res.ok) {
        setFeedback({ type: 'err', text: res.error });
        return;
      }
      setFeedback({ type: 'ok', text: res.message ?? 'Curso eliminado.' });
      router.refresh();
    } catch {
      setFeedback({ type: 'err', text: 'Error al eliminar el curso.' });
    } finally {
      setHubBusyId(null);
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

        {courses.length === 0 ? (
          <div className={ui.panelCard}>
            <h3 className={ui.panelTitle} style={{ marginBottom: '0.5rem' }}>
              Aún no hay cursos creados
            </h3>
            <p className={styles.hint} style={{ marginBottom: '1.5rem' }}>
              Crea tu primer programa: ficha comercial, módulos, clases en video
              y evaluaciones interactivas.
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
              const quizCount = (c.modules ?? []).reduce(
                (acc, m) => acc + (m.quizzes?.length ?? 0),
                0
              );
              const busy = hubBusyId === c.id;

              return (
                <article key={c.id} className={styles.courseTile}>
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
                    <div className={styles.tileTopRow}>
                      <span
                        className={`${styles.statusChip} ${
                          c.is_published
                            ? styles.statusPublished
                            : styles.statusDraft
                        }`}
                      >
                        {c.is_published ? 'Publicado' : 'Desactivado'}
                      </span>

                      {c.is_published && (
                        <a
                          href={`/curso/${c.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.tileExternalLink}
                        >
                          Ver web
                          <ExternalLink size={12} strokeWidth={2} />
                        </a>
                      )}
                    </div>

                    <h3>{c.title}</h3>
                    <div className={styles.tileMeta}>
                      <span>{modCount} módulos</span>
                      <span>·</span>
                      <span>{lessonCount} clases</span>
                      <span>·</span>
                      <span>{quizCount} pruebas</span>
                      <span>·</span>
                      <strong>${c.launch_price} USD</strong>
                    </div>

                    <div className={styles.tileFooterControls}>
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

                      <div className={styles.tileSecondaryActions}>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleToggleHubPublished(c)}
                          className={ui.btnSmGhost}
                          style={{
                            flex: 1,
                            justifyContent: 'center',
                            gap: '0.35rem',
                          }}
                        >
                          {c.is_published ? (
                            <>
                              <EyeOff size={13} strokeWidth={2} />
                              Desactivar
                            </>
                          ) : (
                            <>
                              <Eye size={13} strokeWidth={2} />
                              Publicar
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDeleteHubCourse(c)}
                          className={`${styles.iconBtn} ${styles.iconBtnDanger}`}
                          aria-label={`Eliminar curso ${c.title}`}
                          title="Eliminar curso"
                        >
                          <Trash2 size={14} strokeWidth={2} />
                        </button>
                      </div>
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
  // VISTA EDITOR MINIMALISTA (4 MACRO-PASOS)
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

      {/* ===================== MACRO-PASO 1: DATOS DEL CURSO (1 VISTA CLARA) ===================== */}
      {macroStep === 1 && (
        <section className={styles.stageCard}>
          <div className={styles.stageInnerWide}>
            <span className={styles.eyebrow}>Paso 01 · Ficha del curso</span>
            <h2 className={styles.prompt} style={{ marginBottom: '1.5rem' }}>
              {activeCourse ? activeCourse.title : 'Nuevo curso'}
            </h2>

            <div className={styles.formBlocks}>
              {/* Bloque 1: Identidad */}
              <div className={styles.formBlock}>
                <div className={styles.blockHeaderRow}>
                  <h3 className={styles.blockTitle}>Identidad</h3>
                  <div className={styles.statusToggleRow} role="group" aria-label="Visibilidad del curso">
                    <button
                      type="button"
                      onClick={() => setIsPublished(true)}
                      className={`${styles.statusToggleBtn} ${
                        isPublished ? styles.active : ''
                      }`}
                    >
                      Publicado
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsPublished(false)}
                      className={`${styles.statusToggleBtn} ${
                        !isPublished ? styles.activeDraft : ''
                      }`}
                    >
                      Borrador
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="course-title" className={styles.dualLabel}>
                    Título del curso
                  </label>
                  <div className={styles.underlineField}>
                    <input
                      id="course-title"
                      className={styles.zenInput}
                      value={title}
                      onChange={(e) => {
                        setTitle(e.target.value);
                        if (!activeCourse) setSlug(slugify(e.target.value));
                      }}
                      placeholder="Ej. Gestión de redes sociales con IA"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="course-slug" className={styles.dualLabel}>
                    URL pública
                  </label>
                  <div className={styles.slugRow}>
                    <span className={styles.slugPrefix}>zagaestudio.com/curso/</span>
                    <input
                      id="course-slug"
                      className={`${styles.zenInput} ${styles.zenInputMd}`}
                      value={slug}
                      onChange={(e) => setSlug(sanitizeSlugTyping(e.target.value))}
                      onBlur={() => setSlug((prev) => slugify(prev))}
                      placeholder="gestion-redes-sociales-ia"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="course-subtitle" className={styles.dualLabel}>
                    Subtítulo o promesa breve
                  </label>
                  <div className={styles.underlineField}>
                    <input
                      id="course-subtitle"
                      className={`${styles.zenInput} ${styles.zenInputMd}`}
                      value={subtitle}
                      onChange={(e) => setSubtitle(e.target.value)}
                      placeholder="100% grabado, a tu ritmo y con acceso de por vida"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="course-desc" className={styles.dualLabel}>
                    Descripción
                  </label>
                  <div className={styles.underlineField}>
                    <textarea
                      id="course-desc"
                      className={styles.zenTextarea}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Qué aprenderá el estudiante al completar los módulos..."
                    />
                  </div>
                </div>
              </div>

              {/* Bloque 2: Portada */}
              <div className={styles.formBlock}>
                <h3 className={styles.blockTitle}>Portada</h3>
                <CloudinaryImageUploader value={coverUrl} onChange={setCoverUrl} />
              </div>

              {/* Bloque 3: Inversión */}
              <div className={styles.formBlock}>
                <div className={styles.blockHeaderRow}>
                  <h3 className={styles.blockTitle}>Inversión y oferta</h3>
                  {savingsPct > 0 && (
                    <span className={styles.savingsBadge}>
                      -{savingsPct}% oferta activa
                    </span>
                  )}
                </div>

                <div className={styles.dualGrid}>
                  <div>
                    <label htmlFor="course-reg-price" className={styles.dualLabel}>
                      Precio regular (USD)
                    </label>
                    <div className={styles.underlineField}>
                      <input
                        id="course-reg-price"
                        type="number"
                        step="0.01"
                        className={`${styles.zenInput} ${styles.zenInputMd}`}
                        value={regularPrice}
                        onChange={(e) => setRegularPrice(e.target.value)}
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="course-launch-price" className={styles.dualLabel}>
                      Precio de lanzamiento (USD)
                    </label>
                    <div className={styles.underlineField}>
                      <input
                        id="course-launch-price"
                        type="number"
                        step="0.01"
                        className={`${styles.zenInput} ${styles.zenInputMd}`}
                        value={launchPrice}
                        onChange={(e) => setLaunchPrice(e.target.value)}
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="course-deadline" className={styles.dualLabel}>
                      Límite de oferta (opcional)
                    </label>
                    <div className={styles.underlineField}>
                      <input
                        id="course-deadline"
                        type="datetime-local"
                        className={`${styles.zenInput} ${styles.zenInputMd}`}
                        value={launchDeadline}
                        onChange={(e) => setLaunchDeadline(e.target.value)}
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="course-spots" className={styles.dualLabel}>
                      Cupos máximos (opcional)
                    </label>
                    <div className={styles.underlineField}>
                      <input
                        id="course-spots"
                        type="number"
                        className={`${styles.zenInput} ${styles.zenInputMd}`}
                        value={maxSpots}
                        onChange={(e) => setMaxSpots(e.target.value)}
                        placeholder="Ilimitado"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className={styles.editorBottom}>
              <div>
                {activeCourse && (
                  <button
                    type="button"
                    onClick={handleDeleteCourse}
                    className={styles.dangerTextBtn}
                  >
                    Eliminar curso
                  </button>
                )}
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
                  Guardar y continuar
                  <ArrowRight size={15} strokeWidth={2.2} />
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ===================== MACRO-PASO 2: MÓDULOS ===================== */}
      {macroStep === 2 && !activeCourse && (
        <section className={styles.stageCard}>
          <div className={styles.stageInnerWide}>
            <span className={styles.eyebrow}>Paso 02 · Estructura</span>
            <p className={styles.hint}>Cargando curso recién creado...</p>
          </div>
        </section>
      )}

      {macroStep === 2 && activeCourse && (
        <section className={styles.stageCard}>
          <motion.div
            key="macro-step-2"
            className={styles.stageInnerWide}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: EASE_ZAGA }}
          >
            <span className={styles.eyebrow}>Paso 02 · Estructura</span>
            <h2 className={styles.prompt}>Módulos del curso</h2>
            <p className={styles.hint}>
              Añade, renombra o reordena los bloques principales del programa.
            </p>

            {sortedModules.length > 0 && (
              <div className={styles.itemsList}>
                {sortedModules.map((mod, idx) => {
                  const isRenaming = editingModuleId === mod.id;
                  return (
                    <div key={mod.id} className={styles.itemRow}>
                      {isRenaming ? (
                        <div className={styles.inlineEditWrap}>
                          <div
                            className={`${styles.underlineField} ${styles.inlineAddGrow}`}
                          >
                            <input
                              autoFocus
                              className={`${styles.zenInput} ${styles.zenInputMd}`}
                              value={editingModuleTitle}
                              onChange={(e) => setEditingModuleTitle(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  void handleSaveModuleRename(mod.id);
                                }
                                if (e.key === 'Escape') {
                                  setEditingModuleId(null);
                                }
                              }}
                            />
                          </div>
                          <button
                            type="button"
                            className={ui.btnSmNavy}
                            onClick={() => void handleSaveModuleRename(mod.id)}
                          >
                            <Check size={14} strokeWidth={2.2} />
                            Guardar
                          </button>
                          <button
                            type="button"
                            className={ui.btnSmGhost}
                            onClick={() => setEditingModuleId(null)}
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <>
                          <div>
                            <strong>
                              {String(mod.position).padStart(2, '0')}. {mod.title}
                            </strong>
                            <small>
                              {mod.lessons?.length ?? 0} clases ·{' '}
                              {mod.quizzes?.length ?? 0} pruebas
                            </small>
                          </div>
                          <div className={styles.rowActions}>
                            <button
                              type="button"
                              className={styles.iconBtn}
                              disabled={idx === 0}
                              onClick={() => void handleMoveModule(idx, -1)}
                              aria-label={`Subir módulo ${mod.title}`}
                            >
                              <ArrowUp size={14} strokeWidth={2} />
                            </button>
                            <button
                              type="button"
                              className={styles.iconBtn}
                              disabled={idx === sortedModules.length - 1}
                              onClick={() => void handleMoveModule(idx, 1)}
                              aria-label={`Bajar módulo ${mod.title}`}
                            >
                              <ArrowDown size={14} strokeWidth={2} />
                            </button>
                            <button
                              type="button"
                              className={styles.iconBtn}
                              onClick={() => {
                                setEditingModuleId(mod.id);
                                setEditingModuleTitle(mod.title);
                              }}
                              aria-label={`Renombrar módulo ${mod.title}`}
                            >
                              <Edit3 size={14} strokeWidth={2} />
                            </button>
                            <button
                              type="button"
                              className={`${styles.iconBtn} ${styles.iconBtnDanger}`}
                              onClick={async () => {
                                if (!confirm('¿Eliminar este módulo y su contenido?'))
                                  return;
                                await deleteModuleAction(mod.id);
                                router.refresh();
                              }}
                              aria-label={`Eliminar módulo ${mod.title}`}
                            >
                              <Trash2 size={14} strokeWidth={2} />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className={styles.inlineAddRow}>
              <div className={`${styles.underlineField} ${styles.inlineAddGrow}`}>
                <input
                  className={`${styles.zenInput} ${styles.zenInputMd}`}
                  value={newModuleTitle}
                  onChange={(e) => setNewModuleTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddModule();
                    }
                  }}
                  placeholder="Nombre del nuevo módulo..."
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

            <div className={styles.editorBottom}>
              <button
                type="button"
                onClick={() => setMacroStep(1)}
                className={styles.backLinkBtn}
              >
                <ArrowLeft size={14} strokeWidth={2.2} />
                Volver a Datos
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
          </motion.div>
        </section>
      )}

      {/* ===================== MACRO-PASO 3: CLASES (EDITOR EN 1 PÁGINA) ===================== */}
      {macroStep === 3 && activeCourse && (
        <section className={styles.stageCard}>
          <div className={styles.stageInnerWide}>
            <span className={styles.eyebrow}>Paso 03 · Contenido en video</span>

            {!lessonFlowOpen ? (
              <>
                <h2 className={styles.prompt} style={{ marginBottom: '1.35rem' }}>
                  Clases por módulo
                </h2>

                <div className={styles.moduleWorkspace}>
                  <aside className={styles.moduleRail} aria-label="Módulos del curso">
                    <span className={styles.moduleRailLabel}>Módulos</span>
                    {sortedModules.map((mod) => {
                      const count = mod.lessons?.length ?? 0;
                      return (
                        <button
                          key={mod.id}
                          type="button"
                          onClick={() => setActiveModuleId(mod.id)}
                          className={`${styles.moduleRailBtn} ${
                            effectiveModuleId === mod.id ? styles.active : ''
                          }`}
                        >
                          <span className={styles.moduleRailNum}>
                            {String(mod.position).padStart(2, '0')}
                          </span>
                          <div className={styles.moduleRailInfo}>
                            <strong className={styles.moduleRailTitle}>
                              {mod.title}
                            </strong>
                            <span className={styles.moduleRailCount}>
                              {count} {count === 1 ? 'clase' : 'clases'}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </aside>

                  {currentModule && (
                    <div className={styles.moduleMainPanel}>
                      <div className={styles.modulePanelHeader}>
                        <h3>
                          Módulo {String(currentModule.position).padStart(2, '0')} ·{' '}
                          {currentModule.title}
                        </h3>
                        <span>
                          {sortedLessons.length}{' '}
                          {sortedLessons.length === 1 ? 'clase' : 'clases'}
                        </span>
                      </div>

                      {sortedLessons.length > 0 && (
                        <div className={styles.itemsList} style={{ marginTop: 0 }}>
                          {sortedLessons.map((lesson, idx) => (
                            <div key={lesson.id} className={styles.itemRow}>
                              <div>
                                <strong>
                                  {String(lesson.position).padStart(2, '0')}.{' '}
                                  {lesson.title}
                                </strong>
                                <div className={styles.metaChips}>
                                  <span
                                    className={`${styles.metaChip} ${
                                      lesson.bunny_video_id ? styles.metaChipOk : ''
                                    }`}
                                  >
                                    {lesson.bunny_video_id
                                      ? 'Video vinculado'
                                      : 'Sin video'}
                                  </span>
                                  {lesson.canva_template_url && (
                                    <span className={styles.metaChip}>Canva</span>
                                  )}
                                  {lesson.notion_template_url && (
                                    <span className={styles.metaChip}>Notion</span>
                                  )}
                                  {lesson.homework_instructions && (
                                    <span className={styles.metaChip}>Tarea</span>
                                  )}
                                </div>
                              </div>
                              <div className={styles.rowActions}>
                                <button
                                  type="button"
                                  className={styles.iconBtn}
                                  disabled={idx === 0}
                                  onClick={() => void handleMoveLesson(idx, -1)}
                                  aria-label={`Subir clase ${lesson.title}`}
                                >
                                  <ArrowUp size={14} strokeWidth={2} />
                                </button>
                                <button
                                  type="button"
                                  className={styles.iconBtn}
                                  disabled={idx === sortedLessons.length - 1}
                                  onClick={() => void handleMoveLesson(idx, 1)}
                                  aria-label={`Bajar clase ${lesson.title}`}
                                >
                                  <ArrowDown size={14} strokeWidth={2} />
                                </button>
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
                                    if (!confirm('¿Eliminar esta clase?')) return;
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
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div>
                <div style={{ marginBottom: '1rem' }}>
                  <button
                    type="button"
                    className={styles.backLinkBtn}
                    onClick={() => setLessonFlowOpen(false)}
                  >
                    <ArrowLeft size={14} strokeWidth={2.2} />
                    Volver a la lista de clases
                  </button>
                </div>

                <h2 className={styles.prompt} style={{ marginBottom: '1.25rem' }}>
                  {editingLessonId ? 'Editar clase' : 'Nueva clase'}
                </h2>

                <div className={styles.formBlocks}>
                  <div>
                    <label htmlFor="lesson-title" className={styles.dualLabel}>
                      Título de la clase
                    </label>
                    <div className={styles.underlineField}>
                      <input
                        id="lesson-title"
                        autoFocus
                        className={styles.zenInput}
                        value={lessonTitle}
                        onChange={(e) => setLessonTitle(e.target.value)}
                        placeholder="Ej. Cómo definir tu cliente ideal con IA"
                      />
                    </div>
                  </div>

                  <div>
                    <span className={styles.dualLabel}>Video de la clase</span>
                    <BunnyVideoUploader
                      key={editingLessonId ?? 'new-lesson'}
                      lessonTitle={lessonTitle}
                      currentVideoId={lessonVideoId}
                      onUploaded={setLessonVideoId}
                    />
                  </div>

                  <button
                    type="button"
                    className={styles.collapseTrigger}
                    onClick={() => setShowLessonResources((v) => !v)}
                  >
                    {showLessonResources ? (
                      <ChevronUp size={15} strokeWidth={2} />
                    ) : (
                      <ChevronDown size={15} strokeWidth={2} />
                    )}
                    Plantillas y recursos (opcional)
                  </button>

                  {showLessonResources && (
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
                  )}

                  <button
                    type="button"
                    className={styles.collapseTrigger}
                    onClick={() => setShowLessonNotes((v) => !v)}
                  >
                    {showLessonNotes ? (
                      <ChevronUp size={15} strokeWidth={2} />
                    ) : (
                      <ChevronDown size={15} strokeWidth={2} />
                    )}
                    Notas y tarea práctica (opcional)
                  </button>

                  {showLessonNotes && (
                    <div className={styles.fieldStack}>
                      <div className={styles.underlineField}>
                        <textarea
                          className={styles.zenTextarea}
                          value={lessonDesc}
                          onChange={(e) => setLessonDesc(e.target.value)}
                          placeholder="Resumen o notas de la clase..."
                        />
                      </div>
                      <div className={styles.underlineField}>
                        <textarea
                          className={styles.zenTextarea}
                          value={lessonHomework}
                          onChange={(e) => setLessonHomework(e.target.value)}
                          placeholder="Consigna de la tarea práctica..."
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className={styles.editorBottom}>
                  <button
                    type="button"
                    className={ui.btnGhost}
                    onClick={() => setLessonFlowOpen(false)}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={savingLesson || !lessonTitle.trim()}
                    onClick={saveLesson}
                    className={ui.btnPrimary}
                  >
                    {savingLesson ? 'Guardando...' : 'Guardar clase'}
                  </button>
                </div>
              </div>
            )}

            {!lessonFlowOpen && (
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
            )}
          </div>
        </section>
      )}

      {/* ===================== MACRO-PASO 4: PRUEBAS ENRIQUECIDAS ===================== */}
      {macroStep === 4 && activeCourse && (
        <section className={styles.stageCard}>
          <div className={styles.stageInnerWide}>
            <span className={styles.eyebrow}>
              Paso 04 · Evaluaciones interactivas
            </span>

            {!questionFlowOpen ? (
              <>
                <h2 className={styles.prompt} style={{ marginBottom: '1.35rem' }}>
                  Pruebas por módulo
                </h2>

                <div className={styles.moduleWorkspace}>
                  <aside className={styles.moduleRail} aria-label="Módulos del curso">
                    <span className={styles.moduleRailLabel}>Módulos</span>
                    {sortedModules.map((mod) => {
                      const qCount = mod.quizzes?.length ?? 0;
                      return (
                        <button
                          key={mod.id}
                          type="button"
                          onClick={() => {
                            setActiveModuleId(mod.id);
                            setSelectedQuizId('');
                            setQuizDraftForId('');
                          }}
                          className={`${styles.moduleRailBtn} ${
                            effectiveModuleId === mod.id ? styles.active : ''
                          }`}
                        >
                          <span className={styles.moduleRailNum}>
                            {String(mod.position).padStart(2, '0')}
                          </span>
                          <div className={styles.moduleRailInfo}>
                            <strong className={styles.moduleRailTitle}>
                              {mod.title}
                            </strong>
                            <span className={styles.moduleRailCount}>
                              {qCount} {qCount === 1 ? 'prueba' : 'pruebas'}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </aside>

                  {currentModule && (
                    <div className={styles.moduleMainPanel}>
                      <div className={styles.modulePanelHeader}>
                        <h3>
                          Módulo {String(currentModule.position).padStart(2, '0')} ·{' '}
                          {currentModule.title}
                        </h3>
                        <span>
                          {moduleQuizzes.length}{' '}
                          {moduleQuizzes.length === 1 ? 'prueba' : 'pruebas'}
                        </span>
                      </div>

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
                                void handleCreateQuiz();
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
                          disabled={savingQuiz || !newQuizTitle.trim()}
                          onClick={() => void handleCreateQuiz()}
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
                            onClick={() => {
                              setSelectedQuizId(qz.id);
                              syncQuizDraft(qz);
                            }}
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
                        {/* Panel editable de ajustes de prueba */}
                        <div className={styles.quizSettingsPanel}>
                          <div className={styles.dualGrid}>
                            <div>
                              <label
                                htmlFor="quiz-edit-title"
                                className={styles.dualLabel}
                              >
                                Título de la prueba
                              </label>
                              <div className={styles.underlineField}>
                                <input
                                  id="quiz-edit-title"
                                  className={`${styles.zenInput} ${styles.zenInputMd}`}
                                  value={editQuizTitle}
                                  onChange={(e) => setEditQuizTitle(e.target.value)}
                                />
                              </div>
                            </div>

                            <div>
                              <label
                                htmlFor="quiz-edit-passing"
                                className={styles.dualLabel}
                              >
                                Nota mínima para aprobar (%)
                              </label>
                              <div className={styles.underlineField}>
                                <input
                                  id="quiz-edit-passing"
                                  type="number"
                                  min={1}
                                  max={100}
                                  className={`${styles.zenInput} ${styles.zenInputMd}`}
                                  value={editQuizPassing}
                                  onChange={(e) => setEditQuizPassing(e.target.value)}
                                />
                              </div>
                              <div className={styles.quizPresetsRow}>
                                {[60, 70, 80, 90].map((pct) => (
                                  <button
                                    key={pct}
                                    type="button"
                                    onClick={() => setEditQuizPassing(String(pct))}
                                    className={`${styles.presetBtn} ${
                                      Number(editQuizPassing) === pct
                                        ? styles.active
                                        : ''
                                    }`}
                                  >
                                    {pct}%
                                  </button>
                                ))}
                                {sortedQuestions.length > 0 && (
                                  <span className={styles.quizStatNote}>
                                    Aprueba con {requiredCorrectCount} de{' '}
                                    {sortedQuestions.length} aciertos
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div>
                            <label
                              htmlFor="quiz-edit-desc"
                              className={styles.dualLabel}
                            >
                              Instrucciones para el alumno (opcional)
                            </label>
                            <div className={styles.underlineField}>
                              <input
                                id="quiz-edit-desc"
                                className={`${styles.zenInput} ${styles.zenInputMd}`}
                                value={editQuizDesc}
                                onChange={(e) => setEditQuizDesc(e.target.value)}
                                placeholder="Ej. Repasa el módulo 1 antes de responder."
                              />
                            </div>
                          </div>

                          <div className={styles.arrowGroup}>
                            <button
                              type="button"
                              disabled={savingQuizSettings || !editQuizTitle.trim()}
                              onClick={() => void handleSaveQuizSettings()}
                              className={ui.btnSmNavy}
                            >
                              {savingQuizSettings
                                ? 'Guardando...'
                                : 'Guardar ajustes'}
                            </button>
                            <button
                              type="button"
                              className={styles.dangerTextBtn}
                              onClick={async () => {
                                if (!confirm('¿Eliminar esta prueba completa?'))
                                  return;
                                await deleteQuizAction(effectiveQuiz.id);
                                setSelectedQuizId('');
                                setQuizDraftForId('');
                                router.refresh();
                              }}
                            >
                              Eliminar prueba
                            </button>
                          </div>
                        </div>

                        {sortedQuestions.length > 0 && (
                          <div className={styles.itemsList}>
                            {sortedQuestions.map((q, idx) => (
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
                                  <div className={styles.metaChips}>
                                    <span className={styles.metaChip}>
                                      {summarizeCorrectAnswer(q)}
                                    </span>
                                    {q.explanation && (
                                      <span
                                        className={`${styles.metaChip} ${styles.metaChipOk}`}
                                      >
                                        Con explicación
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <div className={styles.rowActions}>
                                  <button
                                    type="button"
                                    className={styles.iconBtn}
                                    disabled={idx === 0}
                                    onClick={() => void handleMoveQuestion(idx, -1)}
                                    aria-label="Subir pregunta"
                                  >
                                    <ArrowUp size={14} strokeWidth={2} />
                                  </button>
                                  <button
                                    type="button"
                                    className={styles.iconBtn}
                                    disabled={idx === sortedQuestions.length - 1}
                                    onClick={() => void handleMoveQuestion(idx, 1)}
                                    aria-label="Bajar pregunta"
                                  >
                                    <ArrowDown size={14} strokeWidth={2} />
                                  </button>
                                  <button
                                    type="button"
                                    className={styles.iconBtn}
                                    onClick={async () => {
                                      await duplicateQuizQuestionAction(q.id);
                                      router.refresh();
                                    }}
                                    aria-label="Duplicar pregunta"
                                    title="Duplicar pregunta"
                                  >
                                    <Copy size={14} strokeWidth={2} />
                                  </button>
                                  <button
                                    type="button"
                                    className={styles.iconBtn}
                                    onClick={() => startEditQuestion(q)}
                                    aria-label="Editar pregunta"
                                  >
                                    <Edit3 size={14} strokeWidth={2} />
                                  </button>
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
                              </div>
                            ))}
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={startNewQuestion}
                          className={ui.btnNavy}
                        >
                          <Plus size={15} strokeWidth={2.2} />
                          Añadir pregunta
                        </button>
                      </>
                    )}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div>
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

                <h2 className={styles.prompt} style={{ marginBottom: '1.25rem' }}>
                  {editingQuestionId ? 'Editar pregunta' : 'Nueva pregunta'}
                </h2>

                <div className={styles.questionEditorSplit}>
                  <div className={styles.fieldStack}>
                    <div>
                      <span className={styles.dualLabel}>Tipo de pregunta</span>
                      <div className={styles.typePills}>
                        {QUESTION_TYPES.map(({ id, label, Icon }) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setQType(id)}
                            className={`${styles.typePill} ${
                              qType === id ? styles.active : ''
                            }`}
                          >
                            <Icon size={15} strokeWidth={2} />
                            <span>{label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className={styles.blockHeaderRow}>
                        <label htmlFor="q-text-input" className={styles.dualLabel}>
                          {qType === 'fill_blank'
                            ? 'Frase con espacio en blanco (___)'
                            : 'Enunciado'}
                        </label>
                        {qType === 'fill_blank' && (
                          <button
                            type="button"
                            className={styles.helperMiniBtn}
                            onClick={() =>
                              setQText((prev) =>
                                prev.includes('___')
                                  ? prev
                                  : `${prev.trim()} ___`.trim()
                              )
                            }
                          >
                            + Insertar ___
                          </button>
                        )}
                      </div>
                      <div className={styles.underlineField}>
                        <input
                          id="q-text-input"
                          autoFocus
                          className={`${styles.zenInput} ${styles.zenInputMd}`}
                          value={qText}
                          onChange={(e) => setQText(e.target.value)}
                          placeholder={
                            qType === 'fill_blank'
                              ? 'Ej. En ZAGA planificamos el calendario dentro de ___.'
                              : 'Escribe la pregunta para el alumno...'
                          }
                        />
                      </div>
                    </div>

                    <div>
                      <span className={styles.dualLabel}>
                        {qType === 'single_choice'
                          ? 'Opciones (marca la correcta)'
                          : qType === 'multiple_choice'
                            ? 'Opciones (marca todas las correctas)'
                            : qType === 'true_false'
                              ? 'Respuesta correcta'
                              : 'Respuestas válidas (separadas por coma)'}
                      </span>

                      {(qType === 'single_choice' ||
                        qType === 'multiple_choice') && (
                        <div>
                          {qOptions.map((opt, idx) => (
                            <div key={idx} className={styles.optionEditorRow}>
                              <span className={styles.optionLetter}>
                                {OPTION_LETTERS[idx] ?? idx + 1}
                              </span>
                              {qType === 'single_choice' ? (
                                <input
                                  type="radio"
                                  name="zen-single-ans"
                                  checked={qSingleCorrect === idx}
                                  onChange={() => setQSingleCorrect(idx)}
                                  aria-label={`Marcar opción ${OPTION_LETTERS[idx] ?? idx + 1} como correcta`}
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
                                  aria-label={`Marcar opción ${OPTION_LETTERS[idx] ?? idx + 1} como correcta`}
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
                                  placeholder={`Opción ${OPTION_LETTERS[idx] ?? idx + 1}`}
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
                        <div className={styles.underlineField}>
                          <input
                            className={`${styles.zenInput} ${styles.zenInputMd}`}
                            value={qFillAnswers}
                            onChange={(e) => setQFillAnswers(e.target.value)}
                            placeholder="Ej. Notion, notion.so"
                          />
                        </div>
                      )}
                    </div>

                    <div>
                      <label htmlFor="q-expl-input" className={styles.dualLabel}>
                        Retroalimentación al responder (opcional)
                      </label>
                      <div className={styles.underlineField}>
                        <input
                          id="q-expl-input"
                          className={`${styles.zenInput} ${styles.zenInputMd}`}
                          value={qExplanation}
                          onChange={(e) => setQExplanation(e.target.value)}
                          placeholder="Breve explicación tras calificar..."
                        />
                      </div>
                    </div>
                  </div>

                  {/* Vista previa en vivo para el alumno */}
                  <aside className={styles.previewCard} aria-label="Vista previa del alumno">
                    <span className={styles.previewEyebrow}>
                      Vista previa del alumno
                    </span>
                    <h3 className={styles.previewQuestion}>
                      {qText.trim() || 'Tu enunciado aparecerá aquí...'}
                    </h3>

                    <div className={styles.previewOptions}>
                      {(qType === 'single_choice' ||
                        qType === 'multiple_choice') &&
                        qOptions.map((opt, idx) => {
                          const isCorrect =
                            qType === 'single_choice'
                              ? qSingleCorrect === idx
                              : qMultiCorrect.includes(idx);
                          return (
                            <div
                              key={idx}
                              className={`${styles.previewOpt} ${
                                isCorrect ? styles.isCorrect : ''
                              }`}
                            >
                              <span className={styles.optionLetter}>
                                {OPTION_LETTERS[idx] ?? idx + 1}
                              </span>
                              <span>
                                {opt.trim() ||
                                  `Opción ${OPTION_LETTERS[idx] ?? idx + 1}`}
                              </span>
                            </div>
                          );
                        })}

                      {qType === 'true_false' &&
                        ['Verdadero', 'Falso'].map((lbl, idx) => (
                          <div
                            key={lbl}
                            className={`${styles.previewOpt} ${
                              qTrueFalseCorrect === idx ? styles.isCorrect : ''
                            }`}
                          >
                            <span>{lbl}</span>
                          </div>
                        ))}

                      {qType === 'fill_blank' && (
                        <div className={styles.previewOpt}>
                          <span>
                            Campo de texto (acepta:{' '}
                            {qFillAnswers.trim() || '...'})
                          </span>
                        </div>
                      )}
                    </div>

                    {qExplanation.trim() && (
                      <div className={styles.previewExplanation}>
                        <strong>Retroalimentación:</strong> {qExplanation}
                      </div>
                    )}
                  </aside>
                </div>

                <div className={styles.editorBottom}>
                  <button
                    type="button"
                    className={ui.btnGhost}
                    onClick={() => setQuestionFlowOpen(false)}
                  >
                    Cancelar
                  </button>
                  <div className={styles.saveActions}>
                    {!editingQuestionId && (
                      <button
                        type="button"
                        disabled={savingQuestion || !qText.trim()}
                        onClick={() => void saveQuestion(true)}
                        className={ui.btnGhost}
                      >
                        Guardar y añadir otra
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={savingQuestion || !qText.trim()}
                      onClick={() => void saveQuestion(false)}
                      className={ui.btnPrimary}
                    >
                      {savingQuestion ? 'Guardando...' : 'Guardar pregunta'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {!questionFlowOpen && (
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
            )}
          </div>
        </section>
      )}
    </div>
  );
}
