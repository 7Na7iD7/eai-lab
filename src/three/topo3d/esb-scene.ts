import * as THREE from 'three'
import { Kit, type Theme } from '../kit'
import { buildModel } from '../lessons/models'
import { textSprite } from '../lessons/stage'
import type { ActorDef } from '../lessons/types'
import { updateEsb } from './esb-update'
import type { EsbActor } from './types'

export class EsbScene {
  readonly group = new THREE.Group()
  private kit: Kit
  private esb: Record<string, EsbActor> = {}
  private dots: THREE.Mesh[] = []
  private labels: THREE.Sprite[] = []

  constructor(private th: Theme) {
    this.kit = new Kit(th)
    this.build()
    this.group.visible = false
  }

  update(phase: number, t: number) {
    updateEsb(this.esb, this.dots, phase, t)
  }

  dispose() {
    this.kit.disposeAll()
  }

  private act(
    id: string,
    model: ActorDef['model'],
    at: [number, number, number],
    label: string,
    o: Partial<ActorDef> = {},
  ) {
    const def: ActorDef = { id, model, at, label, ...o }
    const b = buildModel(def, this.kit)
    this.group.add(b.group)
    const lab = textSprite(
      this.kit,
      label,
      def.sub,
      this.th.labelInk,
      this.th.labelBg,
      this.th.labelSub,
      0.85,
    )
    const front = model === 'layer'
    lab.position.set(
      at[0] + (front ? (def.w ?? 4) / 2 + 2.3 : 0),
      at[1] + (front ? 0.2 : b.top + 0.75 + (def.sub ? 0.25 : 0)),
      at[2],
    )
    this.group.add(lab)
    this.labels.push(lab)
    this.esb[id] = { b, def }
  }

  private build() {
    const A = this.act.bind(this)
    A('src', 'client', [-13, 0, 0], 'پرداخت', {
      sub: 'API · JSON',
      scale: 0.8,
      color: 0x4aa8ff,
      yaw: Math.PI / 2,
    })
    A('sec', 'layer', [-3, 0.8, 0], 'امنیت و احراز هویت', { w: 5, d: 5, h: 0.3, color: 0xff7a59 })
    A('trf', 'layer', [-3, 2.6, 0], 'تبدیل قالب', { w: 5, d: 5, h: 0.3, color: 0xffb020 })
    A('rte', 'layer', [-3, 4.4, 0], 'مسیریابی پیام', { w: 5, d: 5, h: 0.3, color: 0x38e1c6 })
    A('d1', 'db', [11, 0, -7.5], 'انبار', { sub: 'Oracle قدیمی', scale: 0.7, color: 0xff4d5e })
    A('d2', 'cloud', [11, 0, -2.5], 'SMS ابری', { scale: 0.8 })
    A('d3', 'server', [11, 0, 2.5], 'فاکتور', { sub: 'SAP', scale: 0.75 })
    A('d4', 'building', [11, 0, 7.5], 'اعلان بسته‌بندی', { scale: 0.6, color: 0x4be08a })
    A('q', 'queue', [6.5, 0, -9], 'صف Persist', { scale: 0.8 })
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(
        this.kit.g(new THREE.SphereGeometry(0.3, 16, 12)),
        new THREE.MeshBasicMaterial({ color: 0x4aa8ff }),
      )
      m.visible = false
      this.group.add(m)
      this.dots.push(m)
    }
  }
}
