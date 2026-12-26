import { useEffect, useRef, useState, type ReactNode } from 'react'
import { dogeOf, PAW, type Mood, type Wear } from './dogeDrawing'
import './Picture.css'

export const FONT = "'Anek Latin Variable'", INK = '#172a45', SKY = '#7fd3ff'
export type Draw = (c: CanvasRenderingContext2D, doge: HTMLImageElement) => void

/** Writes one line, made smaller when it would not fit. */
export function write(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, weight: number, room = 900, colour = INK) {
  c.fillStyle = colour
  for (let s = size; ; s -= 2) {
    c.font = `${weight} ${s}px ${FONT}, system-ui, sans-serif`
    if (c.measureText(text).width <= room || s < size / 2) break
  }
  c.fillText(text, x, y, room)
}
export function paw(c: CanvasRenderingContext2D, x: number, y: number, scale: number, colour: string) {
  c.save()
  c.translate(x, y); c.scale(scale, scale)
  c.fillStyle = colour
  c.fill(new Path2D(PAW))
  c.restore()
}

/** A picture to post: drawn in the browser, then shared or downloaded. `id` changes when the picture should be drawn again. */
export function Picture({ id, draw, width = 1080, height = 1080, mood = 'wow', wear, file, label, text, extra }: { id: string; draw: Draw; width?: number; height?: number; mood?: Mood; wear?: Wear; file: string; label: string; text: string; extra?: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [image, setImage] = useState<{ file: File; url: string } | null>(null)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let live = true, url = ''
    // If the font cannot load, the card is still drawn with the system font.
    const fonts = Promise.all([500, 700, 800].map((w) => document.fonts.load(`${w} 54px ${FONT}`))).catch(() => {})
    const doge = new Image()
    doge.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -50 206 272" width="480" height="634">${dogeOf(mood, wear)}</svg>`)}`
    Promise.all([doge.decode(), fonts]).then(() => {
      const c = canvas.current?.getContext('2d')
      if (!live || !c) return
      c.setTransform(1, 0, 0, 1, 0, 0)
      c.clearRect(0, 0, width, height)
      c.textAlign = 'left'
      draw(c, doge)
      // Made ahead of time: some browsers only allow sharing straight after a tap.
      canvas.current!.toBlob((blob) => {
        if (!live) return
        if (!blob) return setNotice('The picture could not be made. You can still share the text on WhatsApp.')
        url = URL.createObjectURL(blob)
        setImage({ file: new File([blob], file, { type: 'image/png' }), url })
      }, 'image/png')
    }).catch(() => live && setNotice('The picture could not be made. You can still share the text on WhatsApp.'))
    return () => { live = false; URL.revokeObjectURL(url) }
  }, [id])

  async function share(picture: File) {
    setNotice('')
    try {
      await navigator.share({ files: [picture], text })
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setNotice('Sharing did not work here. Download the picture and post it yourself.')
    }
  }
  return (
    <>
      <canvas ref={canvas} className="picture" width={width} height={height} role="img" aria-label={label} />
      <div className="controls">
        {image && navigator.canShare?.({ files: [image.file] }) && <button className="primary" onClick={() => share(image.file)}>Share the picture</button>}
        {image && <a className="button" href={image.url} download={image.file.name}>Download the picture</a>}
        <a className="button" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">Send the text on WhatsApp</a>
        {extra}
      </div>
      <p className="notice" role="status">{notice}</p>
    </>
  )
}
