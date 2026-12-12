import { useEffect, useState } from 'react'
import * as api from './api'
const { hadise, yon } = api

const fmt = v => (v == null || v === -9999 ? '—' : v)
const saat = t => new Date(t).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
const gun = t => new Date(t).toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'short' })

export default function App() {
  const [iller, setIller] = useState([])
  const [illerTam, setIllerTam] = useState([])
  const [il, setIl] = useState(localStorage.getItem('il') || 'Ankara')
  const [ilceler, setIlceler] = useState([])
  const [merkez, setMerkez] = useState(null)
  const [data, setData] = useState(null)
  const [hata, setHata] = useState('')
  const [yuk, setYuk] = useState(false)

  useEffect(() => {
    api.iller().then(l => { setIllerTam(l); return l }).then(l => setIller(l.map(x => x.il).sort((a, b) => a.localeCompare(b, 'tr'))))
      .catch(e => setHata(e.message))
  }, [])

  useEffect(() => {
    localStorage.setItem('il', il)
    setHata('')
    const ilKaydi = illerTam.find(x => x.il === il)
    if (ilKaydi) { setIlceler([ilKaydi]); setMerkez(ilKaydi) }
    api.ilceler(il).then(l => {
      const norm = l.map(x => ({ ...x, ilce: x.ilce || x.il }))
      norm.sort((a, b) => (a.ilce === il ? -1 : b.ilce === il ? 1 : a.ilce.localeCompare(b.ilce, 'tr')))
      setIlceler(norm)
      setMerkez(norm.find(x => x.ilce.toLowerCase() === il.toLowerCase()) || norm[0])
    }).catch(e => setHata('İlçeler alınamadı: ' + e.message))
  }, [il, illerTam])

  const yukle = async () => {
    if (!merkez) return
    setYuk(true); setHata('')
    try {
      const [s, g, h] = await Promise.all([
        api.sonDurum(merkez.merkezId),
        api.gunluk(merkez.gunlukTahminIstNo),
        api.saatlik(merkez.saatlikTahminIstNo),
      ])
      setData({ s: s[0], g: g[0], h: h[0]?.tahmin || [] })
    } catch (e) { setHata(e.message) }
    setYuk(false)
  }
  useEffect(() => { yukle() }, [merkez])

  const s = data?.s, g = data?.g
  const [ik, ad] = hadise(s?.hadiseKodu)

  return (
    <div className="app">
      <header>
        <select value={il} onChange={e => setIl(e.target.value)}>
          {(iller.length ? iller : [il]).map(i => <option key={i}>{i}</option>)}
        </select>
        <select value={merkez?.merkezId || ''} onChange={e => setMerkez(ilceler.find(x => String(x.merkezId) === e.target.value))}>
          {ilceler.map(x => <option key={x.merkezId} value={x.merkezId}>{x.ilce || x.il}</option>)}
        </select>
        <button onClick={yukle} disabled={yuk}>{yuk ? '…' : '⟳'}</button>
      </header>

      {hata && <p className="hata">⚠️ {hata}</p>}

      {s && (
        <>
          <section className="ana">
            <div className="ikon">{ik}</div>
            <div className="derece">{fmt(s.sicaklik)}°</div>
            <div className="ad">{ad}</div>
            <div className="zaman">Güncelleme: {s.veriZamani ? saat(s.veriZamani) : '—'}</div>
          </section>

          <section className="grid">
            <Kutu t="Nem" v={`%${fmt(s.nem)}`} />
            <Kutu t="Rüzgar" v={`${fmt(s.ruzgarHiz)} km/s ${yon(s.ruzgarYon)}`} />
            <Kutu t="Basınç" v={`${fmt(s.aktuelBasinc)} hPa`} />
            <Kutu t="Görüş" v={s.gorus > 0 ? `${s.gorus} m` : '—'} />
            <Kutu t="Yağış (son)" v={`${fmt(s.rrr24Yagis ?? s.yagis00Now)} mm`} />
            <Kutu t="Hissedilen" v={s.hissedilenSicaklik != null ? `${fmt(s.hissedilenSicaklik)}°` : '—'} />
          </section>
        </>
      )}

      {data?.h.length > 0 && (
        <>
          <h3>Saatlik</h3>
          <div className="yatay">
            {data.h.slice(0, 24).map(x => (
              <div className="saatlik" key={x.tarih}>
                <small>{saat(x.tarih)}</small>
                <span>{hadise(x.hadise)[0]}</span>
                <b>{fmt(x.sicaklik)}°</b>
                <small>💧{fmt(x.nem)}</small>
                <small>💨{fmt(x.ruzgarHizi)}</small>
              </div>
            ))}
          </div>
        </>
      )}

      {g && (
        <>
          <h3>5 Günlük</h3>
          {[1, 2, 3, 4, 5].map(n => g['tarihGun' + n] || g['hadiseGun' + n] ? (
            <div className="gunluk" key={n}>
              <span className="gtarih">{g['tarihGun' + n] ? gun(g['tarihGun' + n]) : 'Gün ' + n}</span>
              <span>{hadise(g['hadiseGun' + n])[0]}</span>
              <span className="gderece"><b>{fmt(g['enYuksekGun' + n])}°</b> / {fmt(g['enDusukGun' + n])}°</span>
              <small>💧%{fmt(g['enDusukNemGun' + n])}-{fmt(g['enYuksekNemGun' + n])} 💨{fmt(g['ruzgarHizGun' + n])}</small>
            </div>
          ) : null)}
        </>
      )}
      <footer>Kaynak: MGM</footer>
    </div>
  )
}

const Kutu = ({ t, v }) => <div className="kutu"><small>{t}</small><b>{v}</b></div>
