import { z } from 'zod';

const optionalHttpUrl = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
      } catch {
        return false;
      }
    },
    { message: 'Debe ser una URL válida que empiece por https:// o http://' }
  )
  .optional()
  .or(z.literal(''));

const optionalUuid = z
  .string()
  .trim()
  .refine(
    (val) =>
      !val ||
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val),
    { message: 'Identificador UUID inválido' }
  )
  .optional()
  .or(z.literal(''));

const optionalValidDate = z
  .string()
  .trim()
  .refine((val) => !val || !Number.isNaN(Date.parse(val)), {
    message: 'Fecha límite inválida',
  })
  .optional()
  .or(z.literal(''));

export const courseSchema = z
  .object({
    id: z.string().uuid().optional(),
    slug: z
      .string()
      .trim()
      .min(3, 'El slug es muy corto')
      .max(120, 'El slug es demasiado largo')
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Usa solo minúsculas, números y guiones'),
    title: z.string().trim().min(3, 'El título es obligatorio').max(160),
    cover_image_url: optionalHttpUrl,
    subtitle: z.string().trim().max(300).optional().default(''),
    description: z.string().trim().max(4000).optional().default(''),
    regular_price: z.coerce.number().min(0, 'Precio regular inválido').max(100000),
    launch_price: z.coerce.number().min(0, 'Precio de lanzamiento inválido').max(100000),
    launch_deadline: optionalValidDate,
    max_spots: z.preprocess(
      (v) => (v === '' || v === null || v === undefined ? null : v),
      z.coerce.number().int().positive('Los cupos deben ser mayores a 0').nullable().optional()
    ),
    is_published: z.boolean().default(true),
  })
  .refine(
    (data) => data.launch_price <= data.regular_price || data.regular_price === 0,
    {
      message: 'El precio de lanzamiento no puede ser mayor al precio regular',
      path: ['launch_price'],
    }
  );

export const updateModuleSchema = z.object({
  id: z.string().uuid('Módulo inválido'),
  title: z.string().trim().min(2, 'El título del módulo es obligatorio').max(160),
});

export const reorderSchema = z.object({
  parent_id: z.string().uuid('Elemento padre inválido'),
  ordered_ids: z.array(z.string().uuid('Elemento inválido')).min(1),
});

export const moduleSchema = z.object({
  course_id: z.string().uuid('Curso inválido'),
  title: z.string().trim().min(2, 'El título del módulo es obligatorio').max(160),
  description: z.string().trim().max(2000).optional().default(''),
  position: z.coerce.number().int().min(1).default(1),
});

export const lessonSchema = z.object({
  id: z.string().uuid().optional(),
  module_id: z.string().uuid('Módulo inválido'),
  title: z.string().trim().min(2, 'El título de la clase es obligatorio').max(180),
  description: z.string().trim().max(5000).optional().default(''),
  bunny_video_id: optionalUuid,
  duration_seconds: z.coerce.number().int().min(0).default(0),
  canva_template_url: optionalHttpUrl,
  notion_template_url: optionalHttpUrl,
  extra_resource_url: optionalHttpUrl,
  homework_instructions: z.string().trim().max(5000).optional().default(''),
  position: z.coerce.number().int().min(1).default(1),
  is_published: z.boolean().default(true),
});

export const quizSchema = z.object({
  module_id: z.string().uuid('Módulo inválido'),
  title: z.string().trim().min(2, 'El título de la prueba es obligatorio').max(180),
  description: z.string().trim().max(2000).optional().default(''),
  passing_score: z.coerce.number().int().min(1).max(100).default(70),
  is_published: z.boolean().default(true),
});

export const updateQuizSchema = z.object({
  id: z.string().uuid('Prueba inválida'),
  title: z.string().trim().min(2, 'El título de la prueba es obligatorio').max(180),
  description: z.string().trim().max(2000).optional().default(''),
  passing_score: z.coerce.number().int().min(1).max(100).default(70),
  is_published: z.boolean().default(true),
});

export const quizQuestionSchema = z.discriminatedUnion('question_type', [
  z.object({
    id: z.string().uuid().optional(),
    quiz_id: z.string().uuid('Prueba inválida'),
    question_type: z.literal('single_choice'),
    question_text: z.string().trim().min(4, 'Escribe el enunciado de la pregunta').max(1500),
    options: z
      .array(z.string().trim().min(1, 'Las opciones no pueden estar vacías').max(500))
      .min(2, 'Agrega al menos 2 opciones')
      .max(6, 'Máximo 6 opciones'),
    correct_answer: z.coerce.number().int().min(0),
    explanation: z.string().trim().max(2000).optional().default(''),
    position: z.coerce.number().int().min(1).default(1),
  }),
  z.object({
    id: z.string().uuid().optional(),
    quiz_id: z.string().uuid('Prueba inválida'),
    question_type: z.literal('multiple_choice'),
    question_text: z.string().trim().min(4, 'Escribe el enunciado de la pregunta').max(1500),
    options: z
      .array(z.string().trim().min(1, 'Las opciones no pueden estar vacías').max(500))
      .min(2, 'Agrega al menos 2 opciones')
      .max(6, 'Máximo 6 opciones'),
    correct_answer: z
      .array(z.coerce.number().int().min(0))
      .min(1, 'Marca al menos una opción correcta'),
    explanation: z.string().trim().max(2000).optional().default(''),
    position: z.coerce.number().int().min(1).default(1),
  }),
  z.object({
    id: z.string().uuid().optional(),
    quiz_id: z.string().uuid('Prueba inválida'),
    question_type: z.literal('true_false'),
    question_text: z.string().trim().min(4, 'Escribe el enunciado de la afirmación').max(1500),
    options: z.tuple([z.literal('Verdadero'), z.literal('Falso')]),
    correct_answer: z.union([z.literal(0), z.literal(1)]),
    explanation: z.string().trim().max(2000).optional().default(''),
    position: z.coerce.number().int().min(1).default(1),
  }),
  z.object({
    id: z.string().uuid().optional(),
    quiz_id: z.string().uuid('Prueba inválida'),
    question_type: z.literal('fill_blank'),
    question_text: z.string().trim().min(4, 'Escribe la frase (usa ___ para el espacio)').max(1500),
    options: z.array(z.string()).default([]),
    correct_answer: z
      .array(z.string().trim().min(1).max(300))
      .min(1, 'Escribe al menos una respuesta aceptada'),
    explanation: z.string().trim().max(2000).optional().default(''),
    position: z.coerce.number().int().min(1).default(1),
  }),
]);

export const enrollmentStatusSchema = z.object({
  enrollment_id: z.string().uuid(),
  status: z.enum(['registered', 'payment_sent', 'paid', 'active', 'cancelled']),
  payment_method: z.string().trim().max(120).optional(),
  payment_reference: z.string().trim().max(200).optional(),
  notes: z.string().trim().max(2000).optional(),
});

export const leadStatusSchema = z.object({
  lead_id: z.string().uuid('Contacto inválido'),
  status: z.enum(['new', 'contacted', 'closed']),
});

export const adminPermissionEnum = z.enum([
  'overview',
  'courses',
  'students',
  'messages',
  'settings',
  'team',
]);

export const adminInviteSchema = z.object({
  full_name: z.string().trim().min(2, 'Escribe el nombre completo').max(120),
  email: z.string().trim().email('Ingresa un correo electrónico válido'),
  permissions: z
    .array(adminPermissionEnum)
    .min(1, 'Selecciona al menos un módulo permitido'),
});

export const updateAdminPermissionsSchema = z.object({
  profile_id: z.string().uuid('Usuario inválido'),
  permissions: z
    .array(adminPermissionEnum)
    .min(1, 'Selecciona al menos un módulo permitido'),
});

export const siteSettingsSchema = z.object({
  whatsapp_number: z
    .string()
    .trim()
    .regex(/^\d{10,15}$/, 'Ingresa el número solo con dígitos y código de país (ej. 584120837354)'),
  contact_email: z.string().trim().email('Correo inválido'),
  payment_methods: z.array(
    z.object({
      name: z.string().trim().min(2).max(120),
      details: z.string().trim().min(2).max(1000),
      active: z.boolean(),
    })
  ),
});
