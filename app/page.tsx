"use client";
import { useState, useEffect, useRef, useMemo } from "react";
import {
  Download,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  Plus,
  BookOpen,
  BookMarked,
  PanelLeft,
  History,
  MessageSquare,
  Trash2,
  Moon,
  Sun,
  Send,
  Search,
  X,
  Fuel,
  ScanLine,
  Files,
  Settings2,
  ChevronDown,
  ChevronRight,
  Layers,
  Check,
  Menu,
  Copy,
  Library,
  ArrowLeft,
} from "lucide-react";
import {
  docs,
  find,
  byId,
  prompts,
  type Doc,
} from "../lib/search";
import { visual } from "../lib/visual";
import { screenRequest } from "../lib/screens";

function Slide({ doc, he, open }: { doc: Doc; he: boolean; open: (id: string) => void }) {
  const [zoom, setZoom] = useState(false);
  const image = useMemo(() => visual(doc, he), [doc, he]);
  const kind = image.original
    ? doc.redacted
      ? he ? "שקופית עם פרטים מוסתרים" : "Слайд с закрытыми данными"
      : he ? "שקופית מקורית" : "Оригинал слайда"
    : he ? "המחשה על פי הטקסט" : "Иллюстрация по тексту";
  const zoomLabel = zoom ? (he ? "הקטנה" : "Уменьшить") : (he ? "הגדלה" : "Увеличить");
  const ext = image.original ? image.src.split(";")[0].split("/")[1] : "svg";
  const prev = byId[doc.k + (doc.n - 1)];
  const next = byId[doc.k + (doc.n + 1)];
  const Back = he ? ChevronRight : ChevronLeft;
  const Forward = he ? ChevronLeft : ChevronRight;
  return (
    <figure className="slide">
      <figcaption>
        <button disabled={!prev} onClick={() => open(prev.id)}
          aria-label={he ? "השקופית הקודמת" : "Предыдущий слайд"}><Back size={19}/></button>
        <span>{kind}</span>
        <button disabled={!next} onClick={() => open(next.id)}
          aria-label={he ? "השקופית הבאה" : "Следующий слайд"}><Forward size={19}/></button>
      </figcaption>
      <div className="slideWindow" key={String(zoom)}>
        <button className={zoom ? "enlarged" : ""} aria-label={zoomLabel}
          aria-pressed={zoom} onClick={() => setZoom(!zoom)}>
          <img src={image.src} alt={kind + " · " + (he ? doc.file : doc.title) + " · " + doc.n}/>
        </button>
      </div>
      <div className="slideActions">
        <button onClick={() => setZoom(!zoom)}>
          {zoom ? <ZoomOut size={17}/> : <ZoomIn size={17}/>} {zoomLabel}
        </button>
        <a href={image.src} download={doc.id + (image.original ? doc.redacted ? "-redacted" : "" : "-illustration") + "." + ext}>
          <Download size={17}/> {he ? "הורדת תמונה" : "Скачать картинку"}
        </a>
      </div>
    </figure>
  );
}

type Turn = { q: string; a: string; ids: string[]; rtl: boolean };
type Chat = { id: number; turns: Turn[] };

function answer(text: string, he: boolean): Turn {
    const rtl =
      (/[א-ת]/.test(text) && !/[а-яё]/i.test(text)) ||
      (!/[а-яёא-ת]/i.test(text) && he);
    const local = find(text, rtl);
    const a =
      local.msg ||
      (!local.list.length
        ? rtl
          ? "לא נמצאה התאמה. ציינו מערכת או קוד שגיאה."
          : "Совпадений нет. Уточните название системы или код ошибки."
        : rtl
          ? "מקורות מתאימים במאגר"
          : "Подходящие материалы из базы. Откройте источник, чтобы прочитать оригинал.");
    const ids = (local.gallery ? local.list : local.list.slice(0, local.msg ? 1 : 5)).map(x => x.id);
    return { q: text, a, ids, rtl };
}

function ScreenGallery({ turn, open }: { turn: Turn; open: (id: string) => void }) {
  const [selected, select] = useState(0);
  const gallery = screenRequest(turn.q);
  if (!gallery) return null;
  const screen = gallery.screens[selected] ?? gallery.screens[0];
  const doc = byId[screen.id];
  const [x, y, right, bottom] = screen.rect;
  const width = right - x, height = bottom - y;
  const rtl = turn.rtl;
  const label = rtl ? screen.he : screen.ru;
  const source = gallery.name + " · " + (rtl ? "שקופית " : "Слайд ") + doc.n;
  return (
    <div className="screens" dir={rtl ? "rtl" : "ltr"}>
      {gallery.screens.length > 1 && (
        <div className="screenTabs" role="group" aria-label={gallery.name}>
          {gallery.screens.map((item, i) => (
            <button key={item.id} aria-pressed={item.id === screen.id} onClick={() => select(i)}>
              {rtl ? item.he : item.ru}
            </button>
          ))}
        </div>
      )}
      <button className="screenPreview" onClick={() => open(doc.id)}
        data-slide={doc.id} aria-label={source + " · " + label}>
        <span className="screenCrop" dir="ltr" style={{
          aspectRatio: width + " / " + height,
          width: (43 * width / height) + "dvh",
        }}>
          <img alt={gallery.name + " · " + label} src={visual(doc, rtl).src}
            loading="lazy" style={{
              width: (40000 / width) + "%",
              left: (-100 * x / width) + "%",
              top: (-100 * y / height) + "%",
            }}/>
        </span>
        <span className="screenCaption">
          <bdi dir={rtl ? "rtl" : "ltr"}>{source}</bdi>
          {doc.redacted && <span>{rtl ? "חלק מהפרטים הוסתרו" : "Часть данных скрыта"}</span>}
          <ZoomIn size={18}/>
        </span>
      </button>
    </div>
  );
}

const icons = [Fuel, ScanLine, Files];
export default function Page() {
  const local = location.protocol === "file:";
  const [install, installSet] = useState<any>(null);
  const [cached, cacheSet] = useState(false);
  useEffect(() => {
    if (local) return;
    const offer = (e: Event) => {
      e.preventDefault();
      installSet(e);
    };
    window.addEventListener("beforeinstallprompt", offer);
    if ("serviceWorker" in navigator)
      navigator.serviceWorker
        .register("./sw.js")
        .then(() => navigator.serviceWorker.ready)
        .then(() => cacheSet(true))
        .catch(() => {});
    return () => window.removeEventListener("beforeinstallprompt", offer);
  }, []);

  const [he, H] = useState(false),
    [dark, D] = useState(false),
    [small, S] = useState(false),
    [mob, M] = useState(false);
  const [chats, C] = useState<Chat[]>([]),
    [id, I] = useState(location.hash === "#cvs" ? -1 : 0),
    [view, V] = useState("chat"),
    [filter, F] = useState(""),
    [book, B] = useState("");
  const [q, Q] = useState(""),
    [warn, E] = useState(""),
    [modal, O] = useState(""),
    [copy, Y] = useState(-1),
    [save, L] = useState(false),
    [restored, setRestored] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null),
    last = useRef<HTMLDivElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const t = (r: string, h: string) => (he ? h : r);
  const thread = id === -1
    ? [answer(t("Как выглядит интерфейс CVS?", "איך נראה ממשק CVS?"), he)]
    : chats.find((c) => c.id === id)?.turns || [];
  const welcome = view === "chat" && !thread.length;
  const menu = [
    t("Консультация", "ייעוץ"),
    t("База знаний", "מאגר ידע"),
    t("Словарь", "מילון"),
  ];
  const nav = ["chat", "base", "terms"];
  const books = docs.filter((x) => x.n === 1 && x.k !== "glossary");
  const terms = docs.filter((d) => d.k === "glossary").length;
  const scope = "roseman:" + location.pathname.replace(/index[.]html$/, "");
  const stats = t(
    "Презентаций: " +
      books.length +
      " · Слайдов: " +
      (docs.length - terms) +
      " · Терминов: " +
      terms,
    "מצגות: " +
      books.length +
      " · שקופיות: " +
      (docs.length - terms) +
      " · מונחים: " +
      terms,
  );
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(scope) || "{}");
      H(!!s.he);
      D(!!s.dark);
      if (s.save && Array.isArray(s.chats)) {
        L(true);
        const valid = s.chats.filter((c: Chat) =>
          Array.isArray(c.turns) && c.turns.length > 0 &&
          c.turns.every((x) => Array.isArray(x.ids) && x.ids.every((i) => byId[i])),
        );
        // Rebuild older visual answers that only pointed to a glossary entry.
        C(valid.map((c: Chat) => ({
          ...c,
          turns: c.turns.map(v => screenRequest(v.q) ? answer(v.q, v.rtl) : v),
        })));
      }
    } catch {
      // The bundled knowledge base also works with browser storage disabled.
    } finally {
      setRestored(true);
    }
  }, []);
  useEffect(() => {
    document.documentElement.lang = he ? "he" : "ru";
    if (!restored) return;
    try {
      localStorage.setItem(
        scope,
        JSON.stringify({
          chats: save ? chats : [],
          he,
          dark,
          save,
        }),
      );
    } catch {}
  }, [chats, he, dark, save, restored]);
  function clearHistory() {
    C([]);
    L(false);
    go("chat");
    O("");
  }
  useEffect(() => {
    if (modal) dialog.current?.showModal();
    else dialog.current?.close();
  }, [modal]);
  useEffect(() => {
    const current = last.current?.previousElementSibling;
    if (current?.querySelector(".screens")) current.scrollIntoView({ block: "start" });
    else last.current?.scrollIntoView({ block: "end" });
  }, [id, view, thread.length, thread.at(-1)?.q]);
  function go(v: string, c = 0) {
    if (id === -1 && !local) history.replaceState(null, "", location.pathname + location.search);
    V(v);
    I(c);
    F("");
    B("");
    Q("");
    M(false);
    E("");
    if (v === "chat") setTimeout(() => box.current?.focus(), 80);
  }
  function remove(x: number) {
    C(chats.filter((c) => c.id !== x));
    if (id === x) I(0);
  }
  function label(d: Doc) {
    return d.k === "glossary"
      ? t("Словарь · Глава ", "מילון · פרק ") + d.n
      : (he ? d.file.replace(".pptx", "") : d.book) +
          t(" · Слайд ", " · שקופית ") +
          d.n;
  }
  function source(d: Doc) {
    return (
      <button className="source" key={d.id} onClick={() => O(d.id)}>
        <BookOpen size={16} />
        <span>{label(d)}</span>
      </button>
    );
  }

  function submit(value = q) {
    const text = value.trim();
    if (!text) return;
    if (id === -1 && !local) history.replaceState(null, "", location.pathname + location.search);
    const turn = answer(text, he);
    const cid = id > 0 ? id : Date.now();
    C(
      [
        {
          id: cid,
          turns: [...thread, turn].slice(-40),
        },
        ...chats.filter((c) => c.id !== cid),
      ].slice(0, 30),
    );
    I(cid);
    Q("");
    E("");
    if (box.current) box.current.style.height = "";
  }
  const section = books.find((x) => x.k === book);
  const entries = (filter.trim() ? find(filter).list : docs).filter((d) =>
    view === "terms"
      ? d.k === "glossary"
      : d.k !== "glossary" && (!book || d.k === book),
  );
  const chosen = byId[modal];
  const composer = (
    <div className="composeArea">
      {warn && <p role="alert">{warn}</p>}
      <div className="composer">
        <textarea
          ref={box}
          rows={1}
          dir="auto"
          value={q}
          maxLength={4000}
          onChange={(e) => {
            Q(e.target.value);
            e.target.style.height = "auto";
            e.target.style.height = Math.min(e.target.scrollHeight, 150) + "px";
          }}
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing
            ) {
              e.preventDefault();
              submit();
            }
          }}
          placeholder={t(
            "Задайте вопрос по работе АЗС…",
            "כתבו שאלה על מערכות התחנה…",
          )}
        />
        <div className="row">
          <button className="mode" onClick={() => O("settings")}>
            <Search size={16} />
            {t("Поиск по базе", "חיפוש במאגר")}
            <ChevronDown size={13} />
          </button>
          <button
            className="send"
            aria-label={t("Отправить", "שליחה")}
            disabled={!q.trim()}
            onClick={() => submit()}
          >
            <Send size={19} />
          </button>
        </div>
      </div>
    </div>
  );
  return (
    <div
      className={
        "app" +
        (dark ? " dark" : "") +
        (small ? " small" : "") +
        (mob ? " show" : "")
      }
      dir={he ? "rtl" : "ltr"}
    >
      {mob && (
        <button className="shade" aria-label="Close" onClick={() => M(false)} />
      )}
      <aside>
        <div className="brand" dir="ltr">
          <img src="/favicon.svg" width="35" height="35" alt="" />
          <strong>
            Roseman <b>Expert</b>
          </strong>
        </div>
        <button className="new" onClick={() => go("chat")}>
          <Plus size={19} />
          {t("Новый чат", "שיחה חדשה")}
        </button>
        {[
          [BookOpen, 1],
          [BookMarked, 2],
        ].map(([I, n]: any) => (
          <button
            className={"link " + (view === nav[n] ? "active" : "")}
            key={n}
            onClick={() => go(nav[n])}
          >
            <I size={19} />
            {menu[n]}
          </button>
        ))}
        <div className="rec">
          <History size={16} />
          {t("История чатов", "היסטוריית שיחות")}
        </div>
        <div className="chats">
          {!chats.length && (
            <p>
              {t("Здесь появятся ваши консультации", "השיחות שלכם יוצגו כאן")}
            </p>
          )}
          {chats.map((c) => (
            <div
              className={"line " + (c.id === id ? "active" : "")}
              key={c.id}
            >
              <button onClick={() => go("chat", c.id)}>
                <MessageSquare size={15} />
                <span dir="auto">{c.turns[0].q}</span>
              </button>
              <button
                aria-label={t("Удалить", "מחיקה")}
                onClick={() => remove(c.id)}
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
        {!local && (
          <button
            className="link"
            onClick={() => {
              O("download");
              M(false);
            }}
          >
            <Download size={19} />
            {t("Скачать приложение", "הורדת היישום")}
          </button>
        )}
        <button className="link settings" onClick={() => O("settings")}>
          <Settings2 size={19} />
          {t("Настройки", "הגדרות")}
        </button>
      </aside>
      <main>
        <header>
          <button
            className="desktop"
            aria-label="Sidebar"
            onClick={() => S(!small)}
          >
            <PanelLeft size={20} />
          </button>
          <button
            className="mobile"
            aria-label="Menu"
            onClick={() => M(true)}
          >
            <Menu size={21} />
          </button>
          <span>{menu[nav.indexOf(view)]}</span>
          {!local && (
            <button
              className="getapp"
              aria-label={t("Скачать приложение", "הורדת היישום")}
              onClick={() => O("download")}
            >
              <Download size={18} />
              <span>{t("Скачать", "הורדה")}</span>
            </button>
          )}
          <div className="lang" dir="ltr">
            <button className={!he ? "on" : ""} onClick={() => H(false)}>
              RU
            </button>
            <button className={he ? "on" : ""} onClick={() => H(true)}>
              HE
            </button>
          </div>
          <button
            aria-label={t("Сменить тему", "שינוי ערכת צבעים")}
            onClick={() => D(!dark)}
          >
            {dark ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </header>
        {welcome ? (
          <section className="home">
            <div className="center">
              <img className="art" alt="" src="/station.svg" />
              <h1>{t("Чем могу помочь?", "איך אפשר לעזור?")}</h1>
              <p className="desc">
                {t(
                  "Технический консультант по системам АЗС Roseman",
                  "ייעוץ טכני למערכות רוזמן בתחנות דלק",
                )}
              </p>
              {composer}
              <div className="samples">
                {prompts.map((p, i) => {
                  const Icon = icons[i];
                  return (
                    <button key={i} onClick={() => submit(p[+he])}>
                      <i>
                        <Icon size={19} />
                      </i>
                      <span>{p[+he]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        ) : view === "chat" ? (
          <>
            <section className="thread">
              <div className="center">
                {thread.map((v, j) => (
                  <article key={j}>
                    <div className="bubble" dir="auto">
                      {v.q}
                    </div>
                    <div className="expert">
                      <img src="/favicon.svg" width={26} alt="" />
                      Roseman Expert
                      <button
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(
                              v.a +
                                "\n" +
                                v.ids.map((i) => label(byId[i])).join("\n"),
                            );
                            Y(j);
                            setTimeout(() => Y(-1), 1700);
                          } catch {
                            E(
                              t(
                                "Скопируйте выделенный текст вручную",
                                "העתיקו את הטקסט ידנית",
                              ),
                            );
                          }
                        }}
                        aria-label="Copy"
                      >
                        {copy === j ? <Check size={16} /> : <Copy size={16} />}
                      </button>
                    </div>
                    <div className="body" dir={v.rtl ? "rtl" : "ltr"}>
                      {v.a}
                    </div>
                    {screenRequest(v.q) ? (
                      <ScreenGallery key={id + ":" + j + ":" + v.q} turn={v} open={O} />
                    ) : (
                      <div className="sources">
                        {v.ids.map((x) => source(byId[x]))}
                      </div>
                    )}
                  </article>
                ))}
                <div ref={last} />
              </div>
            </section>
            <div className="center bottom">{composer}</div>
          </>
        ) : (
          <section className="browser">
            <div className="center">
              {book && (
                <button
                  className="back"
                  onClick={() => {
                    B("");
                    F("");
                  }}
                >
                  <ArrowLeft size={16} />
                  {menu[1]}
                </button>
              )}
              <h2>
                {section
                  ? he
                    ? section.file.replace(".pptx", "")
                    : section.book
                  : menu[nav.indexOf(view)]}
              </h2>
              <p>{stats}</p>
              <label className="filter">
                <Search size={19} />
                <input
                  dir="auto"
                  value={filter}
                  onChange={(e) => F(e.target.value)}
                  placeholder={t(
                    "Поиск по названию или содержанию",
                    "חיפוש לפי כותרת או תוכן",
                  )}
                />
                {filter && (
                  <button onClick={() => F("")}>
                    <X size={17} />
                  </button>
                )}
              </label>
              {!filter.trim() && !book && view === "base" ? (
                <div className="books">
                  {books.map((d) => (
                    <button key={d.id} onClick={() => B(d.k)}>
                      <Library size={20} />
                      <span>{he ? d.file.replace(".pptx", "") : d.book}</span>
                      <ChevronRight size={16} />
                    </button>
                  ))}
                </div>
              ) : entries.length ? (
                entries.map((d) => (
                  <button className="entry" key={d.id} onClick={() => O(d.id)}>
                    <small>{label(d)}</small>
                    <strong dir="auto">
                      {he && view !== "terms"
                        ? d.s.split("|").slice(0, 2).join(" · ")
                        : d.title}
                    </strong>
                    <span dir="auto">{he ? d.s : d.ru || d.s}</span>
                  </button>
                ))
              ) : (
                <p>{t("Ничего не найдено", "לא נמצאו תוצאות")}</p>
              )}
            </div>
          </section>
        )}
        <footer>
          <Layers size={14} />
          {stats}
        </footer>
      </main>
      <dialog
        className={chosen && chosen.k !== "glossary" ? "reader" : ""}
        ref={dialog}
        onCancel={() => O("")}
        onClick={(e) => {
          if (e.target === e.currentTarget) O("");
        }}
      >
        <div className="inner">
          <button className="close" onClick={() => O("")} aria-label="Close">
            <X size={20} />
          </button>
          {modal === "download" ? (
            <>
              <h2>{t("Скачать Roseman Expert", "הורדת Roseman Expert")}</h2>
              <p>
                {t(
                  "База и все 226 слайдов уже внутри. Сохраните HTML и откройте его в браузере даже без интернета.",
                  "מאגר הידע וכל 226 השקופיות כבר כלולים. שמרו את קובץ ה־HTML ופתחו אותו בדפדפן גם ללא חיבור לאינטרנט.",
                )}
              </p>
              <a
                className="new down"
                href="./Roseman-Web.html"
                download="Roseman-Web.html"
              >
                <Download size={18} />
                {t("Скачать HTML", "הורדת HTML")}
              </a>
              <p>
                {t(
                  "Для обновления файла скачайте его заново. История чатов в него не входит.",
                  "כדי לעדכן את הקובץ הורידו אותו שוב. היסטוריית השיחות אינה כלולה.",
                )}
              </p>
              <h3>{t("На главный экран", "הוספה למסך הבית")}</h3>
              {install && (
                <button
                  className="option"
                  onClick={async () => {
                    await install.prompt();
                    installSet(null);
                  }}
                >
                  {t("Установить приложение", "התקנה")}
                </button>
              )}

              <p>
                {t(
                  "В Chrome выберите «Установить приложение» или «Добавить на главный экран». В Safari на iPhone или iPad нажмите «Поделиться», затем «На экран Домой».",
                  "ב־Chrome בחרו בהתקנה או בהוספה למסך הבית. ב־Safari בחרו בשיתוף ואז בהוספה למסך הבית.",
                )}
              </p>
              {cached && (
                <p>
                  {t(
                    "Приложение сохранено для работы без сети.",
                    "היישום נשמר לשימוש ללא חיבור.",
                  )}
                </p>
              )}
            </>
          ) : chosen ? (
            <>
              <small>{label(chosen)}</small>
              <h2 dir="auto">
                {chosen.k === "glossary" ? chosen.title : chosen.file}
              </h2>
              {chosen.k !== "glossary" && (
                <Slide key={chosen.id} doc={chosen} he={he} open={(id) => {
                  O(id);
                  dialog.current?.scrollTo(0, 0);
                }}/>
              )}
              {!he && <p>{chosen.ru || chosen.title}</p>}
              <div dir="rtl" lang="he" className="orig">
                {chosen.s.split(" | ").join(" · ")}
              </div>
            </>
          ) : (
            <>
              <h2>{t("Настройки", "הגדרות")}</h2>
              <p>{stats}</p>
              <p>
                {t(
                  "База знаний встроена в приложение. Поиск выполняется на устройстве.",
                  "מאגר הידע כלול ביישום. החיפוש מתבצע במכשיר בלבד.",
                )}
              </p>
              <label className="option">
                <input
                  type="checkbox"
                  checked={save}
                  onChange={(e) => L(e.target.checked)}
                />
                {t(
                  "Хранить историю в этом браузере",
                  "שמירת היסטוריה בדפדפן זה",
                )}
              </label>
              <button
                className="option"
                disabled={!chats.length && !save}
                onClick={() => {
                  if (confirm(t(
                    "Удалить все чаты и отключить сохранение истории?",
                    "למחוק את כל השיחות ולהפסיק לשמור היסטוריה?",
                  ))) clearHistory();
                }}
              >
                <Trash2 size={18} />
                {t("Очистить историю", "ניקוי ההיסטוריה")}
              </button>
            </>
          )}
        </div>
      </dialog>
    </div>
  );
}
