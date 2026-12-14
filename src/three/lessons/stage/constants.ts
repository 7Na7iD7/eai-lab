import * as THREE from 'three'

export const FONT = 'Vazirmatn, Tahoma, "Segoe UI", sans-serif'
export const RED = new THREE.Color(0xff4d5e)
export const GRAY = new THREE.Color(0x5a6675)
export const TRAIL = 360
export const RIPPLES = 20
export const METER_W = 1.7
export const OUTDOOR_LESSONS = ['hospital', 'saga', 'cascade']
export const KIOSK_MODELS = ['server', 'db', 'router', 'queue', 'orb', 'stub', 'building']
export const MODEL_CODE: Record<string, string> = {
  client: 'CLT',
  server: 'SRV',
  db: 'DB',
  cloud: 'CLD',
  router: 'RTR',
  stub: 'STB',
  orb: 'ORB',
  socket: 'SKT',
  file: 'DOC',
  queue: 'MQ',
  building: 'BLD',
  person: 'USR',
  door: 'GW',
}
