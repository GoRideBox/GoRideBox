'use client'

import { Camera, ImageIcon, Loader2, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { Btn } from '@/components/kit'

async function compressToSquare(file: File, size = 300): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.src = url
    await img.decode()
    const side = Math.min(img.naturalWidth, img.naturalHeight)
    const sx = (img.naturalWidth - side) / 2
    const sy = (img.naturalHeight - side) / 2
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('canvas')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size)
    return canvas.toDataURL('image/jpeg', 0.82)
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function PhotoPicker({ value, onChange }: { value: string | null; onChange: (v: string | null) => void }) {
  const cameraRef = useRef<HTMLInputElement>(null)
  const galleryRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) return toast.error('Selecciona un archivo de imagen.')
    if (file.size > 15 * 1024 * 1024) return toast.error('La imagen es demasiado grande (máx. 15 MB).')
    setBusy(true)
    try {
      onChange(await compressToSquare(file))
    } catch {
      toast.error('No pudimos procesar la imagen.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex items-center gap-4">
      <div className="relative">
        <div className="flex size-20 items-center justify-center overflow-hidden rounded-full border border-dashed border-accent/50 bg-secondary/50">
          {busy ? (
            <Loader2 className="size-6 animate-spin text-accent" aria-label="Procesando foto" />
          ) : value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="Vista previa de tu foto de perfil" className="size-full object-cover" />
          ) : (
            <Camera className="size-6 text-muted-foreground" aria-hidden />
          )}
        </div>
        {value && !busy && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="absolute -top-1 -right-1 flex size-6 items-center justify-center rounded-full bg-destructive text-primary-foreground"
            aria-label="Quitar foto"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2">
        <p className="text-xs text-muted-foreground">Foto de perfil · se ajusta a 300×300 px</p>
        <div className="flex flex-wrap gap-2">
          <Btn variant="outline" className="h-9 px-3" onClick={() => cameraRef.current?.click()} disabled={busy}>
            <Camera /> Tomar foto
          </Btn>
          <Btn variant="outline" className="h-9 px-3" onClick={() => galleryRef.current?.click()} disabled={busy}>
            <ImageIcon /> Galería
          </Btn>
        </div>
      </div>
      <input ref={cameraRef} type="file" accept="image/*" capture="user" className="sr-only" tabIndex={-1} aria-hidden onChange={handleFile} />
      <input ref={galleryRef} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-hidden onChange={handleFile} />
    </div>
  )
}
