/** Rotas da Vercel recusam corpo acima de 4,5 MB; foto de celular passa disso. */
const MAX_BYTES = 1_500_000
/** Limite por área, não por lado: recibo comprido precisa continuar legível. */
const MAX_PIXELS = 6_000_000
const JPEG_QUALITY = 0.85

/** Reduz fotos grandes antes do envio. Se não der, devolve o original. */
export async function shrinkImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.size <= MAX_BYTES) return file
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, Math.sqrt(MAX_PIXELS / (bitmap.width * bitmap.height)))
    const canvas = document.createElement("canvas")
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY)
    )
    if (!blob || blob.size >= file.size) return file
    return new File([blob], "recibo.jpg", { type: "image/jpeg" })
  } catch {
    return file
  }
}
