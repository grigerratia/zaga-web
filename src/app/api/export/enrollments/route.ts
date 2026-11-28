import { NextResponse } from 'next/server';
import { requireSuperadmin } from '@/lib/auth/guards';

function escapeCsv(value: unknown): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET() {
  try {
    const { supabase } = await requireSuperadmin();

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
      return NextResponse.json({ error: error.message }, { status: 500 });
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

    const rows = (data ?? []).map((row) => {
      const course = Array.isArray(row.courses) ? row.courses[0] : row.courses;
      return [
        new Date(row.created_at).toLocaleString('es-VE'),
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
        .map(escapeCsv)
        .join(',');
    });

    const csvContent = `\uFEFF${headers.join(',')}\n${rows.join('\n')}`;

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="alumnos-zaga.csv"',
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No autorizado';
    return NextResponse.json({ error: message }, { status: 403 });
  }
}