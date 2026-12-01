// Check-in photo storage.
// On iOS/Android photos are copied into the app's private documents folder and referenced by
// file name (the container path can change between app updates, so we never store it).
// On the web companion they are kept inline as data URLs.

import { Directory, File, Paths } from 'expo-file-system';
import type { ImagePickerAsset } from 'expo-image-picker';
import { Platform } from 'react-native';

const DIR = 'checkins';
const web = Platform.OS === 'web';
const isInline = (ref: string) => /^(data:|blob:|https?:|file:)/.test(ref);

/** Copy a picked/captured photo somewhere permanent and return a ref for it. */
export async function persistPhoto(asset: ImagePickerAsset, name: string): Promise<string> {
  if (web) return asset.base64 ? `data:${asset.mimeType ?? 'image/jpeg'};base64,${asset.base64}` : asset.uri;
  const dir = new Directory(Paths.document, DIR);
  if (!dir.exists) dir.create({ intermediates: true });
  const ext = (asset.fileName?.split('.').pop() || 'jpg').toLowerCase();
  const dest = new File(dir, `${name}.${ext}`);
  if (dest.exists) dest.delete();
  await new File(asset.uri).copy(dest);
  return dest.name;
}

export function photoUri(ref: string): string {
  if (web || isInline(ref)) return ref;
  return new File(Paths.document, DIR, ref).uri;
}

export function deletePhoto(ref: string) {
  if (web || isInline(ref)) return;
  try {
    const f = new File(Paths.document, DIR, ref);
    if (f.exists) f.delete();
  } catch {
    // Already gone — nothing to clean up.
  }
}
