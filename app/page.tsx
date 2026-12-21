"use client";
import { useState, useEffect, useRef } from "react";
import {
  FolderOpen,
  ShieldCheck,
  Download,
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
  Camera,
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
  MessagesSquare,
} from "lucide-react";
import {
  loadBase,
  clearBase,
  docs,
  find,
  byId,
  prompts,
  type Doc,
} from "../lib/search";
type Turn = { q: string; a: string; ids: string[]; rtl: boolean };
type Chat = { id: number; turns: Turn[] };

const icons = [Fuel, ScanLine, Files];
export default function Page() {
  const portable = true;
  const local = portable && location.protocol === "file:";
  const [install, installSet] = useState<any>(null);
  const [cached, cacheSet] = useState(false);
  useEffect(() => {
    if (local) return;
    const offer = (e: Event) => {
      e.preventDefault();
      installSet(e);
    };
    window.addEventListener("beforeinstallprompt", offer);
    if (portable && "serviceWorker" in navigator)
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
    [id, I] = useState(0),
    [view, V] = useState("chat"),
    [filter, F] = useState(""),
    [book, B] = useState("");
  const [q, Q] = useState(""),
    [warn, E] = useState(""),
    [modal, O] = useState(""),
    [copy, Y] = useState(-1),
    [save, L] = useState(false),
    [loaded, U] = useState(false),
    [remember, T] = useState(false),
    [busy, W] = useState(false);
  const input = useRef<HTMLInputElement>(null),
    box = useRef<HTMLTextAreaElement>(null),
    last = useRef<HTMLDivElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const t = (r: string, h: string) => (he ? h : r);
  const thread = chats.find((c) => c.id === id)?.turns || [];
  const welcome = view === "chat" && !thread.length && !busy;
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
      const raw = localStorage.getItem(scope + "-docs");
      if (raw) {
        loadBase(raw);
        U(true);
        T(true);
        L(!!s.save);
        C(
          (s.chats || []).filter((c: Chat) =>
            c.turns.every((x) => x.ids.every((i) => byId[i])),
          ),
        );
      }
    } catch {}
  }, []);
  useEffect(() => {
    document.documentElement.lang = he ? "he" : "ru";
    if (!loaded) return;
    try {
      localStorage.setItem(
        scope,
        JSON.stringify({
          chats: save && remember ? chats : [],
          he,
          dark,
          save,
        }),
      );
    } catch {}
  }, [chats, he, dark, save, loaded, remember]);
  async function openFile(file?: File) {
    if (!file || busy) return;
    W(true);
    E("");
    try {
      if (file.size > 4000000) throw Error();
      const raw = await file.text();
      loadBase(raw);
      if (remember)
        try {
          localStorage.setItem(scope + "-docs", raw);
        } catch {
          T(false);
          E(
            t(
              "В этом браузере файл доступен только до закрытия вкладки.",
              "הקובץ זמין רק עד סגירת הלשונית.",
            ),
          );
        }
      U(true);
      V("chat");
      C([]);
      I(0);
      M(false);
    } catch {
      E(
        t(
          "Не удалось прочитать базу. Выберите Roseman-Base.json или исходный Roseman-Expert.txt до 4 МБ.",
          "בחרו קובץ JSON או TXT תקין עד 4 מ״ב.",
        ),
      );
    } finally {
      W(false);
    }
  }
  function forget() {
    try {
      localStorage.removeItem(scope + "-docs");
      localStorage.removeItem(scope);
    } catch {}
    clearBase();
    U(false);
    T(false);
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
    last.current?.scrollIntoView({ block: "end" });
  }, [id, busy, view, thread.length]);
  function go(v: string, c = 0) {
    if (busy) return;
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
    if (busy) return;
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

  async function submit(value = q) {
    const text = value.trim();
    if (busy || !text) return;
    const rtl =
      (/[א-ת]/.test(text) && !/[а-яё]/i.test(text)) ||
      (!/[а-яёא-ת]/i.test(text) && he);
    const local = find(text, rtl);
    const question = text;
    let a =
      local.msg ||
      (!local.list.length
        ? rtl
          ? "לא נמצאה התאמה. ציינו מערכת או קוד שגיאה."
          : "Совпадений нет. Уточните название системы или код ошибки."
        : rtl
          ? "מקורות מתאימים במאגר"
          : "Подходящие материалы из базы. Откройте источник, чтобы прочитать оригинал.");
    let ids = local.list.slice(0, local.msg ? 1 : 5).map((x) => x.id);

    const cid = id || Date.now();
    C(
      [
        {
          id: cid,
          turns: [...thread, { q: question, a, ids, rtl }].slice(-40),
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
          disabled={busy}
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
            disabled={busy || !q.trim()}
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
        (small || !loaded ? " small" : "") +
        (mob ? " show" : "")
      }
      dir={he ? "rtl" : "ltr"}
    >
      {mob && (
        <button className="shade" aria-label="Close" onClick={() => M(false)} />
      )}
      {loaded && (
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
      )}
      <main>
        <header>
          {loaded ? (
            <>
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
            </>
          ) : (
            <div className="brand" dir="ltr">
              <img src="/favicon.svg" width="33" alt="" />
              <strong>
                Roseman <b>Expert</b>
              </strong>
            </div>
          )}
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
        {!loaded ? (
          <section className="home">
            <div className="center startup">
              <img className="art" src="/station.svg" alt="" />
              <h1>{t("Откройте базу знаний", "פתיחת מאגר הידע")}</h1>
              <p className="desc">
                {t(
                  "Выберите личный файл Roseman для поиска по слайдам и словарю.",
                  "בחרו קובץ אישי של רוזמן לחיפוש בשקופיות ובמילון.",
                )}
              </p>
              <div
                className="upload"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  openFile(e.dataTransfer.files[0]);
                }}
              >
                <input
                  type="file"
                  ref={input}
                  accept=".json,.txt,application/json,text/plain"
                  hidden
                  onChange={(e) => {
                    openFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                <button
                  className="new"
                  disabled={busy}
                  onClick={() => input.current?.click()}
                >
                  <FolderOpen size={20} />
                  {t("Выбрать файл", "בחירת קובץ")}
                </button>
                <p>
                  {t(
                    "или перетащите сюда JSON или TXT до 4 МБ",
                    "או גררו לכאן קובץ JSON או TXT עד 4 מ״ב",
                  )}
                </p>
              </div>
              <label className="remember">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => T(e.target.checked)}
                />
                {t(
                  "Запомнить базу на этом устройстве",
                  "שמירת המאגר במכשיר זה",
                )}
              </label>
              {warn && <p role="alert">{warn}</p>}
            </div>
          </section>
        ) : welcome ? (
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
                    <div className="sources">
                      {v.ids.map((x) => source(byId[x]))}
                    </div>
                  </article>
                ))}
                {busy && <p role="status">{t("Ищу ответ…", "מחפש תשובה…")}</p>}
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
          {loaded ? (
            <>
              <Layers size={14} />
              {stats}
            </>
          ) : (
            <>
              <ShieldCheck size={16} />
              {t(
                "Файл обрабатывается только в браузере",
                "הקובץ מעובד בדפדפן בלבד",
              )}
            </>
          )}
        </footer>
      </main>
      <dialog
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
                  "Сохраните HTML и откройте его в браузере. Для поиска без интернета понадобится ваш отдельный файл базы.",
                  "שמרו את קובץ ה־HTML ופתחו בדפדפן. לחיפוש ללא אינטרנט נדרש קובץ המאגר האישי.",
                )}
              </p>
              <a
                className="new down"
                href={portable ? "./Roseman-Web.html" : "/Roseman-Web.html"}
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
                  (portable ? "" : "Откройте автономную версию. ") +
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
                {remember
                  ? t(
                      "База сохранена в этом браузере.",
                      "המאגר שמור בדפדפן הזה.",
                    )
                  : t(
                      "База открыта до закрытия или обновления вкладки.",
                      "המאגר פתוח עד סגירה או רענון של הלשונית.",
                    )}
              </p>
              <button
                className="option"
                onClick={() => {
                  if (
                    confirm(
                      t(
                        "Закрыть базу и удалить из браузера её копию и чаты? Исходный файл останется на устройстве.",
                        "לסגור ולמחוק את העותק המקומי והשיחות? קובץ המקור יישמר.",
                      ),
                    )
                  )
                    forget();
                }}
              >
                <Trash2 size={18} />
                {t("Закрыть базу и очистить чаты", "סגירת המאגר וניקוי השיחות")}
              </button>

              {remember && (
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
              )}
              <p>
                {t(
                  "В этой версии поиск выполняется на устройстве.",
                  "החיפוש מתבצע במכשיר בלבד.",
                )}
              </p>
            </>
          )}
        </div>
      </dialog>
    </div>
  );
}
