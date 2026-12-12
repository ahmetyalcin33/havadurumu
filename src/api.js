import { Capacitor, CapacitorHttp } from '@capacitor/core'

const native = Capacitor.isNativePlatform()
const BASE = native ? 'https://servis.mgm.gov.tr/web' : '/mgm/web'

async function get(path) {
  if (native) {
    const r = await CapacitorHttp.get({
      url: BASE + path,
      headers: { Origin: 'https://www.mgm.gov.tr', Accept: 'application/json' },
    })
    if (r.status !== 200) throw new Error('Sunucu hatası: ' + r.status)
    return typeof r.data === 'string' ? JSON.parse(r.data) : r.data
  }
  const r = await fetch(BASE + path)
  if (!r.ok) throw new Error('Sunucu hatası: ' + r.status)
  return r.json()
}

export const iller = () => get('/merkezler/iller')
export async function ilceler(il) {
  const q = encodeURIComponent(il)
  const yollar = ['/merkezler?il=' + q, '/merkezler/ilceler?il=' + q]
  let sonHata = ''
  for (const y of yollar) {
    try {
      const r = await get(y)
      if (Array.isArray(r) && r.length) return r
    } catch (e) { sonHata = e.message }
  }
  throw new Error(sonHata || 'İlçe listesi boş döndü')
}
export const sonDurum = id => get('/sondurumlar?merkezid=' + id)
export const gunluk = ist => get('/tahminler/gunluk?istno=' + ist)
export const saatlik = ist => get('/tahminler/saatlik?istno=' + ist)

const H = {
  A: ['☀️', 'Açık'], AB: ['🌤️', 'Az bulutlu'], PB: ['⛅', 'Parçalı bulutlu'],
  CB: ['☁️', 'Çok bulutlu'], HY: ['🌦️', 'Hafif yağmurlu'], Y: ['🌧️', 'Yağmurlu'],
  KY: ['🌧️', 'Kuvvetli yağmurlu'], SY: ['🌧️', 'Sağanak'], KSY: ['⛈️', 'Kuvvetli sağanak'],
  GSY: ['⛈️', 'Gök gürültülü sağanak'], MSY: ['⛈️', 'Gök gürültülü sağanak'],
  K: ['🌨️', 'Karlı'], HK: ['🌨️', 'Hafif karlı'], YK: ['🌨️', 'Karla karışık yağmur'],
  KY2: ['❄️', 'Yoğun kar'], KK: ['❄️', 'Kuvvetli karlı'], S: ['🌫️', 'Sisli'],
  R: ['💨', 'Rüzgarlı'], DY: ['🌨️', 'Dolu'], DB: ['🌨️', 'Dolu'], GKR: ['💨', 'Güneyli rüzgar'],
  HSY: ['🌦️', 'Hafif sağanak'], SIS: ['🌫️', 'Sisli'], PUS: ['🌫️', 'Puslu'],
}
export const hadise = k => H[k] || ['🌡️', k || '—']

export const yon = d => {
  if (d == null) return ''
  const a = ['K', 'KD', 'D', 'GD', 'G', 'GB', 'B', 'KB']
  return a[Math.round(d / 45) % 8]
}
