import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Visitor } from './Visitor';
import { CARD_HEIGHT, CARD_WIDTH, describeCard, drawCard, loadAssets, type CardAssets } from './card';
import { MESSAGES, type Language } from './i18n';
import { ICONS } from './icons';
import { Badges, Rooms } from './Lists';
import { drawHotelSprite } from './scene';
import {
  cardsFor, fromHash, HOTELS, isHotel, lookUp, LookupError, SAMPLE, toHash, yearsSince, type Hotel, type LookupErrorCode, type CardKind, type Profile,
} from './profile';

type View = 'rooms' | 'badges' | 'card';
const VIEWS = [['rooms', 'bed'], ['badges', 'star'], ['card', 'card']] as const;

const toBlob = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('empty image'))), 'image/png');
  });

export function App() {
  const [language, setLanguage] = useState<Language>(() => (navigator.language.startsWith('tr') ? 'tr' : 'en'));
  const [hotel, setHotel] = useState<Hotel>('com.tr');
  const [name, setName] = useState('');
  const [profile, setProfile] = useState<Profile>(SAMPLE);
  const [error, setError] = useState<LookupErrorCode | null>(null);
  const [loading, setLoading] = useState(false);
  const [kind, setKind] = useState<CardKind>('hotel');
  const [loaded, setLoaded] = useState<{ profile: Profile; assets: CardAssets; complete: boolean } | null>(null);
  const [notice, setNotice] = useState<'copied' | 'copyFailed' | 'saveFailed' | null>(null);
  const [view, setView] = useState<View>('card');
  const [minimized, setMinimized] = useState(false);
  const [closed, setClosed] = useState(false);
  const slotRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<AbortController | null>(null);

  const messages = MESSAGES[language];
  const isSample = profile === SAMPLE;
  const cards = cardsFor(profile);
  const visible = loaded?.profile === profile && !loading;
  const ready = visible && loaded.complete;
  const avatar = loaded?.profile === profile ? loaded.assets.avatar : null;
  const avatarMissing = ready && Boolean(profile.figure) && !loaded.assets.avatar;

  const openFromAddress = useCallback(async () => {
    requestRef.current?.abort();
    setError(null);
    setNotice(null);
    const target = fromHash(location.hash);
    if (!target) {
      setLoading(false);
      setProfile(SAMPLE);
      setKind('hotel');
      return;
    }
    const request = new AbortController();
    requestRef.current = request;
    setHotel(target.hotel);
    setName(target.name);
    setLoading(true);
    try {
      const found = await lookUp(target.hotel, target.name, request.signal);
      if (!request.signal.aborted) {
        setProfile(found);
        setKind('hotel');
      }
    } catch (caught) {
      if (!request.signal.aborted) setError(caught instanceof LookupError ? caught.code : 'network');
    } finally {
      if (!request.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void openFromAddress();
    const onNavigate = () => void openFromAddress();
    window.addEventListener('popstate', onNavigate);
    return () => {
      window.removeEventListener('popstate', onNavigate);
      requestRef.current?.abort();
    };
  }, [openFromAddress]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    let current = true;
    const keep = (assets: CardAssets, complete: boolean) => {
      if (current) setLoaded({ profile, assets, complete });
    };
    void loadAssets(profile, (draft) => keep(draft, false)).then((assets) => {
      keep(assets, true);
      // On phones the lobby sits below the form.
      if (current && profile !== SAMPLE) slotRef.current?.scrollIntoView({ block: 'nearest' });
    });
    return () => {
      current = false;
    };
  }, [profile]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx && loaded) drawCard(ctx, kind, { ...loaded, messages, language });
  }, [loaded, kind, messages, language]);

  function submit(event: FormEvent) {
    event.preventDefault();
    const wanted = name.trim();
    if (!wanted) return;
    history.pushState(null, '', toHash(hotel, wanted));
    void openFromAddress();
  }

  function open(next: View) {
    setView(next);
    dialogRef.current?.showModal();
  }

  async function saveImage(share: boolean) {
    if (!canvasRef.current) return;
    setNotice(null);
    try {
      const blob = await toBlob(canvasRef.current);
      const fileName = `${profile.name.replace(/[^\p{L}\p{N}_-]+/gu, '_') || 'habbo'}-${messages.cards[kind].toLocaleLowerCase(language).replaceAll(' ', '-')}.png`;
      if (share) {
        await navigator.share({ files: [new File([blob], fileName, { type: 'image/png' })] });
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = Object.assign(document.createElement('a'), { href: url, download: fileName });
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch (caught) {
      // Closing the share sheet is not an error.
      if (!(caught instanceof DOMException && caught.name === 'AbortError')) setNotice('saveFailed');
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(new URL(toHash(profile.hotel, profile.name), location.href).href);
      setNotice('copied');
    } catch {
      setNotice('copyFailed');
    }
  }

  const canShare =
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [new File([''], 'card.png', { type: 'image/png' })] });

  const years = profile.memberSince && yearsSince(profile.memberSince, new Date());
  const number = new Intl.NumberFormat(language);
  const hotelPicture = useMemo(
    () => drawHotelSprite(years === null ? 'curtains' : { lit: years }, messages.card.sign),
    [years, messages],
  );

  return (
    <>
      <div className="stage">
        <header>
          <button className="brand" type="button" aria-expanded={!closed && !minimized} onClick={() => { setClosed(false); setMinimized(false); }}><img src={ICONS.key} alt="" />Otel Anıları</button>
          <div className="languages" role="group" aria-label={messages.language}>
            {(['tr', 'en'] as const).map((item) => (
              <button key={item} type="button" aria-pressed={item === language} aria-label={item === 'tr' ? 'Türkçe' : 'English'} onClick={() => setLanguage(item)}>
                {item.toUpperCase()}
              </button>
            ))}
          </div>
        </header>

        <main>
          <section className="window form" hidden={closed}>
            <div className="bar">
              <img src={ICONS.key} alt="" />
              <span>Otel Anıları</span>
              <button type="button" aria-expanded={!minimized} aria-label={minimized ? messages.showForm : messages.hideForm} onClick={() => setMinimized(!minimized)}>
                {minimized ? '+' : '–'}
              </button>
              <button type="button" aria-label={messages.close} onClick={() => setClosed(true)}>×</button>
            </div>
            <div className="body" hidden={minimized}>
              <h1>{messages.title}</h1>
              <p>{messages.intro}</p>
              <form onSubmit={submit}>
                <label htmlFor="name">{messages.name}</label>
                <input id="name" placeholder={SAMPLE.name} value={name} onChange={(event) => setName(event.target.value)} maxLength={32} required autoComplete="off" autoCapitalize="none" spellCheck={false} />
                <label htmlFor="hotel">{messages.hotel}</label>
                <select id="hotel" value={hotel} onChange={(event) => isHotel(event.target.value) && setHotel(event.target.value)}>
                  {HOTELS.map((item) => (
                    <option key={item} value={item}>Habbo.{item}</option>
                  ))}
                </select>
                <button type="submit" className="gold" disabled={loading}>{loading ? messages.loading : `${messages.submit} →`}</button>
              </form>
              <p className="error" role="alert">{error && messages.errors[error]}</p>
              <p className="safe"><img src={ICONS.lock} alt="" />{messages.noPassword}</p>
            </div>
          </section>

          <div className="slot-area" ref={slotRef}>
            <Visitor avatar={avatar} />
          </div>

          <section className="summary" aria-busy={!visible}>
            <span className="portrait"><Visitor avatar={avatar} /></span>
            <div className="who">
              <h2>{profile.name}</h2>
              <p className="years">{years === null ? messages.card.unknown : messages.card.years(years)}</p>
              <p>{isSample ? messages.sampleShort : profile.memberSince && new Intl.DateTimeFormat(language, { dateStyle: 'long', timeZone: 'UTC' }).format(profile.memberSince)}</p>
            </div>
            <img className="hotel" src={hotelPicture} alt="" />
            {profile.counts ? (
              <ul>
                <li><img src={ICONS.star} alt="" /><b>{number.format(profile.counts.badges)}</b> {messages.card.badges}</li>
                <li><img src={ICONS.heart} alt="" /><b>{number.format(profile.counts.friends)}</b> {messages.card.friends}</li>
                <li><img src={ICONS.bed} alt="" /><b>{number.format(profile.counts.rooms)}</b> {messages.card.rooms}</li>
              </ul>
            ) : <p className="note">{messages.privateNote}</p>}
            <button type="button" className="gold" onClick={() => open('card')}>{messages.openCards}</button>
          </section>
        </main>

        <nav aria-label={messages.menu}>
          {VIEWS.map(([item, icon]) => (
            <button key={item} type="button" onClick={() => open(item)}>
              <img src={ICONS[icon]} alt="" />
              {messages.dock[item]}
            </button>
          ))}
        </nav>
      </div>

      <dialog ref={dialogRef} className="window" aria-labelledby="dialog-title" onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}>
        <div className="bar">
          <img src={ICONS[view === 'rooms' ? 'bed' : view === 'badges' ? 'star' : 'card']} alt="" />
          <span id="dialog-title">{messages.dock[view]} <b>{profile.name}</b></span>
          <button type="button" aria-label={messages.close} onClick={() => dialogRef.current?.close()}>×</button>
        </div>
        <div className="body">
          {view === 'rooms' && <Rooms profile={profile} messages={messages} language={language} />}
          {view === 'badges' && <Badges key={`${profile.hotel}/${profile.name}`} profile={profile} messages={messages} />}
          {/* Stays in the page while hidden, because the cards are drawn on this canvas. */}
          <div className="cards" hidden={view !== 'card'} aria-busy={!visible}>
            {cards.length > 1 && (
              <div className="tabs" role="group" aria-label={messages.cardList}>
                {cards.map((item) => (
                  <button key={item} type="button" className="plain" aria-pressed={item === kind} onClick={() => setKind(item)}>
                    {messages.cards[item]}
                  </button>
                ))}
              </div>
            )}
            <canvas ref={canvasRef} width={CARD_WIDTH} height={CARD_HEIGHT} role="img" aria-label={describeCard(kind, profile, messages, language)} />
            <div className="side">
              <p>
                {isSample ? messages.sample : !profile.counts && messages.privateNote} {kind === 'hotel' && profile.memberSince && messages.windows}
              </p>
              {profile.counts && !profile.activity && <p>{messages.activityMissing}</p>}
              {visible && !ready && <p>{messages.avatarLoading}</p>}
              {avatarMissing && <p>{messages.avatarMissing}</p>}
              <div className="actions">
                <button type="button" className="gold" disabled={!ready} onClick={() => void saveImage(false)}>{messages.download}</button>
                {canShare && <button type="button" className="plain" disabled={!ready} onClick={() => void saveImage(true)}>{messages.share}</button>}
                {!isSample && <button type="button" className="plain" onClick={() => void copyLink()}>{messages.copy}</button>}
              </div>
              <p role="status">{notice && messages[notice]}</p>
            </div>
          </div>
        </div>
      </dialog>

      <footer>
        <p>{messages.disclaimer}</p>
        <p>{messages.privacy}</p>
      </footer>
    </>
  );
}
