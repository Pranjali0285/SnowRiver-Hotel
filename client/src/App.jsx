import { useEffect, useState } from 'react'
import './index.css'
const img = n => new URL(`./assets/${n}`, import.meta.url).href
const TBC = '[to confirm]'
const NAV = [['about','About'],['rooms','Rooms'],['restaurant','Restaurant'],['gallery','Gallery'],['contact','Contact']]
// Fill in real details here. Room E (penguin room) is left out until a better photo exists.
const ROOMS = [
  { name: `Room name ${TBC}`, pics: ['room-a-1','room-a-2'], alt: 'Room with blue curtains and a tufted brown headboard' },
  { name: `Room name ${TBC}`, pics: ['room-b-1','room-b-2'], alt: 'Stone-walled room with a wooden staircase' },
  { name: `Room name ${TBC}`, pics: ['room-c-1','room-c-2'], alt: 'Room with a navy headboard and blue walls' },
  { name: `Room name ${TBC}`, pics: ['room-d-1'], alt: 'Room with an arched wooden headboard' },
]
const DISHES = [['dish-pancakes','Banana pancakes','Pancakes with banana and syrup, served with a mountain view'],['dish-momos','Momos','Steamed momos with three dipping sauces'],['dish-eggs-toast','Eggs & toast','Fried eggs with grilled toast and coffee']]
const GALLERY = [['gallery-lobby','Lobby with wooden staircase'],['gallery-terrace','Terrace seating with mountain view'],['room-c-2','Room interior'],['about-lobby','Lobby and fireplace'],['room-b-2','Stone-walled room'],['restaurant-2','Dining room']]

const Divider = ({ top, bottom }) => (
  <div className="divider" style={{ background: top }}>
    <svg viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
      <path fill={bottom} opacity=".4" d="M0 70C120 40 200 20 300 38C400 56 460 30 560 14C660-2 720 40 820 52C920 64 1000 22 1100 18C1200 14 1300 50 1440 36V120H0Z" />
      <path fill={bottom} d="M0 92C100 80 180 62 280 72C380 82 440 98 560 90C680 82 740 56 860 62C980 68 1040 96 1160 92C1280 88 1360 70 1440 76V120H0Z" />
      <path fill="none" stroke="#b8975a" strokeWidth="1.6" vectorEffect="non-scaling-stroke" opacity=".85" d="M0 92C100 80 180 62 280 72C380 82 440 98 560 90C680 82 740 56 860 62C980 68 1040 96 1160 92C1280 88 1360 70 1440 76" />
    </svg>
  </div>
)

const Icon = ({ d }) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
const today = () => new Date().toISOString().slice(0, 10)

function BookingBar() {
  const [inD, setIn] = useState(''), [outD, setOut] = useState(''), [guests, setGuests] = useState(2)
  // TODO: send inD / outD / guests to the booking API when the backend is connected
  const submit = e => { e.preventDefault(); document.getElementById('rooms')?.scrollIntoView({ behavior: 'smooth' }) }
  return (
    <form className="book" onSubmit={submit}>
      <label><span><Icon d="M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1z" />Check in</span>
        <input type="date" required min={today()} value={inD} onChange={e => { setIn(e.target.value); if (outD && e.target.value >= outD) setOut('') }} /></label>
      <label><span><Icon d="M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1z" />Check out</span>
        <input type="date" required min={inD || today()} value={outD} onChange={e => setOut(e.target.value)} /></label>
      <label><span><Icon d="M16 8a4 4 0 11-8 0 4 4 0 018 0zM4 21a8 8 0 0116 0" />Guests</span>
        <input type="number" min="1" value={guests} onChange={e => setGuests(e.target.value)} /></label>
      <button className="btn" type="submit">Check availability</button>
    </form>
  )
}

function Header() {
  const [solid, setSolid] = useState(false), [open, setOpen] = useState(false)
  useEffect(() => { const f = () => setSolid(window.scrollY > 60); f(); window.addEventListener('scroll', f); return () => window.removeEventListener('scroll', f) }, [])
  return (
    <header className={`hdr ${solid || open ? 'solid' : ''}`}>
      <a href="#top" className="brand"><img src={img('logo.png')} alt="Snow River Hotel, Manali" /></a>
      <button className="burger" aria-label="Menu" onClick={() => setOpen(!open)}><span /><span /></button>
      <nav className={open ? 'open' : ''}>
        {NAV.map(([id, l]) => <a key={id} href={`#${id}`} onClick={() => setOpen(false)}>{l}</a>)}
        <a href="#contact" className="btn sm" onClick={() => setOpen(false)}>Book now</a>
      </nav>
    </header>
  )
}

function Room({ r }) {
  const [i, setI] = useState(0)
  return (
    <article className="room">
      <div className="frame"><img src={img(r.pics[i] + '.jpeg')} alt={r.alt} loading="lazy" /></div>
      {r.pics.length > 1 && <div className="thumbs">{r.pics.map((p, k) => <button key={p} className={k === i ? 'on' : ''} onClick={() => setI(k)} aria-label={`Photo ${k + 1}`}><img src={img(p + '.jpeg')} alt="" /></button>)}</div>}
      <h3>{r.name}</h3>
      <p className="meta">Beds & capacity {TBC}</p>
      <div className="row"><span>From ₹{TBC} / night</span><a href="#contact" className="link">Enquire →</a></div>
    </article>
  )
}

export default function App() {
  return (
    <div id="top">
      <Header />
      <section className="hero" style={{ backgroundImage: `url(${img('hero.jpeg')})` }}>
        <div className="shade" />
        <div className="hero-in">
          <span className="pill">Manali · Himachal Pradesh</span>
          <h1>Where the mountains<br />come to your window</h1>
          <p className="lead">A mountain stay of stone, wood and snow-peak views.</p>
          <BookingBar />
        </div>
      </section>
      <Divider top="var(--forest-d)" bottom="var(--ivory)" />

      <section id="about" className="sec ivory">
        <div className="wrap split">
          <div className="pair"><img className="a" src={img('about-view.jpeg')} alt="Balcony view over the valley and snow peaks" loading="lazy" /><img className="b" src={img('about-lobby.jpeg')} alt="Lobby with stone fireplace and carved wood" loading="lazy" /></div>
          <div>
            <p className="eyebrow gold">About us</p>
            <h2>A quiet home in the valley</h2>
            <p>Snow River Hotel sits above the Manali valley, with the river below and snow peaks beyond. Inside, stone walls, wood panelling and a fireplace lobby keep things warm when the weather turns.</p>
            <p>About text {TBC}: add your story, your family, and what guests should expect.</p>
          </div>
        </div>
      </section>
      <Divider top="var(--ivory)" bottom="var(--ivory-d)" />

      <section id="rooms" className="sec ivory-d">
        <div className="wrap">
          <p className="eyebrow gold center">Stay</p><h2 className="center">Our rooms</h2>
          <div className="rooms">{ROOMS.map((r, k) => <Room key={k} r={r} />)}</div>
        </div>
      </section>
      <Divider top="var(--ivory-d)" bottom="var(--forest)" />

      <section id="restaurant" className="sec forest">
        <div className="wrap">
          <div className="split rev">
            <div className="frame wide"><img src={img('restaurant-1.jpeg')} alt="Wooden dining room" loading="lazy" /></div>
            <div><p className="eyebrow gold">Dine</p><h2>The restaurant</h2><p>Wooden tables, warm light and food served with the mountains in view. Restaurant name, cuisine and timings {TBC}.</p></div>
          </div>
          <div className="dishes">{DISHES.map(([f, t, d]) => <figure key={f}><div className="frame tall"><img src={img(f + '.jpeg')} alt={t} loading="lazy" /></div><figcaption><b>{t}</b><span>{d}</span></figcaption></figure>)}</div>
        </div>
      </section>
      <Divider top="var(--forest)" bottom="var(--ivory)" />

      <section id="gallery" className="sec ivory">
        <div className="wrap">
          <p className="eyebrow gold center">Gallery</p><h2 className="center">A look around</h2>
          <div className="grid">
            {GALLERY.map(([f, a]) => <div className="frame" key={f}><img src={img(f + '.jpeg')} alt={a} loading="lazy" /></div>)}
            <div className="frame"><video src={img('gallery-video.mp4')} autoPlay muted loop playsInline aria-label="Video of Snow River Hotel" /></div>
          </div>
        </div>
      </section>
      <Divider top="var(--ivory)" bottom="var(--forest-d)" />

      <footer id="contact" className="foot">
        <div className="wrap fgrid">
          <div><img className="flogo" src={img('logo.png')} alt="Snow River Hotel, Manali" /><p>Manali, Himachal Pradesh</p></div>
          <div><h4>Contact</h4><p>Phone {TBC}</p><p>Email {TBC}</p><p>Address {TBC}</p></div>
          <div><h4>Explore</h4>{NAV.slice(0, 4).map(([id, l]) => <a key={id} href={`#${id}`}>{l}</a>)}</div>
        </div>
        <p className="copy">© {new Date().getFullYear()} Snow River Hotel, Manali</p>
      </footer>
    </div>
  )
}
