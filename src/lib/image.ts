/** Resizes a photo to at most `maxSide` px on the long edge and re-encodes it as JPEG. */
export async function compressImage(file: Blob, maxSide = 2000, quality = 0.85): Promise<Blob> {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bmp.width * scale)
  canvas.height = Math.round(bmp.height * scale)
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height)
  bmp.close()
  return new Promise((ok, ko) => canvas.toBlob((b) => (b ? ok(b) : ko(new Error('compressione non riuscita'))), 'image/jpeg', quality))
}

export const blobToDataUrl = (b: Blob) =>
  new Promise<string>((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.onerror = ko; r.readAsDataURL(b) })
