import { z } from 'zod';

const optionalUrl = z
  .string()
  .trim()
  .url('Debe ser una URL válida (incluyendo https://)')
  .optional()
  .or(z.literal(''));

export const courseSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z
    .string()
    .trim()
    .min(3, 'El slug es muy corto')
    .regex(/^[a-z0-9-]+$/, 'Usa solo minúsculas, números y guiones'),
  title: z.string().trim().min(3, 'El título es obligatorio'),
  cover_image_url: optionalUrl,
  subtitle: z.string().trim().optional().default(''),
  description: z.string().trim().optional().default(''),
  regular_price: z.coerce.number().min(0, 'Precio regular inválido'),
  launch_price: z.coerce.number().min(0, 'Precio de lanzamiento inválido'),
  launch_deadline: z.string().optional().or(z.literal('')),
  max_spots: z.coerce.number().int().positive().nullable().optional(),
  is_published: z.boolean().default(true),
});

export const moduleSchema = z.object({
  course_id: z.string().uuid('Curso inválido'),
  title: z.string().trim().min(2, 'El título del módulo es obligatorio'),
  description: z.string().trim().optional().default(''),
  position: z.coerce.number().int().min(1).default(1),
});

export const lessonSchema = z.object({
  id: z.string().uuid().optional(),
  module_id: z.string().uuid('Módulo inválido'),
  title: z.string().trim().min(2, 'El título de la clase es obligatorio'),
  description: z.string().trim().optional().default(''),
  bunny_video_id: z.string().trim().optional().or(z.literal('')),
  duration_seconds: z.coerce.number().int().min(0).default(0),
  canva_template_url: optionalUrl,
  notion_template_url: optionalUrl,
  extra_resource_url: optionalUrl,
  homework_instructions: z.string().trim().optional().default(''),
  position: z.coerce.number().int().min(1).default(1),
  is_published: z.boolean().default(true),
});

export const quizSchema = z.object({
  module_id: z.string().uuid('Módulo inválido'),
  title: z.string().trim().min(2, 'El título de la prueba es obligatorio'),
  description: z.string().trim().optional().default(''),
  passing_score: z.coerce.number().int().min(1).max(100).default(70),
  is_published: z.boolean().default(true),
});

export const quizQuestionSchema = z.discriminatedUnion('question_type', [
  z.object({
    quiz_id: z.string().uuid('Prueba inválida'),
    question_type: z.literal('single_choice'),
    question_text: z.string().trim().min(4, 'Escribe el enunciado de la pregunta'),
    options: z
      .array(z.string().trim().min(1, 'Las opciones no pueden estar vacías'))
      .min(2, 'Agrega al menos 2 opciones')
      .max(6, 'Máximo 6 opciones'),
    correct_answer: z.coerce.number().int().min(0),
    explanation: z.string().trim().optional().default(''),
    position: z.coerce.number().int().min(1).default(1),
  }),
  z.object({
    quiz_id: z.string().uuid('Prueba inválida'),
    question_type: z.literal('multiple_choice'),
    question_text: z.string().trim().min(4, 'Escribe el enunciado de la pregunta'),
    options: z
      .array(z.string().trim().min(1, 'Las opciones no pueden estar vacías'))
      .min(2, 'Agrega al menos 2 opciones')
      .max(6, 'Máximo 6 opciones'),
    correct_answer: z
      .array(z.coerce.number().int().min(0))
      .min(1, 'Marca al menos una opción correcta'),
    explanation: z.string().trim().optional().default(''),
    position: z.coerce.number().int().min(1).default(1),
  }),
  z.object({
    quiz_id: z.string().uuid('Prueba inválida'),
    question_type: z.literal('true_false'),
    question_text: z.string().trim().min(4, 'Escribe el enunciado de la afirmación'),
    options: z.tuple([z.literal('Verdadero'), z.literal('Falso')]),
    correct_answer: z.union([z.literal(0), z.literal(1)]),
    explanation: z.string().trim().optional().default(''),
    position: z.coerce.number().int().min(1).default(1),
  }),
  z.object({
    quiz_id: z.string().uuid('Prueba inválida'),
    question_type: z.literal('fill_blank'),
    question_text: z.string().trim().min(4, 'Escribe la frase (usa ___ para el espacio)'),
    options: z.array(z.string()).default([]),
    correct_answer: z
      .array(z.string().trim().min(1))
      .min(1, 'Escribe al menos una respuesta aceptada'),
    explanation: z.string().trim().optional().default(''),
    position: z.coerce.number().int().min(1).default(1),
  }),
]);

export const enrollmentStatusSchema = z.object({
  enrollment_id: z.string().uuid(),
  status: z.enum(['registered', 'payment_sent', 'paid', 'active', 'cancelled']),
  payment_method: z.string().trim().optional(),
  payment_reference: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

export const siteSettingsSchema = z.object({
  whatsapp_number: z
    .string()
    .trim()
    .regex(/^\d{10,15}$/, 'Ingresa el número solo con dígitos y código de país (ej. 584120837354)'),
  contact_email: z.string().trim().email('Correo inválido'),
  payment_methods: z.array(
    z.object({
      name: z.string().trim().min(2),
      details: z.string().trim().min(2),
      active: z.boolean(),
    })
  ),
});