import { supabase } from './supabase';

export const GALLERY_BUCKET = 'ssm-gallery';
export const PHOTO_CATEGORIES = [
  ['rallycross', 'Rallycross'], ['build', 'Build Progress'],
  ['fabrication', 'Fabrication'], ['events', 'Events'], ['other', 'Other'],
];
export const photoUrl = (path) => supabase.storage.from(GALLERY_BUCKET).getPublicUrl(path).data.publicUrl;

// Browser-side optimization. Keep photos <= 2000px and typically much smaller than camera originals.
export async function optimizePhoto(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Use JPG, PNG or WebP images.');
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.84));
    if (!blob) throw new Error('Unable to process the image.');
    return blob;
  } finally { bitmap.close(); }
}
