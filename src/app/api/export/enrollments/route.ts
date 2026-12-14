import { NextResponse } from 'next/server';
import { AuthError, requireSuperadmin } from '@/lib/auth/guards';
import { escapeCsvCell } from '@/lib/security';

export async function GET() {
  try {
    const { supabase } = await requireSuperadmin('students');

    const { data, error } = await supabase
      .from('enrollments')
      .select(`
        created_at,
        full_name,
        email,
        phone,
        country,
        city,
        company,
        referral_source,
        status,
        amount_due,
        payment_method,
        payment_reference,
        courses ( title )
      `)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[export/enrollments query error]:', error);
      return NextResponse.json(
        { error: 'Error al consultar inscripciones.' },
        { status: 500 }
      );
    }

    const headers = [
      'Fecha Registro',
      'Nombre Completo',
      'Correo',
      'WhatsApp',
      'País',
      'Ciudad',
      'Empresa',
      'Origen',
      'Curso',
      'Estado',
      'Monto USD',
      'Método de Pago',
      'Referencia',
    ];

    const dateFormatter = new Intl.DateTimeFormat('es-VE', {
      dateStyle: 'short',
      timeStyle: 'short',
      timeZone: 'America/Caracas',
    });

    const rows = (data ?? []).map((row) => {
      const course = Array.isArray(row.courses) ? row.courses[0] : row.courses;
      return [
        dateFormatter.format(new Date(row.created_at)),
        row.full_name,
        row.email,
        row.phone,
        row.country,
        row.city,
        row.company ?? '',
        row.referral_source ?? '',
        course?.title ?? '',
        row.status,
        row.amount_due,
        row.payment_method ?? '',
        row.payment_reference ?? '',
      ]
        .map(escapeCsvCell)
        .join(',');
    });

    const csvContent = `\uFEFF${headers.join(',')}\n${rows.join('\n')}`;

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="alumnos-zaga.csv"',
        'Cache-Control': 'no-store, private',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: 'Error interno al exportar.' },
      { status: 500 }
    );
  }
}
