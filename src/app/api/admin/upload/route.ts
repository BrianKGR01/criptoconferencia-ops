import crypto from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { getCurrentProfile } from '@/lib/auth/session';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: NextRequest) {
  const actor = await getCurrentProfile();
  if (!actor || actor.role !== 'admin') {
    return NextResponse.json({ error: 'Solo administradores pueden subir fotos.' }, { status: 403 });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Formato de archivo inválido.' }, { status: 400 });
  }

  const file = formData.get('file');
  const folderRaw = String(formData.get('folder') || 'general')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '');
  const folder = folderRaw || 'general';

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Selecciona una imagen válida.' }, { status: 400 });
  }

  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: 'Solo se permiten imágenes JPG, PNG, WebP o GIF.' },
      { status: 400 }
    );
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'La imagen supera el máximo de 5 MB.' }, { status: 400 });
  }

  const ext =
    file.type === 'image/png'
      ? 'png'
      : file.type === 'image/webp'
        ? 'webp'
        : file.type === 'image/gif'
          ? 'gif'
          : 'jpg';
  const objectPath = `${folder}/${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const admin = createAdminSupabaseClient();
  const { error: upErr } = await admin.storage
    .from('event-media')
    .upload(objectPath, buffer, {
      contentType: file.type,
      cacheControl: '3600',
      upsert: false,
    });

  if (upErr) {
    return NextResponse.json({ error: `Error al subir imagen: ${upErr.message}` }, { status: 500 });
  }

  const { data: pub } = admin.storage.from('event-media').getPublicUrl(objectPath);
  return NextResponse.json({ ok: true, url: pub.publicUrl, path: objectPath }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const actor = await getCurrentProfile();
  if (!actor || actor.role !== 'admin') {
    return NextResponse.json({ error: 'Solo administradores.' }, { status: 403 });
  }

  const url = req.nextUrl.searchParams.get('url') || '';
  const marker = '/storage/v1/object/public/event-media/';
  const idx = url.indexOf(marker);
  if (idx === -1) {
    return NextResponse.json({ ok: true });
  }

  const objectPath = decodeURIComponent(url.slice(idx + marker.length));
  const admin = createAdminSupabaseClient();
  await admin.storage.from('event-media').remove([objectPath]);
  return NextResponse.json({ ok: true });
}
