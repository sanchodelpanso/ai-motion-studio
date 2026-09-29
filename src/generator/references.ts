// Reference pictures a step is given: read in the browser, and shrunk when large, since a vision model
// sees no more than about 1.5k pixels on a side and every extra byte is sent with each turn.
export interface Reference { id: string; name: string; /** data: URL, for the thumbnail. */ url: string; /** Base64, for the model. */ data: string }

const LONGEST = 1568;
const KEEP_BELOW = 1_500_000;
const TYPES = ['image/png', 'image/jpeg', 'image/webp'];

export const acceptsReference = (file: File) => TYPES.includes(file.type);

const dataUrl = (blob: Blob) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result));
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(blob);
});

export async function readReference(file: File): Promise<Reference> {
  if (!acceptsReference(file)) throw new Error(`${file.name}: use a PNG, JPEG or WebP picture.`);
  const bitmap = await createImageBitmap(file);
  let url: string;
  try {
    const scale = Math.min(1, LONGEST / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size <= KEEP_BELOW) url = await dataUrl(file);
    else {
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext('2d')!;
      // JPEG has no transparency: put a see-through picture on white rather than black.
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      url = canvas.toDataURL('image/jpeg', 0.88);
    }
  } finally {
    bitmap.close();
  }
  return { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, name: file.name, url, data: url.slice(url.indexOf(',') + 1) };
}
