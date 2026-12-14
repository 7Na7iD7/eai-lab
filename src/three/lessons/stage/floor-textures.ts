import * as THREE from 'three'

export function drawTileCanvas(dk: boolean): HTMLCanvasElement {
  const tileCv = document.createElement('canvas')
  tileCv.width = tileCv.height = 512
  const tcx = tileCv.getContext('2d')!
  tcx.fillStyle = dk ? '#1a232d' : '#d4dce4'
  tcx.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 4; i++) {
    const x = (i % 2) * 256
    const y = Math.floor(i / 2) * 256
    const gr = tcx.createLinearGradient(x, y, x + 256, y + 256)
    gr.addColorStop(0, dk ? '#222d39' : '#e2e8ee')
    gr.addColorStop(1, dk ? '#171f28' : '#c9d2db')
    tcx.fillStyle = gr
    tcx.fillRect(x + 3, y + 3, 250, 250)
    if (i % 3 === 0) {
      tcx.fillStyle = dk ? '#0d131a' : '#aeb9c4'
      for (let py = 30; py < 230; py += 16)
        for (let px = 30; px < 230; px += 16) {
          tcx.beginPath()
          tcx.arc(x + px, y + py, 3.2, 0, Math.PI * 2)
          tcx.fill()
        }
    }
    tcx.strokeStyle = dk ? 'rgba(120,160,200,0.14)' : 'rgba(255,255,255,0.7)'
    tcx.lineWidth = 2
    tcx.strokeRect(x + 4, y + 4, 248, 248)
  }
  for (let i = 0; i < 9000; i++) {
    const v = dk ? 40 + ((i * 53) % 30) : 180 + ((i * 53) % 50)
    tcx.fillStyle = `rgba(${v},${v},${v + 6},0.05)`
    tcx.fillRect((i * 97) % 512, (i * 131) % 512, 2, 1)
  }
  return tileCv
}

export function drawPaveCanvas(dk: boolean): HTMLCanvasElement {
  const pvCv = document.createElement('canvas')
  pvCv.width = pvCv.height = 512
  const pg = pvCv.getContext('2d')!
  pg.fillStyle = dk ? '#1f2428' : '#9a968c'
  pg.fillRect(0, 0, 512, 512)
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 4; c++) {
      const x = c * 128 + (r % 2 ? 64 : 0)
      const v = (dk ? 54 : 150) + ((r * 7 + c * 13) % 5) * (dk ? 5 : 8)
      pg.fillStyle = `rgb(${v},${v - 2},${v - 6})`
      pg.fillRect(x + 3, r * 64 + 3, 122, 58)
      pg.fillStyle = 'rgba(255,255,255,0.06)'
      pg.fillRect(x + 3, r * 64 + 3, 122, 3)
      for (let i = 0; i < 30; i++) {
        pg.fillStyle = `rgba(0,0,0,0.06)`
        pg.fillRect(x + ((i * 53) % 118) + 3, r * 64 + ((i * 29) % 54) + 3, 3, 1)
      }
    }
  }
  return pvCv
}

export function configureFloorTexture(tex: THREE.CanvasTexture, repeat: number) {
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(repeat, repeat)
  tex.anisotropy = 8
  tex.colorSpace = THREE.SRGBColorSpace
}

export function drawBlobCanvas(): HTMLCanvasElement {
  const bc = document.createElement('canvas')
  bc.width = bc.height = 128
  const bg = bc.getContext('2d')!
  const gr = bg.createRadialGradient(64, 64, 4, 64, 64, 62)
  gr.addColorStop(0, 'rgba(0,0,0,0.55)')
  gr.addColorStop(0.6, 'rgba(0,0,0,0.18)')
  gr.addColorStop(1, 'rgba(0,0,0,0)')
  bg.fillStyle = gr
  bg.fillRect(0, 0, 128, 128)
  return bc
}
