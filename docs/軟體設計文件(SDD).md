---
title: 軟體設計文件(SDD)

---

# 軟體設計文件(SDD)

---

## 專案資訊
- **專案名稱**：校園活動資訊聚合與訂閱系統 EVENTOU
- **撰寫日期**：2026/11/18（v0.7 更新：2026/11/24；v0.8 更新：2026/11/25；v0.9 更新：2026/12/18）
- **對應需求文件**：[軟體需求文件(SRD) Iteration 2](https://hackmd.io/@rich040903/SyOpl5VRzg)（v0.6）
- **對應程式版本**：GitHub [`rlongdragon/EVENTOU`](https://github.com/rlongdragon/EVENTOU) main 分支，commit `bed3fbd`（2026/12/18），已合併 #69、#88、#90、#98、#99、#100，以及 v0.8 之後的 #104（警告與停權，後端）、#107（預設活動照片）、#108（個人化推播）
- **開發者**：

| 學號 | 姓名 | GitHub | 備註 |
| -------- | -------- | -------- | -------- |
| 01357144     | 陳羿豪     | YHC2538 | 組長     |
| 01357107     | 鍾佳龍     | rlongdragon |      |
| 01357115     | 顧杰璿     | iamnjrgfy |      |
| 01357125     | 徐瑞利     | xu0903 |      |
| 01357131     | 孫悅騫     | H4RRY56 |      |

---

## 版次變更記錄

| 版次 | 變更項目 | 變更日期 |
|------|----------|----------|
| 0.1  | 初版：依 main 分支程式碼（commit `b2b77b6`）撰寫系統架構、介面、流程、畫面、資料、類別圖、實作方案與設計議題 | 2026/11/18 |
| 0.2  | 第 1 節的系統情境圖、容器圖、元件圖、信任邊界圖改為手工排版的 C4 圖 | 2026/11/18 |
| 0.3  | 第 3、5、6 節的流程圖、狀態圖、ER 圖、類別圖全部重畫；ER 圖分成三張，6.1 分成三張，6.3 分成兩張 | 2026/11/18 |
| 0.4  | 流程圖的主流程排成同一直線，箭頭一律從方塊上下緣中央進出，分支與迴圈匯流後只留一個箭頭；類別圖的父類別與介面改放在上方 | 2026/11/18 |
| 0.5  | 3.5、3.6 的角色標籤加高，文字在標籤內上下置中 | 2026/11/18 |
| 0.6  | 全部圖表重新校對：循環線改在主線上匯流、箭頭前保留直線段、標籤貼齊自己的線且不壓線、移除多餘的轉折、縮小狀態圖間距；循序圖箭頭碰到生命線；類別圖繼承線改為共用匯流線 | 2026/11/18 |
| 0.7  | 依 commit `84514b3` 與 #69、#88、#90 更新：登入改用海大 CAS（議題 9、流程 3.9）；LLM 整理公告（議題 10、流程 3.10）；依科系年級推薦與個人化推播設計（議題 11、流程 3.11，推播未實作）；留言回覆、按讚、編輯、刪除與檢舉規則（#79、#87，流程 3.12）；活動頁 3D 檢視（#80）、3D 效能（#89）、說明網址可點擊（#84）；更新 API 清單、資安設計、資料表、檔案結構、實作方案；新增 6.6 推薦與推播類別圖，6.2 改為只畫帳號部分 | 2026/11/24 |
| 0.8  | 依 commit `5ce8273` 改寫：#69、#88、#90、#98、#99、#100 已合併，相關段落（API、資料表、相關度計分、環境變數、設計議題）改依實際程式；新增通知信箱驗證、顯示名稱防仿冒（議題 12）與信箱驗證狀態圖；第 1 節 C4 圖、信任邊界圖、ER 圖與 v0.7 的 Mermaid 圖全部重畫為與 v0.6 相同風格的圖片；第 4 節補上新畫面截圖 | 2026/11/25 |
| 0.9  | 依 commit `bed3fbd` 更新：#108 個人化推播已實作，3.4、3.11、6.6、議題 2、議題 11 改依實際程式，新增議題 13（行為紀錄的隱私）；#104 管理員警告與停權，新增 moderation 模組、API、3.13 流程、6.7、`user_sanctions` 與議題 14；#107 預設活動照片與署名；更新元件表、資安設計、API 清單、錯誤代碼、資料表、檔案結構、JSON 範例與測試數量。重畫元件圖、容器圖、3.11 流程圖、6.6 類別圖與帳號 ER 圖，新增通知流程、通知狀態、處分狀態、追蹤 ER、6.3 與 6.7 類別圖（取代 HackMD 上的舊圖）；帳號頁截圖仍為 v0.8 | 2026/12/18 |
| 1.0  |          |          |

---

## 目錄
1. [系統模型與架構 (System Model / System Architecture)](#section1)
2. [介面需求與設計 (Interface Requirement and Design)](#section2)
3. [流程設計 (Process Design)](#section3)
4. [使用者畫面設計 (User Interface Design)](#section4)
5. [資料設計 (Data Design)](#section5)
6. [類別圖設計 (Class Diagram)](#section6)
7. [實作方案 (Implementation Languages and Platforms)](#section7)
8. [設計議題 (Design Issue)](#section8)

> 本文件描述 main 分支上已經實作的設計。標示 **【未實作】** 的項目已有設計，程式尚未完成（目前為 US-18 的第二部分，以及 #104 的前端畫面）。需求編號（US、FR、NFR）沿用 SRD；`#數字` 為 GitHub Issue 或 Pull Request 編號。
>
> v0.8 新增與重畫的圖片放在 repo 的 `docs/sdd-images/`，貼到 HackMD 時需一併上傳。v0.9 重畫與新增的圖片同樣放在這個資料夾；帳號頁截圖仍為 v0.8，不一致處在圖下以「v0.9 註」說明。

---

## <span id="section1">1. 系統模型與架構 (System Model / System Architecture)</span>

### 1.1 架構概觀

EVENTOU 採用前後端分離的單體式架構：

- **前端**是 React 單頁應用程式（SPA），在使用者的瀏覽器執行，只透過 `/api` 底下的 JSON API 與後端溝通。
- **後端**是一個 Node.js 程序，同時做三件事：提供 REST API、每小時擷取已核准來源的公告、每 5 分鐘處理新活動通知（即時信與每日摘要，#108）。兩個排程以計時器在同一個程序內執行，沒有另外架設工作佇列。
- **資料**存在單一 SQLite 檔案，後端透過 Node 內建的 `node:sqlite` 存取。
- **後端程式**依功能分成 9 個模組（auth、sources、ingestion、events、subscriptions、calendars、map、moderation、health；moderation 為 v0.9 新增，#104）。每個模組各自管理路由、商業邏輯與資料存取，模組之間主要透過共用的資料表交換資料。
- **外部服務**：登入交給海大 CAS（#90）；公告整理與偏好領域建議可呼叫 LLM（#69、#98）。兩者都只由後端呼叫，前端不直接連線。

架構圖依 C4 模型分三層畫：Context 圖畫出系統與外部角色、外部系統的關係；Container 圖畫出可以各自執行的單元；Component 圖畫出後端程序內部的模組。

### 1.2 系統情境圖 (Context Diagram)

![系統情境圖](sdd-images/c4-context.png)

| 外部角色或系統 | 與 EVENTOU 的關係 |
|---|---|
| 訪客 | 不需登入即可搜尋、瀏覽活動、查看地圖、訂閱類別公開行事曆 |
| 一般使用者 | 以海大 CAS 登入；另可提交來源、追蹤類別與來源、收 Email 通知、留言、回覆、按讚、評價、檢舉留言，並看到依科系年級推薦的活動；開啟個人化時，瀏覽、加入行事曆等行為會用來調整推薦與推播（#108） |
| 系統管理員 | 審核與啟用來源、手動擷取、確認或拆開重複活動、處理留言檢舉、警告或停權違規的使用者（#104） |
| 海大 CAS | 學校的單一登入服務。瀏覽器被導到 CAS 登入，後端再向 CAS 驗證票證取得學號；CAS 只回傳帳號（學生為學號），不回傳姓名與系所 |
| LLM 服務 | OpenAI 相容的 chat completions API。後端送出公告內容以整理成活動，或送出使用者的自我描述以建議偏好領域；沒有設定時不使用 |
| 校園公告網站 | EVENTOU 主動擷取的資料來源；只擷取管理員核准且啟用中的來源 |
| SMTP 郵件伺服器 | 寄送新活動通知（即時信與每日摘要）與信箱驗證信；未設定時改把信件內容印在後端主控台 |
| 行事曆軟體 | 以 HTTPS 定期下載 EVENTOU 產生的 `.ics` 檔；行事曆軟體無法登入，以網址中的隨機 token 識別使用者 |
| 地圖底圖服務 | 前端在瀏覽器直接載入圖磚，後端不經手 |

### 1.3 容器圖 (Container Diagram)

![容器圖](sdd-images/c4-container.png)

| 容器 | 技術 | 職責 | 程式位置 |
|---|---|---|---|
| Web 前端 | React 19、Vite、TypeScript、React Router 7 | 所有使用者畫面；依登入狀態與角色顯示功能 | `frontend/src/` |
| 3D 校園模型頁 | Three.js | 立體校園模型，標出有活動的建物；與地圖頁以 `postMessage` 交換選取的地點 | `frontend/campus-3d.html`、`frontend/src/features/map/campus3d/` |
| REST API | Node.js 22、Express 5、TypeScript | CAS 登入、驗證身分與角色、處理請求、產生 `.ics`、呼叫 LLM 建議偏好領域 | `backend/src/app.ts`、`backend/src/modules/*/*.router.ts` |
| 擷取排程 | 程序內計時器（`setInterval`） | 擷取已核准且啟用中的來源，以 LLM 或規則整理成活動並做重複偵測 | `backend/src/modules/ingestion/`、`backend/src/modules/events/` |
| 通知排程 | 程序內計時器、nodemailer | 找出新發布的活動，依推播分數排入即時信或每日摘要，寄信並在失敗時重試；順便刪除超過 90 天的行為紀錄（#108） | `backend/src/modules/subscriptions/` |
| 資料庫 | SQLite（`node:sqlite`，WAL 模式、啟用外鍵） | 儲存所有資料；後端啟動時自動執行 migration | `backend/src/db/` |

API、擷取排程、通知排程在同一個 Node.js 程序中執行，由 `backend/src/index.ts` 依序啟動：先執行 migration，再啟動 HTTP 伺服器與兩個排程。

### 1.4 元件圖 (Component Diagram)

![元件圖](sdd-images/c4-component.png)

| 模組 | 主要職責 | 主要資料表 | 對應需求 |
|---|---|---|---|
| auth | CAS 登入與回呼、登出、帳號資料；通知信箱驗證（#99）；顯示名稱規則（#100）；偏好領域與 AI 建議（#98）；確認管理員警告（#104）；清除行為紀錄（#108）；以 session cookie 識別使用者；提供 `requireAuth`、`requireRole` 檢查權限 | users、sessions、email_verifications | US-06、24、#90、#98～100 |
| sources | 提交來源、審核、啟用／停用、計算風險等級；提供「可擷取來源」清單給 ingestion | sources | US-13～16 |
| ingestion | 依擷取設定抓取公告列表與內文、記錄擷取紀錄、遵守 robots.txt 與請求間隔 | raw_announcements、ingestion_runs | US-17、18 |
| events | 公告轉換為 Event（LLM 或規則）、日期解析、三維分類、驗證、搜尋與相關度計分（跟我相關）、詳細頁、跨來源重複偵測、留言（回覆、按讚、編輯、刪除）、評價、留言檢舉；行為紀錄與行為偏好計分（#108） | events、llm_extractions、event_distinct_pairs、event_comments、comment_likes、event_ratings、comment_reports、event_interactions | US-01、02、10、11、19～22、24、25、#69、#88、#108 |
| subscriptions | 追蹤類別、來源與內容領域、Email 通知開關、通知派送與寄信；推播分數、頻率設定與每日摘要（#108） | category_subscriptions、source_follows、users.interest_topics、event_notification_dispatches、event_notifications、user_calendar_settings | US-07、08、25、#98、#108 |
| calendars | 月曆查詢、我的行事曆（加入／隱藏，同時記錄行為）、類別公開 `.ics`、個人同步網址 | calendar_event_marks、user_calendar_settings | US-05、09、#76 |
| map | 把活動地點文字對到校內建物座標，提供地圖用的活動清單 | 讀取 published_events | US-03、04 |
| moderation | 管理員查詢使用者、警告、停權與解除停權；提供 `requireNotSuspended`，擋下被停權者的留言、評分、按讚、檢舉與提交來源（#104） | user_sanctions | US-27（#104） |
| health | 回傳伺服器狀態，供部署與前端確認連線 | 無 | 無 |

v0.8 的圖中有五條模組間的直接呼叫（v0.8 新增 auth 呼叫 events 的 LLM 建議與相關度、auth 呼叫 subscriptions 的寄信）。v0.9 新增下列幾條，圖中已一併畫出：

- events、sources 的互動型路由掛 moderation 的 `requireNotSuspended`；auth 的 `GET /auth/me` 呼叫 moderation 取得停權與未確認的警告（#104）。
- calendars 在加入／隱藏時、auth 在清除行為紀錄時，呼叫 events 的行為紀錄模組（`events.interactions.ts`，#108）。
- subscriptions 的通知派送呼叫 events 的相關度、行為偏好與行為紀錄，計算推播分數（#108）。

除此之外，其他模組讀取 `published_events` 這個 view 取得活動。`published_events` 只包含已發布、而且沒有被合併掉的活動，所以搜尋、行事曆、通知、地圖看到的活動範圍一致（見 5.1）。

### 1.5 資安設計

EVENTOU 有五種不可信任的輸入：使用者送出的資料（來源網址、留言、帳號資料）、從校園網站擷取的公告內容、瀏覽器之間傳遞的訊息（3D 模型 iframe 的 `postMessage`）、CAS 回呼帶回的票證，以及 LLM 的回應。系統在每種輸入進入的位置都做了檢查，信任邊界如下圖。

![信任邊界圖](sdd-images/trust.png)

| 威脅 | 防護設計 | 程式位置 |
|---|---|---|
| 密碼外洩 | v0.7 起系統不保存密碼（#90），登入交給海大 CAS；原本的 `password.ts` 與 `password_hash` 欄位已移除 | `auth/cas.ts` |
| 偽造學號或票證 | 後端以 CAS 的 `serviceValidate` 驗證票證，通過才採用學號，不接受前端送來的學號；驗證逾時 5 秒 | `auth/cas.ts`、`auth/auth.router.ts` |
| 登入 CSRF（把別人的票證塞給受害者，讓受害者登入攻擊者的帳號） | 發起登入時產生隨機 `state`，同時寫進 service 網址與 10 分鐘的 httpOnly cookie；回呼時兩者必須一致，所以登入必須從同一個瀏覽器發起 | `auth/auth.router.ts` |
| 模擬登入被誤開到正式站 | 開發用的 `POST /auth/dev-login` 只在 `AUTH_DEV_LOGIN=1` 時開放，這個值只由 `npm run dev` 載入；`NODE_ENV=production` 時一律回 404，正式建置的前端也不含模擬登入按鈕 | `auth/auth.router.ts`、`LoginPage.tsx` |
| 學號外洩 | 預設顯示名稱只露出學號前 5 碼，再加上由會員 id 產生的短代碼（例如 `01357*-3F2A1`），留言等公開位置不會露出完整學號；學號不放進網址，也不寫進紀錄檔；送給 LLM 的自我描述不附學號 | `auth/auth.service.ts`、`auth/auth.displayName.ts` |
| 公告內容操縱 LLM（prompt injection） | 公告內容只當作資料送出，不包含任何使用者資料；LLM 的回應必須符合固定的 JSON 格式，再經過與規則式相同的 `validateEvent`，格式不符就退回規則式；LLM 的輸出只會變成活動欄位，不會觸發其他動作 | `events/events.llm.ts` |
| 自我描述送給 LLM（#98） | 描述限 200 字，去掉角括號後包在 `<description>` 標籤內，當作資料送出；回應只接受 27 個領域清單內的值，清單外一律丟棄；每人每 10 分鐘最多 5 次；建議只回傳給使用者，確認後才儲存 | `events/events.llm.ts`、`auth/auth.router.ts` |
| 冒用別人的信箱收通知（#99） | 改成學校信箱以外的地址要先點驗證信才生效；token 只存 SHA-256、24 小時有效、只能用一次；每人每小時最多寄 3 封；驗證頁以 POST 送出 token，信箱的連結掃描程式開啟網址不會完成驗證 | `auth/auth.emailVerification.ts` |
| 冒充管理員（#100） | 管理員以徽章表示，徽章依 `users.role` 顯示，不看名稱；一般使用者的名稱不可包含「管理員」「官方」「admin」等保留字（比對前統一全半形、大小寫並忽略空白、符號與零寬字元） | `auth/auth.displayName.ts`、前端 `AdminBadge.tsx` |
| session 被竊取 | session token 為 32 bytes 隨機值，存在 httpOnly cookie，前端 JavaScript 讀不到；cookie 設定 `SameSite=Lax`，正式環境加上 `Secure`；資料庫只存 token 的 SHA-256，資料庫外洩時無法直接拿來登入；有效期 7 天 | `auth/session.ts`、`auth/auth.service.ts` |
| 越權操作 | 權限一律在後端檢查：需登入的 API 掛 `requireAuth`，管理員 API 掛 `requireRole('admin')`；留言、評價、追蹤、行事曆標記都以 `req.user` 的 id 寫入，使用者無法替別人操作；管理員角色只能由主機上的指令 `user:set-role` 設定，API 無法變更角色 | `auth/auth.middleware.ts` |
| SQL Injection | 所有查詢都使用參數化 SQL；搜尋關鍵字放進 `LIKE` 前，先跳脫 `%`、`_`、`\`，讓這些字元以字面比對 | `events/events.repository.ts` |
| XSS（跨站腳本） | 擷取的公告 HTML 在整理時轉成純文字再存入資料庫；前端以 React 輸出，文字一律被跳脫；3D 模型頁以 `textContent` 放入活動標題與地點，不使用 `innerHTML`；通知信（含每日摘要與推薦原因）的 HTML 版本以 `escapeHtml` 跳脫所有欄位 | `events/events.cleaner.ts`、`campus3d.js`、`subscriptions/subscriptions.email.ts` |
| 惡意連結（`javascript:` 等） | 報名連結、原始公告連結只接受 `http`、`https`，且不可包含帳號密碼；使用者提交的來源網址做同樣檢查 | `events/events.cleaner.ts` 的 `httpUrl`、`sources/sources.router.ts` 的 `validateUrl` |
| 開放式重新導向（被導到攻擊者的網站） | 3D 模型頁的活動連結只接受站內路徑，以瀏覽器解析後的 origin 判斷，擋下 `//`、反斜線、tab 等變形（見設計議題 8）；登入頁的 `?redirect=` 參數只接受 `/` 開頭、且不是 `//` 開頭的路徑 | `campus3d.js` 的 `safeHref`、`LoginPage.tsx` 的 `safeRedirect` |
| 偽造的跨視窗訊息 | 地圖頁與 3D 模型頁互傳訊息時，送出時指定目標 origin；接收時同時檢查 `event.origin` 與 `event.source`，只處理同源父頁或子頁送來的訊息 | `CampusMapStage.tsx`、`campus3d.js` |
| 擷取請求被濫用（SSRF：讓伺服器替攻擊者連線到內部網址） | 使用者提交的網址要經管理員核准、而且有對應的擷取設定才會被擷取；擷取器只接受 `http`、`https`，不跟隨重新導向（`redirect: 'manual'`），公告連結必須與公告列表同網域 | `ingestion/ingestion.scraper.ts` |
| 對來源網站造成負擔 | 先讀 robots.txt 並遵守 `Crawl-delay`；同網域請求間隔至少 1 秒；帶可識別的 User-Agent；請求逾時 30 秒 | `ingestion/ingestion.scraper.ts` |
| 行事曆同步網址外洩 | token 為 24 bytes 隨機值，無法猜測；使用者可以重設，舊網址立即失效；同步網址只能讀取，不能修改任何資料 | `calendars/calendars.mine.ts` |
| iCalendar 內容注入 | 輸出 `.ics` 時跳脫 `\`、`;`、`,` 與換行，並移除控制字元，公告內容無法插入額外的行事曆欄位 | `calendars/calendars.ics.ts` |
| 濫用留言 | 留言上限 1000 字，空白留言拒絕；使用者可以檢舉，管理員可以隱藏留言；同一人不能重複檢舉同一則留言；有待審檢舉的留言不能編輯，避免在審核前改掉內容（#87） | `events/events.comments.ts`、`events/events.reports.ts` |
| 活動說明中的惡意連結 | 說明轉成連結時只辨識 `http`、`https` 網址，以 React 元素輸出，不使用 `innerHTML`；連結加上 `rel="noopener noreferrer"` | 前端 `features/events/linkify.ts` |
| 行為紀錄外洩或被濫用（#108） | 行為紀錄只在後端計分，不出現在 API 回應與公開畫面，也不送給 LLM；關閉個人化時不記錄、也不使用既有紀錄；明細保留 90 天，由通知排程刪除；使用者可在帳號頁一鍵清除 | `events/events.interactions.ts` |
| 偽造行為訊號（#108） | 前端只能回報 `outbound_click` 一種行為，其他行為（點閱、加入／隱藏、評分、按讚、留言）都在對應的 API 成功後由後端記錄；同一活動的點閱每天只算一次；行為偏好有上下限（−3～+4），而且只影響自己的推薦 | `events/events.router.ts`、`events/events.behavior.ts` |
| 被停權者繞過限制（#104） | 停權在後端以 `requireNotSuspended` 檢查，掛在留言、編輯留言、按讚、檢舉、評分、提交來源的路由上；每次請求即時查詢，不依賴前端或 session 中的狀態 | `moderation/moderation.middleware.ts` |
| 管理員濫用處分（#104） | 不能處分自己或其他管理員，要先以主機指令把對方降為一般使用者；處分與解除都記錄執行者與時間，紀錄不刪除 | `moderation/moderation.service.ts` |
| 管理員介面露出學號（#104） | 使用者清單與詳情只回傳遮蔽後的學號（例如 `01357*`）；管理員可以用完整學號搜尋，但回應不包含完整學號 | `moderation/moderation.service.ts` |
| 機密設定外洩 | SMTP 帳密、LLM 金鑰等機密只放在環境變數，`.env` 不提交到版本庫（NFR-23） | `backend/.env.example` |

**尚未處理的風險**：

| 風險 | 現況 | 建議處理方式 |
|---|---|---|
| CAS 無法使用時無法登入 | 改用 CAS 後，CAS 停機期間使用者無法登入；已登入的 session 不受影響 | 屬於單一登入的取捨；登入頁顯示「學校登入服務暫時無法使用」 |
| LLM 擷取錯誤 | LLM 可能把行政公告判為活動，或擷取出錯誤的時間 | 以 #69 的評估公告集比較導入前後的錯誤；信心分數低的結果改為待審 |
| 環境變數範本預設填入外部 LLM 網址 | `backend/.env.example` 的 `LLM_BASE_URL` 預設為 `https://ai.rlong.me/v1`；照範本建立 `.env` 的組員，擷取的公告與自我描述就會送到這個服務，沒填金鑰也會呼叫 | 範本留空，需要的人再自行填寫（PR #103 已提出，commit `bed3fbd` 仍未修改） |
| 停權與警告沒有前端畫面 | #104 只完成後端：被停權的人操作時只看到一般的錯誤訊息，警告也沒有畫面可以確認；管理員要直接呼叫 API 才能處分 | 完成 #104 的第二個 PR（使用者管理頁、警告橫幅、停權提示） |
| 缺少 HTTP 安全標頭 | 沒有設定 Content-Security-Policy 等安全標頭；正式站回應帶有 `X-Powered-By: Express`，會透露後端框架 | 加上 CSP、`X-Content-Type-Options` 等標頭，並關閉 `x-powered-by` |
| 登入後導回的網址檢查方式 | CAS 登入後由後端導回，後端的 `safeRedirectPath` 已改用議題 8 的 origin 比對；前端登入頁的 `safeRedirect` 仍以字串前綴判斷，但它只決定交給後端的 `redirect` 參數，最後仍經後端檢查 | 前端也改用 origin 比對，前後端規則一致 |
| 擷取網址指向內部網路 | 擷取器沒有阻擋私有 IP；目前依賴管理員審核與人工撰寫的擷取設定把關 | 實作 US-18 自動擷取前，先阻擋解析到私有 IP 的網址 |

---

## <span id="section2">2. 介面需求與設計 (Interface Requirement and Design)</span>

### 2.1 系統介面

| 介面名稱 | 介面提供者 | 介面使用者 | 連結方式 | 輸入資料 | 輸出資料 | 介面描述 |
|---|---|---|---|---|---|---|
| 網頁操作 | Web 前端 | 訪客／一般使用者／管理員 | HTTPS | 點擊、表單輸入 | HTML、CSS、JavaScript | 所有功能的操作入口 |
| REST API | REST API | Web 前端 | JSON over HTTPS，session cookie | 查詢參數、JSON 請求本文 | JSON 回應 | 前端讀寫資料的唯一管道（API 清單見 2.2） |
| 行事曆訂閱 | REST API | 行事曆軟體 | HTTPS GET | 類別代碼，或個人同步 token | iCalendar（RFC 5545）文字 | 類別公開行事曆與個人行事曆；同一活動的 UID 固定為 `event-<id>@eventou`，活動更新時行事曆軟體會更新同一筆 |
| 公告擷取 | 校園公告網站 | 擷取排程 | HTTP GET | 公告列表網址、公告網址 | HTML／RSS／Atom／iCal | User-Agent 為 `EVENTOU/1.0`；先讀 robots.txt，同網域請求間隔至少 1 秒，逾時 30 秒，429 與 5xx 最多重試 2 次 |
| 通知寄送 | SMTP 郵件伺服器 | 通知排程 | SMTP（nodemailer） | 收件人、主旨、內文 | 寄送結果 | 即時信一封一個活動，每日摘要把多個活動合成一封（#108）；未設定 `SMTP_HOST` 時改為印在主控台，不會真的寄信 |
| 讀寫資料 | 資料庫 | REST API、擷取排程、通知排程 | `node:sqlite`，參數化 SQL | SQL 與參數 | 查詢結果 | 三者共用同一個連線；所有 SQL 都使用參數化查詢 |
| 3D 地圖互動 | 3D 校園模型頁 | Web 前端（地圖頁） | `window.postMessage`（同源 iframe） | 有活動的建物、選取的建物 | 使用者點選的建物 | 平面地圖與立體模型切換時保持同一個選取狀態 |
| 地圖底圖 | CARTO／OpenStreetMap | Web 前端 | HTTPS | 圖磚座標 | 向量樣式或點陣圖磚 | 預設使用 CARTO Positron 向量樣式；瀏覽器不支援 WebGL 或載入失敗時，改用點陣圖磚 |
| 登入驗證（#90） | 海大 CAS | 瀏覽器、REST API | 瀏覽器導向 CAS 登入頁；後端以 HTTPS GET 呼叫 `serviceValidate` | service 網址（含 `state`）、票證 | CAS XML 回應，成功時含帳號（學號） | CAS 位址由 `CAS_BASE_URL` 設定；CAS 只發票給 `*.ntou.edu.tw` 的 service，所以正式站網址為 `eventou.ind.ntou.edu.tw` |
| LLM 整理（#69、#98） | LLM 服務 | 擷取排程、REST API | HTTPS，JSON | 公告標題、內文、發布日期、來源；或使用者的自我描述 | 是否為活動、活動欄位、摘要、信心分數；或建議的領域 | 不附任何使用者識別資料；沒有設定 `LLM_BASE_URL`、`LLM_MODEL` 時不呼叫，改用規則式整理 |

### 2.2 REST API 清單

權限欄的意義：**公開**不需登入；**登入**需要一般使用者或管理員身分；**未停權**另外要求目前沒有被停權，被停權時回 403 `suspended`（#104）；**管理員**只有管理員可用。路徑都以 `/api` 開頭。除了標示【未實作】的項目，列出的 API 皆已實作。

| 模組 | Method 與路徑 | 權限 | 功能 | 對應需求 |
|---|---|---|---|---|
| auth | `GET /auth/cas/login?redirect=` | 公開 | 產生 `state` 並導向 CAS 登入頁；`redirect` 只接受站內路徑 | US-06、FR-01 |
| auth | `GET /auth/cas/callback` | 公開 | CAS 登入後的回呼：驗證 `state` 與票證，建立或對應會員、設定 session cookie，導回原頁 | US-06、FR-02 |
| auth | `POST /auth/dev-login` | 僅開發模式 | 不經 CAS 以指定學號與角色登入；正式環境回 404 | #90 |
| auth | `POST /auth/logout` | 公開 | 登出，刪除 session；body 帶 `{ cas: true }` 時另回傳 CAS 登出網址 | US-06、FR-02 |
| auth | `GET /auth/me` | 登入 | 目前使用者：學號、顯示名稱、已驗證的通知信箱與等待驗證的信箱、角色、系所、入學學年、個人化開關、自我描述、偏好領域；另附目前有效的停權與未確認的警告（#104） | US-06、24、27 |
| auth | `PATCH /auth/me` | 登入 | 修改顯示名稱（保留字檢查）、通知信箱（學校信箱以外需驗證）、系所、入學學年、個人化開關、自我描述、偏好領域 | FR-38、FR-49、#98～100 |
| auth | `POST`／`DELETE /auth/me/email-verification` | 登入 | 重寄驗證信（每小時最多 3 封，超過回 429）／取消修改信箱 | #99 |
| auth | `POST /auth/verify-email` | 公開 | 以驗證信中的 token 完成驗證；無效或過期回 400 `invalid_token` | #99 |
| auth | `POST /auth/me/interests/suggest` | 登入 | 依自我描述由 LLM 建議偏好領域，只回傳建議不儲存；每人每 10 分鐘 5 次，沒有設定 LLM 時回 503 | #98 |
| auth | `POST /auth/me/warnings/:warningId/acknowledge` | 登入 | 確認已讀管理員的警告，只能確認自己的；找不到或已確認過回 404 | US-27（#104） |
| auth | `DELETE /auth/me/interactions` | 登入 | 清除自己的行為紀錄，回傳清除的筆數 `{ cleared }` | US-25、FR-58（#108） |
| sources | `POST /sources` | 登入（未停權） | 提交來源，狀態一律為待審核 | US-13、FR-08 |
| sources | `GET /sources/mine` | 登入 | 自己提交的來源與審核狀態 | US-13、FR-09 |
| sources | `GET /sources` | 公開 | 訪客與一般使用者只看到已核准來源；管理員看到全部，可用 `?status=` 篩選 | US-14 |
| sources | `POST /sources/:sourceId/review` | 管理員 | 核准或退回；核准前須確認為海大單位或社團 | US-14、FR-10 |
| sources | `PATCH /sources/:sourceId/enabled` | 管理員 | 啟用或停用已核准的來源 | US-16、FR-11 |
| sources | `GET /sources/:sourceId/risk` | 公開 | 風險等級；原因與分數只給管理員 | US-15、FR-26 |
| ingestion | `POST /ingestion/:sourceId/fetch` | 管理員 | 手動擷取單一來源 | US-17、FR-14 |
| ingestion | `GET /ingestion/:sourceId/runs` | 管理員 | 最近 100 筆擷取紀錄 | US-17、FR-14 |
| events | `GET /events` | 公開 | 搜尋活動：`q`、`category`、`topic`、`audience`、`page`、`page_size`；登入且開啟個人化時預設回傳「跟我相關」，`scope=all` 切回全部；回應的 `personal` 說明是否可用與是否啟用 | US-01、24、FR-04～06、FR-49 |
| events | `GET /events/taxonomy` | 公開 | 資訊類別、內容領域、資訊受眾的選項 | #69 |
| events | `GET /events/:eventId` | 公開 | 活動詳細資料，含所有來源；登入且開啟個人化時記錄一次點閱（同一活動每天一次，#108） | US-02、FR-07 |
| events | `POST /events/:eventId/interactions` | 登入 | 回報點擊報名或原始公告連結，body 只接受 `{ "kind": "outbound_click" }`，回 204 | US-25、FR-57（#108） |
| events | `GET /events/:eventId/comments?sort=` | 公開 | 留言列表，回覆掛在上層留言下；`sort` 為 `oldest`、`newest`、`top` | US-10、FR-22、FR-45 |
| events | `POST /events/:eventId/comments` | 登入（未停權） | 新增留言；帶 `parentId` 時為回覆 | US-10、FR-22、FR-43 |
| events | `PATCH /events/:eventId/comments/:commentId` | 登入（留言者，未停權） | 編輯留言；有待審檢舉時回傳 409 `under_review` | FR-44、FR-47 |
| events | `DELETE /events/:eventId/comments/:commentId` | 登入（留言者或管理員） | 刪除留言；管理員刪除時一併結案該留言的檢舉 | FR-44 |
| events | `PUT`／`DELETE /events/:eventId/comments/:commentId/like` | 登入（未停權） | 按讚或收回讚 | FR-45 |
| events | `POST /events/:eventId/comments/:commentId/reports` | 登入（未停權） | 檢舉留言 | #65 |
| events | `GET /events/:eventId/ratings` | 公開 | 平均分數、評價人數、自己的分數 | US-11、FR-23 |
| events | `PUT /events/:eventId/ratings` | 登入（未停權） | 新增或修改評分 | US-11、FR-23 |
| events | `GET /events/duplicates` | 管理員 | 可能重複與已合併的活動配對 | US-20、FR-30 |
| events | `POST /events/duplicates/:eventId/merge` | 管理員 | 確認合併 | US-20、FR-30 |
| events | `POST /events/duplicates/:eventId/split` | 管理員 | 拆開或還原誤合併 | US-20、FR-30 |
| events | `GET /events/comment-reports` | 管理員 | 待審的留言檢舉 | #65 |
| events | `POST /events/comment-reports/:commentId/hide` | 管理員 | 隱藏留言，結案該留言的檢舉 | #65 |
| events | `POST /events/comment-reports/:commentId/dismiss` | 管理員 | 駁回檢舉 | #65 |
| subscriptions | `GET /subscriptions` | 登入 | 追蹤的類別、領域、來源、Email 通知開關與推播設定 | US-07、25 |
| subscriptions | `PUT`／`DELETE /subscriptions/:category` | 登入 | 追蹤或取消追蹤類別 | US-07、FR-19 |
| subscriptions | `PUT`／`DELETE /subscriptions/sources/:sourceId` | 登入 | 追蹤或取消追蹤來源 | #76 |
| subscriptions | `PUT`／`DELETE /subscriptions/topics/:topic` | 登入 | 追蹤或取消追蹤內容領域，和帳號頁的偏好領域是同一份設定 | #98 |
| subscriptions | `PATCH /subscriptions/settings` | 登入 | 開關 Email 通知；設定即時信每日上限 `pushDailyLimit`（0–20）、摘要時間 `digestHour`、勿擾時段 `quietStart`／`quietEnd`（0–23，台北時間整點），只更新有送的欄位（#108） | US-08、25、FR-51 |
| calendars | `GET /calendars/categories` | 公開 | 各類別的公開行事曆網址 | US-05 |
| calendars | `GET /calendars/categories/:category.ics` | 公開 | 類別公開行事曆 | US-05、FR-18 |
| calendars | `GET /calendars/sources` | 公開 | 可篩選與追蹤的來源 | #76 |
| calendars | `GET /calendars/events` | 公開；`scope=mine` 需登入 | 指定日期範圍內的活動（最多 100 天） | US-09、#76 |
| calendars | `GET /calendars/events/:eventId.ics` | 公開 | 下載單一活動的 `.ics` | #76 |
| calendars | `GET`／`PUT`／`DELETE /calendars/events/:eventId/mark` | 登入 | 查詢、設定或移除「加入／隱藏」標記；加入或隱藏時記錄行為（#108） | #76 |
| calendars | `GET /calendars/feed` | 登入 | 取得自己的同步網址 | US-09、#76 |
| calendars | `POST /calendars/feed/reset` | 登入 | 重設同步網址，舊網址立即失效 | #76 |
| calendars | `GET /calendars/feed/:token.ics` | 持有 token | 個人行事曆；給行事曆軟體使用 | US-09、FR-27 |
| map | `GET /map/events` | 公開 | 有地點的活動與座標：`from`、`to`、`category` | US-04、FR-29 |
| map | `GET /map/events/:eventId/location` | 公開 | 單一活動的座標與建物名稱 | US-03、FR-28 |
| moderation | `GET /admin/users?q=&filter=&page=&pageSize=` | 管理員 | 使用者清單：`q` 比對顯示名稱或完整學號，`filter=suspended` 只列出停權中的人；學號已遮蔽 | US-27（#104） |
| moderation | `GET /admin/users/:userId` | 管理員 | 使用者摘要與完整處分歷史 | US-27（#104） |
| moderation | `POST /admin/users/:userId/warnings` | 管理員 | 警告使用者，原因 1–500 字 | US-27（#104） |
| moderation | `POST /admin/users/:userId/suspensions` | 管理員 | 停權：原因 1–500 字，`durationDays` 為 1–365，省略為永久 | US-27（#104） |
| moderation | `POST /admin/users/:userId/suspensions/lift` | 管理員 | 解除目前有效的停權 | US-27（#104） |
| health | `GET /health` | 公開 | 伺服器狀態 | 無 |

**【未實作】** US-18 的第二部分沒有對應 API：靜態 HTML 選擇器推測、核准後自動試跑、擷取設定存檔、試跑預覽與「需人工設定」管理介面。程式中已有 `detectSourceType` 與 `generateExtractionConfig`，但還沒有接到 API 與排程。

### 2.3 共用規則

| 項目 | 規則 |
|---|---|
| 資料格式 | 請求與回應皆為 JSON（`.ics` 例外）；欄位名稱用 camelCase |
| 身分驗證 | 登入後，後端在 httpOnly cookie `eventou_session` 存放隨機 token，有效 7 天；資料庫只存 token 的 SHA-256。全域 middleware `authenticate` 每個請求都查一次 session，把使用者放進 `req.user` |
| 權限檢查 | 需登入的路由掛 `requireAuth`，管理員路由掛 `requireRole('admin')`；權限一律在後端檢查，前端只負責隱藏按鈕 |
| 時間格式 | 活動時間為 `+08:00` 的 ISO 8601 字串，例如 `2026-11-25T14:00:00+08:00`；查詢參數的日期為台北日期 `YYYY-MM-DD` |
| 分頁 | 搜尋 API 使用 `page`、`page_size`（預設 20，上限 100），回應包含 `items`、`page`、`pageSize`、`total` |
| 錯誤格式 | `{ "error": "錯誤代碼", "message": "給使用者看的說明", "fields": { "欄位": "原因" } }`；`fields` 只在欄位驗證失敗時出現 |

| HTTP 狀態碼 | 錯誤代碼範例 | 使用時機 |
|---|---|---|
| 400 | `validation_error`、`invalid_date_range`、`own_comment`、`invalid_reason`、`invalid_duration`、`self`、`is_admin` | 欄位格式錯誤、日期範圍不合理、檢舉自己的留言、處分原因或天數不合格、處分自己或管理員（#104） |
| 401 | `unauthorized` | 未登入呼叫需登入的 API |
| 403 | `forbidden`、`suspended` | 角色不符，例如一般使用者呼叫管理員 API；被停權者使用互動功能，回應附 `suspension`（原因與到期時間，#104） |
| 404 | `not_found`、`user_not_found` | 資源不存在，或活動未發布、來源未核准；管理員處分不存在的使用者 |
| 409 | `already_reviewed`、`not_approved`、`already_reported`、`already_running`、`source_not_eligible`、`under_review`、`already_suspended`、`not_suspended` | 審核已審核過的來源、啟用或停用未核准的來源、重複檢舉、來源正在擷取、擷取未核准或已停用的來源、編輯有待審檢舉的留言、重複停權或解除沒有停權的人 |
| 429 | `too_many_requests`、`rate_limited` | 驗證信寄送太頻繁、AI 建議偏好領域次數太多 |
| 502、503 | `mail_failed`、`llm_unavailable` | 驗證信寄送失敗、沒有設定 LLM 或呼叫失敗 |

CAS 回呼是瀏覽器導向，不回傳 JSON：票證無效、CAS 連不上或 `state` 不符時，導回登入頁並在網址帶錯誤代碼，由登入頁顯示訊息。

---

## <span id="section3">3. 流程設計 (Process Design)</span>

### 3.1 流程設計說明

系統流程依觸發者分成兩類：

- **背景排程**：擷取排程每小時把公告整理成活動並偵測重複（3.2、3.3，整理時的 LLM 分支見 3.10）；通知排程每 5 分鐘把新活動排入即時信或每日摘要並寄出（3.4、3.11）。使用者不必在線上。
- **使用者操作**：一般使用者提交來源、管理員審核（3.5），管理員處理可能重複的活動（3.6），使用者追蹤並同步行事曆（3.7），以 CAS 登入（3.9），留言被檢舉與審核（3.12），管理員警告或停權使用者（3.13）。

主要資料的狀態轉換整理在 3.8。

### 3.2 公告擷取流程

![公告擷取流程](https://hackmd.io/_uploads/H1EBvriAMl.png)

單一來源失敗（逾時、HTTP 錯誤、頁面結構改變）只會讓這個來源的擷取紀錄記為 `failure`，排程繼續處理下一個來源。整理單一公告時發生的錯誤也只記在錯誤訊息中，不會中斷這個來源的擷取。管理員可以用 `POST /api/ingestion/:sourceId/fetch` 手動觸發同一段流程；同一個來源正在擷取時回傳 409。

### 3.3 公告整理與重複偵測流程

![公告整理與重複偵測流程](https://hackmd.io/_uploads/S1qE-HsAfx.png)

日期解析無法確定時，活動會標為 `needs_review`，系統不會用擷取日期代替活動日期。重複分數的計算方式見設計議題 1。

### 3.4 新活動通知流程

![新活動通知流程](sdd-images/flow-notify.png)

系統用「這個活動有沒有派送紀錄」判斷是否為新活動，不依賴擷取當下的回傳值。因此重跑擷取、更新活動內容都不會重複寄信；`needs_review` 的活動修正後轉為已發布時，才第一次通知。v0.8：追蹤的內容領域（#98）也算在通知對象內；沒有通知信箱的使用者不排入通知，信箱改成其他地址時要驗證後才寄到新信箱（#90、#99）。

v0.9（#108）：派送與即時寄送各多了一段，並新增每日摘要（上圖第三欄）：

- **派送**：建立寄送紀錄時，替每位收件人算推播分數，決定這筆是即時信（`immediate`）還是每日摘要（`digest`），並寫入推薦原因。
- **即時信**：每輪照舊寄出；但當天已寄滿每日上限，或現在落在勿擾時段時，改排入摘要，紀錄仍為 `pending`。
- **每日摘要**：過了使用者設定的摘要時間後的第一輪，把該時間以前排入的摘要通知合成一封寄出，同一天只寄一封。

計分與分流規則見 3.11。

### 3.5 來源提交與審核流程

流程圖中每個步驟上方的標籤標示由誰執行：使用者、系統或管理員。

![來源提交與審核流程](https://hackmd.io/_uploads/ryLJEBs0fl.png)

核准前必須勾選「已確認此來源為海大單位或社團」，退回則不需要。只有 `pending` 的來源能審核，已審核的來源回傳 409。

**【未實作】** 核准後系統還不會自動產生擷取設定。目前擷取設定寫在程式碼 `ingestion.config.ts` 中，使用者新提交的來源核准後，需要組員補上設定才會真的被擷取（見設計議題 5）。

### 3.6 重複活動處理流程

步驟上方的標籤同樣標示執行者。

![重複活動處理流程](https://hackmd.io/_uploads/ry_yNBjAGe.png)

已自動合併（`merged`）的配對也列在同一頁，管理員發現誤合併時可以還原。合併只改 `duplicate_of` 與 `dedup_status`，不刪除任何活動，所以還原不會遺失資料。

### 3.7 追蹤與行事曆同步流程

![追蹤與行事曆同步流程](https://hackmd.io/_uploads/Hk8HPSoRMx.png)

「我的行事曆」不另外儲存活動清單。一個活動出現在使用者的行事曆有兩種情況：使用者手動加入；或使用者追蹤了它的類別或來源，而且沒有把它隱藏。新活動發布後，下一次查詢就會出現。

### 3.8 狀態轉換

**來源（sources）**：審核狀態與啟用狀態是兩個獨立欄位，只有「已核准且啟用中」的來源會被擷取。

![來源狀態圖](https://hackmd.io/_uploads/rJ_SwSoAzg.png)

**活動（events）**：`status` 決定能不能對外顯示，`dedup_status` 決定是否因重複而被藏起來。

![活動狀態圖](https://hackmd.io/_uploads/rJtrwSj0Ge.png)

**通知寄送紀錄（event_notifications）**

![通知狀態圖](sdd-images/state-notify.png)

**留言檢舉（comment_reports）**：同一人對同一則留言只有一筆檢舉，結案後可以因為留言被編輯而回到待審（#87）。

![留言檢舉狀態圖](sdd-images/state-reports.png)

**通知信箱驗證（email_verifications，#99）**：每寄一封驗證信新增一筆，同一位使用者同時只有一筆 `pending`。

![信箱驗證狀態圖](sdd-images/state-email.png)

**通知的寄送方式（event_notifications.delivery，#108）**：派送時決定 `immediate` 或 `digest`。`immediate` 的紀錄在寄送時遇到每日上限或勿擾時段，會改成 `digest`，狀態仍是 `pending`；`digest` 不會再改回 `immediate`。通知狀態圖下方的註記說明了這個轉換。

**使用者處分（user_sanctions，#104）**：

![使用者處分狀態圖](sdd-images/state-sanctions.png)

- 警告：建立後為「未確認」，使用者按「我知道了」後寫入 `acknowledged_at`，變成「已確認」。
- 停權：建立後為「停權中」；管理員解除（寫入 `lifted_at`）後為「已解除」，超過 `expires_at` 後為「已期滿」，兩者都不再限制。永久停權沒有到期時間，只能由管理員解除。同一位使用者同時只能有一筆有效的停權。

### 3.9 CAS 登入流程（#90）

![CAS 登入流程](sdd-images/seq-cas.png)

學號只在後端使用；第一次登入時依學號建立會員，並推得系所與入學學年（見 3.11）。

### 3.10 公告整理的 LLM 分支（#69）

3.3 的「擷取欄位、分類」一步改為下圖；驗證、upsert 與重複偵測不變。

![LLM 整理公告流程](sdd-images/flow-llm.png)

- 只有內容有變更（`processed_at` 為空）的公告會整理。LLM 結果以「公告內容＋提示版本」的雜湊與模型名稱為鍵快取在 `llm_extractions`，內容沒變就不再呼叫（FR-42）。
- 沒有設定、逾時（`LLM_TIMEOUT_MS`，預設 60 秒）或回應格式不符時，退回規則式擷取，排程不中斷（FR-41）。
- 判定不是活動時標為 `is_event = 0`，維持 `needs_review`、原因為「非活動公告」，不算在待審活動裡。
- 信心低於 0.6 時仍採用 LLM 的欄位，但加上待審原因「整理結果信心偏低，需人工確認」。
- 列表頁沒有日期的公告，以 LLM 從內文讀到的發布日期回填 `raw_announcements.published_at`，之後重新擷取不會再蓋回空值。
- 既有公告可用 `npm run events:reprocess -w backend` 重新整理。

### 3.11 跟我相關與個人化推播（#88、#98、#108）

![跟我相關與個人化推播流程](sdd-images/flow-recommend.png)

**跟我相關**：登入、開啟個人化，而且有系所、年級、偏好領域或行為紀錄其中一項時，首頁預設只列出「跟我相關」的活動。搜尋 API 先依篩選條件查出活動，逐筆以 `relevanceScore()` 計分，只保留分數 ≥ `RELEVANT_SCORE`（2）的活動，依分數排序後分頁。活動數量是數百筆等級，所以在程式中排序，不寫成 SQL。

| 訊號 | 分數 | 資料來源 |
|---|---|---|
| 活動的適用系所包含使用者的系所 | +3 | `events.audience_departments` |
| 活動領域與系所相關（資工：資訊、資安、AI +2，電機、創業 +1），取最高者 | +1～+2 | `DEPARTMENT_TOPICS` |
| 活動領域符合使用者的偏好領域 | 每個 +2，最多 +4 | `users.interest_topics`（#98） |
| 只開放給教職員或校外人士的活動 | −3 | `events.audiences` |
| 活動指定了適用年級：符合 +1，不符合 −2 | +1／−2 | `events.audience_grades` |
| 只給研究生的活動（使用者有年級時） | −1 | `events.audiences` |
| 1–2 年級遇到營隊／社團活動；3 年級以上遇到職涯實習、升學 | +1 | 類別與領域 |
| 行為偏好：過去 90 天的行為依時間衰減，算出對領域、類別、來源的偏好（#108） | −3～+4 | `event_interactions` |

- **系所與年級**：海大沒有公開學號編碼規則，目前只確定資工系學士班：8 碼 `0yy57xxx`，`yy` 為入學學年末兩碼。其他學號推不出系所，使用者可在帳號頁自行設定。年級 = 目前學年 − 入學學年 + 1（學年從 8 月 1 日起算），超過 4 算 4。
- **偏好領域**（#98）：使用者在帳號頁寫一段自我描述，按「AI 建議領域」由 LLM 從 27 個內容領域中挑選，使用者確認後才儲存。行事曆的「追蹤領域」是同一份設定，追蹤的領域有新活動時，也會出現在我的行事曆並寄 Email 通知。
- 權重集中在 `events.relevance.ts`，之後換成推薦演算法時只替換計分函式（NFR-20）。

**行為紀錄（#108）**：開啟個人化的使用者做下列事情時，寫入 `event_interactions`：點進活動頁（同一活動每個台北日只記一次）、加入或隱藏行事曆、點報名或原始公告連結、評分、按讚、留言。關閉個人化時不記錄。

**行為偏好**（`events.behavior.ts`）：

| 行為 | 權重 |
|---|---|
| 加入行事曆 | +3 |
| 點報名或原始公告連結 | +2 |
| 點進活動頁、按讚、留言 | 各 +1 |
| 評分 ≥ 4／評分 ≤ 2 | +3／−2 |
| 隱藏 | −3 |

- 每筆權重乘上時間衰減 0.5^(經過天數 ÷ 21)，也就是半衰期 21 天。
- 權重完整分給活動的每個內容領域；資訊類別與來源只各分 0.25 倍，避免隱藏一場藝術講座，就壓低同一來源的所有講座。
- 同一活動先加入後隱藏、或改過評分，只算最後一次。
- 替新活動計分時，取它各領域偏好的平均，再加上類別與來源的偏好，最後以 tanh 平滑地限制在 −3～+4，少數幾次點擊不會把推薦帶偏。

**個人化推播（US-25，#108）**：沿用設計議題 2 的派送與寄送兩步，派送時多算一次推播分數。

- **推播分數** = 相關度（含行為偏好）＋追蹤命中 3 分＋熱門度 log₂(1 + 加入行事曆的人數)。分數 ≥ 1.5 即時寄送，否則併入每日摘要。
  - 追蹤命中的 3 分本身就超過門檻，所以只有反向訊號（常隱藏、給低分的類型）或受眾不符的活動，才會改進摘要。
- **只推播追蹤的活動**：追蹤的類別、來源或領域有新活動一定會收到，分數只決定即時或摘要；沒有追蹤的活動不推播，只影響站內「跟我相關」的排序。
- **頻率控制**：即時信每日上限（預設 3 封，可設 0–20）、勿擾時段（預設 22:00–08:00，可跨午夜，開始等於結束代表不設勿擾）。超過上限或落在勿擾時段的即時信改排入摘要，不會遺失（FR-51）。
- **每日摘要**：過了使用者設定的摘要時間（預設 08:00）後的第一輪通知排程，把在摘要時間以前排入的通知合成一封；之後才排入的等隔天，同一天只寄一封，避免深夜補寄當天的摘要。
- **推薦原因**：派送時寫入 `event_notifications.reasons`，最多 3 條，例如「你追蹤了「講座」類別」「適合資工系」「你常看「資安」相關活動」；即時信與摘要都會列出（FR-52）。
- 寄送紀錄沿用 `event_notifications` 的 `(event_id, user_id)` 唯一約束，即時與摘要都不會重複寄同一活動（FR-21）。
- 權重與門檻集中在 `BEHAVIOR_SETTINGS`（`events.behavior.ts`）與 `PUSH_SETTINGS`（`subscriptions.push.ts`）兩個設定物件（NFR-20）。

### 3.12 留言的編輯、刪除與檢舉（#79、#87）

![留言操作流程](sdd-images/flow-comments.png)

管理員刪除留言時，隱藏留言與結案檢舉在同一個交易中完成，不會出現留言已隱藏、檢舉卻還在待審的情況。

### 3.13 使用者警告與停權（#104）

狀態變化見 3.8 的使用者處分狀態圖。

1. 管理員以 `GET /api/admin/users` 依顯示名稱或完整學號找到使用者，再以 `GET /api/admin/users/:userId` 查看處分歷史。
2. **警告**：填寫原因（1–500 字）。使用者下次開網站時，`GET /api/auth/me` 的 `warnings` 會列出未確認的警告；使用者按「我知道了」後，系統記錄確認時間。
3. **停權**：填寫原因與天數（1–365 天，不填為永久）。停權期間仍可登入、瀏覽、使用行事曆與刪除自己的留言；留言、編輯留言、按讚、檢舉、評分、提交來源會回 403 `suspended`，並附上原因與到期時間。到期後自動恢復，管理員也可以提前解除。
4. 不能處分自己或其他管理員；已有有效停權時，要先解除才能重新停權。

處分紀錄全部保留，管理員看得到誰在何時處分、何時解除。**【未實作】** 前端的使用者管理頁、警告橫幅與停權提示，由 #104 的第二個 PR 補上。

---

## <span id="section4">4. 使用者畫面設計 (User Interface Design)</span>

畫面依 SRD 第 5 節的頁面清單（UI-01～UI-13）實作；#104 的使用者管理頁（UI-14）尚未完成，所以本節沒有對應畫面。整體採雜誌排版風格，頂端導覽列依角色顯示功能：訪客看到「活動、地圖、行事曆、提交來源」，管理員另外看到「來源管理、重複活動、留言檢舉」；登入後導覽列顯示顯示名稱（連到帳號頁）與「登出」。

> 截圖來自本機執行的 main 分支，資料庫為本機開發資料庫的複本，活動為實際擷取的海大公告，留言與使用者為示範資料。v0.8 的新截圖（標示「v0.8」）來自 commit `5ce8273`，活動以規則式整理，所以沒有 LLM 摘要。

### 4.1 首頁與活動搜尋（UI-01，`/`）

頁首有關鍵字搜尋框與類別篩選，下方「本期活動」依開始時間由近到遠列出尚未結束的活動，每張卡片顯示類別、標題、時間與地點。最上方的跑馬燈列出即將開始的活動，刊頭日期為台北時間的今天。搜尋與瀏覽都不需登入。

v0.8：搜尋區有資訊類別、內容領域、資訊受眾三個篩選（#69）。登入且開啟個人化的使用者，列表標題為「跟我相關」，右側可一鍵切回「全部」（#88）；活動卡片顯示類別與領域。

v0.9：「跟我相關」也會參考使用者的行為紀錄，沒有填系所與偏好領域的人，瀏覽幾個活動後也會出現推薦（#108）。沒有照片的活動從預設照片池挑一張，#107 加入 27 張基隆景點照片；頁尾的照片署名改為逐張列出景點、作者與授權連結。

![首頁：跟我相關（v0.8）](sdd-images/ui-home.jpg)

![首頁與搜尋](https://hackmd.io/_uploads/S1YdOq5CMg.jpg)

![本期活動列表](https://hackmd.io/_uploads/SkUcOq9AGx.jpg)

### 4.2 活動詳細頁（UI-02，`/events/:eventId`）

頁面依序顯示：

1. 時間、地點、類別、主辦單位
2. 活動說明：其中的 `http`、`https` 網址可直接點擊，在新分頁開啟（#84）
3. 加入行事曆：加入或隱藏、加到 Google 日曆、下載 `.ics`
4. 來源：合併過的活動列出所有原始公告。示範截圖中的活動由兩個來源合併
5. 分享按鈕：複製活動固定網址
6. 地點地圖：預設平面，可切換立體；地點對得到 3D 模型中的建物時自動聚焦該建物（#80）
7. 評價與留言：訪客只能看，登入後才能評分、留言、回覆與按讚；細節見 4.9

v0.9：開啟個人化的使用者點報名連結、原始公告連結或說明中的網址時，前端在背景回報一次點擊（`keepalive`，連結在新分頁開啟也不會中斷），畫面沒有變化（#108）。

![活動詳細頁](https://hackmd.io/_uploads/rkR5_cq0zx.jpg)

![活動詳細頁（v0.8）](sdd-images/ui-event.jpg)

### 4.3 行事曆（UI-03，`/calendars`）

站內月曆可以切換月份，並依類別與來源篩選。登入後可以在「我的行事曆」與「全部活動」之間切換。點選日期後，右側列出當日活動；每筆活動可以加入或隱藏、加到 Google 日曆、下載 `.ics`。頁面下方另有「追蹤」區塊（類別、來源、Email 通知開關）與「同步到你的行事曆」區塊。原本 SRD 中分開的「我的訂閱」（UI-05）與「個人行事曆」（UI-08）頁面已整併到這裡（#76）。

![行事曆](https://hackmd.io/_uploads/S1O9u59CGx.jpg)

v0.8：追蹤區塊新增「領域」，和帳號頁的偏好領域是同一份設定（#98）。

![行事曆的追蹤區塊（v0.8）](sdd-images/ui-follow.jpg)

### 4.4 校園活動地圖（UI-09，`/map`）

使用者可以依日期範圍（今天、未來 7 天、未來 30 天）與類別篩選活動。地圖有兩種模式：

- **立體**：Three.js 繪製的 3D 校園模型，標出有活動的建物，常辦活動的場地可以展開樓層。
- **平面**：Leaflet 地圖，標記依類別上色，密集時會聚合。

兩種模式切換時保留目前選取的建物（無縫切換）。地點對不到校內建物的活動，列在地圖下方。#89 降低 3D 模型每格的繪製量並修正共面閃爍，一般筆電旋轉時約由每秒 35 格提升到 66 格（NFR-26）。

![校園活動地圖（立體）](https://hackmd.io/_uploads/rks5Oc9Czx.jpg)

![校園活動地圖（平面）](https://hackmd.io/_uploads/SJZiu9cRMe.jpg)

### 4.5 登入（UI-04，`/login`）

v0.7 起（#90）登入改用海大 CAS：正式站的登入頁直接轉到海大 CAS，登入完成回到原本的頁面；只有 CAS 登入失敗回來時，才停在下圖的畫面。註冊與密碼欄位都已移除。開發模式（`npm run dev`）的登入頁改為「模擬登入」，可輸入任意學號並選擇角色；正式建置不含這個表單。

![登入失敗時的登入頁（v0.8）](sdd-images/ui-login.jpg)

### 4.6 提交來源（UI-06，`/sources/new`）

一般使用者填寫來源名稱、網址、類型後送出。下方「我提交的來源」列出審核狀態；已核准的來源另外顯示風險等級。

![提交來源頁](https://hackmd.io/_uploads/S1cqOcqAfl.jpg)

### 4.7 來源管理（UI-07，`/admin/sources`）

管理員可以依審核狀態切換清單。每個待審核來源都有「已確認此來源為海大單位或社團」勾選框、備註欄與核准、退回按鈕。風險提示欄列出等級、總分與各項原因；這些提示只供參考，不會改變審核或啟用狀態。已核准的來源另外有啟用或停用按鈕。

![來源管理頁](https://hackmd.io/_uploads/SkTcuc50Gl.jpg)

### 4.8 重複活動管理（UI-10，`/admin/duplicates`）

上半部是「可能重複」的配對，下半部是「已合併」的配對。每組配對並排顯示保留的活動與另一筆活動的時間、地點、來源，以及重複分數。可能重複的配對可以確認合併或拆開，已合併的配對可以還原成兩筆獨立活動。

![重複活動管理頁](https://hackmd.io/_uploads/Bkgo_c9RMe.jpg)

### 4.9 活動留言（UI-02 下半部，#79、#100）

- 上方是排序切換（最舊、最新、最多讚）與留言框；訪客看到「登入後留言」。
- 每則留言顯示留言者、時間、留言者給這個活動的星等、「已編輯」標記、讚數與「回覆」按鈕；自己的留言另有「你」標記。
- 回覆只有一層，縮排顯示在上層留言下；回覆一則回覆時，新回覆仍掛在同一則上層留言下。
- 管理員的留言名稱旁有「管理員」盾牌徽章，左側有金色細線（#100）。
- 每則留言右上角有「⋯」選單：自己的留言顯示「編輯」「刪除」，別人的留言顯示「檢舉」，管理員另外可以刪除任何留言。
- 被檢舉、等待審核的留言按「編輯」時，顯示「這則留言被檢舉、正在等待管理員審核，審核完成前無法編輯」（#87）。

![活動留言（v0.8）](sdd-images/ui-comments.jpg)

### 4.10 留言檢舉審核（UI-11，`/admin/comment-reports`）

管理員看到所有有待審檢舉的留言，依最早被檢舉的時間排序。每筆顯示檢舉次數、各原因的次數、最早檢舉時間、留言內容、留言者與所屬活動，以及檢舉者填寫的補充說明（不顯示檢舉者是誰），下方有「隱藏留言」「駁回檢舉」兩個按鈕。導覽列中管理員名稱旁顯示盾牌徽章。

![留言檢舉審核頁（v0.8）](sdd-images/ui-admin-reports.jpg)

### 4.11 帳號（UI-12，`/account`）

- 顯示學號（只有本人看得到）與身分；管理員的身分欄顯示徽章。
- 顯示名稱：預設為遮蔽的學號加短代碼；一般使用者不可使用保留字（#100）。
- 通知信箱：預設為學校信箱。改成其他地址時出現黃色提示框，說明新信箱等待驗證、驗證前通知仍寄到哪裡，並提供「重寄驗證信」「取消修改」（#99）。
- 個人化推薦：開關、系所、入學學年（由學號推得，可自行修正），下方顯示推算出的年級（#88）。
- 關於我與偏好領域：寫一段自我描述，按「AI 建議領域」取得建議，再自行勾選 27 個領域（#98）。
- 推播設定（#108）：即時信每日上限（下拉選單 0–10，API 接受 0–20）、每日摘要時間、勿擾開始與結束時間，按「儲存」後生效。
- 行為紀錄（#108）：在個人化推薦區說明會記錄哪些行為、保留 90 天、關閉個人化就不記錄；「清除我的行為紀錄」按鈕清除後顯示清除的筆數。

![帳號頁（v0.8）](sdd-images/ui-account.jpg)

> v0.9 註：截圖為 v0.8，還沒有推播設定與清除行為紀錄。

---

## <span id="section5">5. 資料設計 (Data Design)</span>

### 5.1 資料庫 Schema

資料庫為 SQLite，schema 由 `backend/src/db/migrations/index.ts` 的 23 個 migration 依序建立。後端啟動時自動執行尚未套用的 migration；已上線的 migration 不修改，變更 schema 一律新增一筆。v0.7 之後新增的是：15 留言回覆、按讚與編輯；16 `users` 改以學號識別（#90）；17、19 預設顯示名稱（#90、#100）；18 `email_verifications`（#99）；20 LLM 整理結果、內容領域與個人化欄位（#69、#88）；21 資訊受眾與偏好領域（#98）；22 `user_sanctions`（#104）；23 `event_interactions`，以及 `event_notifications` 的 `delivery`、`reasons` 與 `user_calendar_settings` 的推播設定欄位（#108）。

Schema 依資料的用途分成三張圖。灰色表頭的資料表在另一張圖中有完整欄位，這裡只列出主鍵，用來表示跨圖的關聯。

**來源與活動**

![ER 圖：來源與活動](sdd-images/er-sources.png)

**追蹤、行事曆與通知**

![ER 圖：追蹤、行事曆與通知](sdd-images/er-follow.png)

**帳號與互動**

![ER 圖：帳號與互動](sdd-images/er-accounts.png)

v0.8 新增的「追蹤內容領域」存在 `users.interest_topics`，沒有另建資料表，所以 ER 圖上看不到。

圖中只列出重要欄位。

- **PK（Primary Key，主鍵）**：每一筆資料的唯一識別，不能重複也不能為空。圖中一張表有兩個 PK 時，代表這兩個欄位合起來是主鍵。
- **FK（Foreign Key，外鍵）**：存放另一張表的主鍵，用來建立兩張表的關聯。
- **UK（Unique Key，唯一鍵）**：值不能重複，但不是主鍵。

| 資料表 | 用途 | 重要設計 |
|---|---|---|
| users | 會員資料 | 以唯一的 `student_id` 識別，不再有 `password_hash`（#90）；`email` 是已驗證的通知信箱，可為空，沒有信箱的使用者不排入通知；`role` 只能由後端指令 `user:set-role <學號>` 設定；`department`、`admission_year`、`personalize` 供跟我相關使用（#88）；`interest_description`、`interest_topics` 為自我描述與偏好領域（#98）。migration 16 保留舊帳號（`student_id` 為空，無法再登入）與其關聯資料，並清空所有 session |
| sessions | 登入狀態 | 只存 token 的 SHA-256，資料庫外洩時無法直接拿 token 登入；使用者刪除時一併刪除 |
| email_verifications | 通知信箱驗證 | 每寄一封驗證信新增一筆（重寄也是），用來計算每小時 3 封的限制；`token_hash` 只存 SHA-256；`status` 為 `pending`、`verified`、`cancelled`（#99） |
| sources | 資訊來源 | `review_status` 與 `enabled` 是兩個欄位；審核者、時間、備註、海大確認在審核前為 NULL |
| raw_announcements | 擷取到的原始公告 | `(source_id, url)` 唯一；內容變更時把 `processed_at` 清空，代表需要重新整理 |
| llm_extractions | LLM 整理結果快取 | 主鍵為「公告內容＋提示版本」的雜湊與模型名稱；提示改版或換模型時自然失效，不需手動清除（#69） |
| ingestion_runs | 每次擷取的紀錄 | 供管理員查看，也是風險等級（失敗率、連續失敗）的計算依據 |
| events | 統一格式的活動 | `(source_id, original_url)` 唯一；CHECK 約束保證 `published` 的活動一定有標題、類別、開始時間且沒有待審原因；`category` 為資訊類別（單選），`topics`、`audiences` 為內容領域與資訊受眾（JSON 陣列）；`summary`、`is_event`、`audience_departments`、`audience_grades` 由 LLM 整理（#69、#88） |
| event_distinct_pairs | 管理員判定「不是重複」的配對 | `event_id < other_event_id`，同一組配對只存一筆；重跑擷取時跳過這些配對 |
| category_subscriptions、source_follows | 追蹤的類別與來源 | 使用者與類別（或來源）組成主鍵，重複追蹤不會產生第二筆 |
| calendar_event_marks | 對單一活動的標記 | `added` 為手動加入，`hidden` 為從我的行事曆隱藏 |
| user_calendar_settings | 同步網址 token、Email 通知開關與推播設定 | 沒有資料列時視為通知開啟、推播設定為預設值（每日 3 封、08:00 摘要、22:00–08:00 勿擾）；第一次需要時才建立；`push_daily_limit` 限 0–20，`digest_hour`、`quiet_start`、`quiet_end` 限 0–23（#108） |
| event_notification_dispatches | 活動是否已派送通知 | 每個活動一筆，是判斷「新活動」的依據 |
| event_notifications | 每位使用者的寄送紀錄 | `(event_id, user_id)` 唯一，同一活動對同一人只寄一次；記錄嘗試次數與最後錯誤；`delivery` 為 `immediate` 或 `digest`，`reasons` 為推薦原因的 JSON 陣列（#108） |
| event_interactions | 行為紀錄（#108） | `kind` 限 7 種：`view`、`calendar_add`、`calendar_hide`、`outbound_click`、`rating`、`like`、`comment`；`value` 存評分；使用者或活動刪除時一併刪除；超過 90 天的紀錄由通知排程刪除；以 `(user_id, created_at)` 建索引 |
| user_sanctions | 警告與停權（#104） | `kind` 為 `warning` 或 `suspension`；`expires_at` 為空代表永久停權；`acknowledged_at` 是警告的確認時間，`lifted_at`、`lifted_by` 是解除時間與解除者；有效停權為未解除且未到期；紀錄不刪除，處分者的帳號刪除時 `created_by` 改為空值 |
| event_comments | 留言 | 被管理員隱藏的留言保留在資料庫，`hidden_at` 有值時不對外顯示；`parent_id` 指向上層留言（只有一層）；留言者刪除時只設定 `deleted_at`，有回覆的留言顯示「此留言已刪除」；`edited_at` 記錄最後編輯時間 |
| comment_likes | 留言按讚 | `(comment_id, user_id)` 為主鍵，同一人對同一則只能按一次讚 |
| comment_reports | 留言檢舉 | `(comment_id, reporter_id)` 唯一，同一人不能重複檢舉同一則留言；結案後留言被編輯時，同一筆改回 `pending`（#87） |
| event_ratings | 評價 | `(event_id, user_id)` 為主鍵，再次評分就是修改 |

**published_events view**：系統中所有對外顯示的活動都從這個 view 讀取。它只包含 `status = 'published'`、而且沒有被合併到另一筆已發布活動的活動。保留的活動缺少地點、主辦或報名連結時，view 會用合併進來的活動補上；補值只發生在 view 裡，`events` 的原始資料不變，所以還原合併後兩筆活動會回到各自原本的內容。

### 5.2 檔案結構

採 npm workspaces 管理前後端，在根目錄執行指令即可同時操作兩邊。

```text
EVENTOU/
├── package.json                 npm workspaces、共用指令（dev、lint、test、build）
├── backend/                     後端（Node.js + Express + TypeScript）
│   ├── .env.example             環境變數範本（CAS、LLM、擷取、通知、SMTP、重複門檻）
│   ├── .env.development         只由 npm run dev 載入，開啟模擬登入
│   └── src/
│       ├── index.ts             執行 migration、啟動 HTTP 伺服器與兩個排程
│       ├── app.ts               建立 Express app、掛載各模組 router
│       ├── db/                  SQLite 連線、migration
│       ├── shared/              跨模組共用函式（活動日期範圍）
│       └── modules/
│           ├── auth/            CAS 登入（cas.ts）、session、帳號資料、信箱驗證（auth.emailVerification.ts）、顯示名稱規則（auth.displayName.ts）、權限 middleware
│           ├── sources/         來源提交、審核、啟用、風險評估、海大來源種子資料
│           ├── ingestion/       擷取設定、HTML／RSS／iCal 擷取器、排程
│           ├── events/          公告轉換（events.llm.ts 與規則）、日期解析、分類、搜尋、相關度計分（events.relevance.ts）、行為紀錄與行為偏好（events.interactions.ts、events.behavior.ts）、重複偵測、留言、評價、檢舉
│           ├── subscriptions/   追蹤、推播分數與頻率設定（subscriptions.push.ts）、即時信與每日摘要、通知排程
│           ├── calendars/       月曆、我的行事曆、.ics 產生
│           ├── map/             海大建物對照表、地圖活動
│           ├── moderation/      管理員警告與停權、requireNotSuspended（#104）
│           └── health/          健康檢查
├── frontend/                    前端（React + Vite + TypeScript）
│   ├── index.html               主應用程式入口
│   ├── campus-3d.html           3D 校園模型頁（以 iframe 嵌入）
│   ├── vite.config.ts           開發時把 /api 轉發到後端
│   └── src/
│       ├── app/                 Router 與共用版面 Layout
│       ├── features/            依功能分資料夾，每個資料夾有自己的頁面、元件與 api.ts
│       │   ├── auth/            登入頁、帳號頁、驗證信箱頁、管理員徽章、AuthProvider、RequireAuth
│       │   ├── events/          搜尋頁、活動詳細頁、留言、評價、重複活動與檢舉管理頁、預設活動照片與署名（defaultPhotos.ts）
│       │   ├── calendars/       行事曆頁、月曆、追蹤與同步面板
│       │   ├── map/             校園活動地圖、Leaflet 地圖、3D 模型
│       │   ├── sources/         提交來源頁、來源管理頁
│       │   └── subscriptions/   追蹤 API、推播設定面板（PushSettingsPanel）
│       └── shared/              類別色、共用元件
└── docs/                        需求、Event 格式、擷取、重複偵測說明
```

每個後端模組都依同一套命名分檔：`*.router.ts` 定義 API 路由，`*.service.ts`／`*.repository.ts` 放商業邏輯與資料存取，`*.test.ts` 放測試。

### 5.3 JSON 結構

以下範例取自實際執行的 API 回應，部分欄位省略；5.3.10、5.3.11 為本機預覽環境的示範資料；5.3.12 依程式的回應格式撰寫。

#### 5.3.1 搜尋活動 `GET /api/events?q=AI&page_size=2`

```json
{
  "items": [
    {
      "id": 2,
      "title": "生成式 AI 應用講座",
      "category": "lecture",
      "categoryLabel": "講座",
      "startTime": "2026-11-25T14:00:00+08:00",
      "endTime": "2026-11-25T16:00:00+08:00",
      "allDay": false,
      "location": "電資暨綜合教學大樓 B12"
    }
  ],
  "page": 1,
  "pageSize": 2,
  "total": 4,
  "categories": [
    { "code": "lecture", "label": "講座" },
    { "code": "workshop", "label": "工作坊／研習" },
    { "code": "exhibition", "label": "展覽" },
    { "code": "sports", "label": "運動" },
    { "code": "welfare", "label": "餐飲／福利" }
  ]
}
```

回應附上 `categories`，前端的類別選單直接使用，不必在前端另外寫死類別清單。

#### 5.3.2 活動詳細資料 `GET /api/events/2`

```json
{
  "event": {
    "id": 2,
    "title": "生成式 AI 應用講座",
    "description": "活動日期:2026-11-25 14:00-16:00\n\n地點:電資暨綜合教學大樓 B12\n\n主辦單位:研發處\n\n報名網址:https://forms.example.com/ai-talk",
    "category": "lecture",
    "categoryLabel": "講座",
    "tags": [],
    "startTime": "2026-11-25T14:00:00+08:00",
    "endTime": "2026-11-25T16:00:00+08:00",
    "allDay": false,
    "location": "電資暨綜合教學大樓 B12",
    "organizer": "研發處",
    "registrationUrl": "https://forms.example.com/ai-talk",
    "sourceId": 2,
    "originalUrl": "https://research.ntou.edu.tw/p/406-1002.php",
    "status": "published",
    "reviewReasons": [],
    "sources": [
      { "sourceId": 2, "sourceName": "研發處校外活動資訊", "originalUrl": "https://research.ntou.edu.tw/p/406-1002.php" },
      { "sourceId": 3, "sourceName": "資工系學會", "originalUrl": "https://cse.ntou.edu.tw/p/406-1003.php" }
    ]
  }
}
```

`sources` 包含這筆活動自己的來源，以及合併進來的活動的來源。

#### 5.3.3 提交來源 `POST /api/sources`

請求：

```json
{ "name": "資工系學會", "url": "https://cse.ntou.edu.tw/club", "type": "club_site" }
```

成功（201）：

```json
{
  "source": {
    "id": 7,
    "name": "資工系學會",
    "url": "https://cse.ntou.edu.tw/club",
    "type": "club_site",
    "reviewStatus": "pending",
    "enabled": true,
    "submittedBy": 2,
    "createdAt": "2026-11-18 03:03:40"
  }
}
```

欄位驗證失敗（400），所有 API 共用這個錯誤格式：

```json
{
  "error": "validation_error",
  "message": "來源資料有誤",
  "fields": {
    "name": "請輸入來源名稱",
    "url": "來源網址必須以 http:// 或 https:// 開頭",
    "type": "請選擇來源類型"
  }
}
```

#### 5.3.4 審核來源 `POST /api/sources/:sourceId/review`

```json
{ "decision": "approved", "ntouVerified": true, "note": "系學會官方網站" }
```

`decision` 為 `approved` 時，`ntouVerified` 必須為 `true`；`note` 為選填，最長 500 字。

#### 5.3.5 我的行事曆 `GET /api/calendars/events?from=2026-11-25&to=2026-11-25&scope=mine`

```json
{
  "items": [
    {
      "id": 2,
      "title": "生成式 AI 應用講座",
      "category": "lecture",
      "categoryLabel": "講座",
      "startTime": "2026-11-25T14:00:00+08:00",
      "endTime": "2026-11-25T16:00:00+08:00",
      "allDay": false,
      "location": "電資暨綜合教學大樓 B12",
      "sourceId": 2,
      "sourceName": "研發處校外活動資訊",
      "mine": true,
      "mark": null,
      "via": { "category": true, "source": false }
    }
  ]
}
```

`mine` 表示活動是否在使用者的行事曆中；`mark` 是使用者的手動標記（`added`、`hidden` 或 `null`）；`via` 說明活動是因為追蹤類別還是追蹤來源而出現。

#### 5.3.6 追蹤狀態 `GET /api/subscriptions`

```json
{
  "categories": [
    { "category": "lecture", "label": "講座", "subscribed": true },
    { "category": "welfare", "label": "餐飲／福利", "subscribed": true }
  ],
  "topics": [
    { "topic": "security", "label": "資安", "subscribed": true }
  ],
  "sources": [
    { "id": 3, "name": "資工系學會", "type": "club_site", "followed": false }
  ],
  "emailNotifications": true,
  "push": { "dailyLimit": 3, "digestHour": 8, "quietStart": 22, "quietEnd": 8 }
}
```

追蹤與取消追蹤的 API 都回傳這個完整結構，前端直接用回應更新畫面。`topics` 為追蹤的內容領域（#98），`push` 為推播設定，時間為台北時間的整點（#108）。

#### 5.3.7 地圖活動 `GET /api/map/events?from=2026-11-24&to=2026-11-25`

```json
{
  "items": [
    {
      "id": 2,
      "title": "生成式 AI 應用講座",
      "category": "lecture",
      "location": "電資暨綜合教學大樓 B12",
      "coordinates": { "latitude": 25.15071, "longitude": 121.77992 },
      "placeName": "電資暨綜合教學大樓"
    }
  ],
  "campus": { "name": "國立臺灣海洋大學", "latitude": 25.14969, "longitude": 121.77573 }
}
```

地點文字對不到校內建物時，`coordinates` 與 `placeName` 皆為 `null`，前端把這些活動列在地圖下方。

#### 5.3.8 擷取設定（程式內部格式）

擷取設定以 `kind` 區分三種格式，擷取器的輸出一律是 `RawAnnouncement`，後續整理流程不需區分來源格式。

```json
{
  "kind": "html",
  "listUrl": "https://stu.ntou.edu.tw/p/403-1023-1023.php?Lang=zh-tw",
  "linkSelector": ".module-rcglist .mtitle a[href*=\"/p/406-\"]",
  "listItemSelector": ".d-item",
  "publishedSelector": ".mdate",
  "titleSelector": ".module-detail .hdline",
  "contentSelector": ".module-detail .mpgdetail",
  "maxAnnouncements": 20
}
```

`kind` 為 `feed` 時讀取 RSS／Atom，設定包含來源網址 `listUrl`、實際抓取的 feed 網址 `feedUrl` 與數量上限；為 `ical` 時讀取 iCalendar，設定只有 `.ics` 網址 `listUrl` 與數量上限。所有設定都以 `listUrl` 對應到 `sources.url`。

#### 5.3.9 類別公開行事曆 `GET /api/calendars/categories/lecture.ics`

```text
BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//EVENTOU//Calendar//ZH-TW
X-WR-CALNAME:EVENTOU 講座
X-WR-TIMEZONE:Asia/Taipei
REFRESH-INTERVAL;VALUE=DURATION:PT1H
BEGIN:VEVENT
UID:event-2@eventou
DTSTART:20261125T060000Z
DTEND:20261125T080000Z
SUMMARY:生成式 AI 應用講座
LOCATION:電資暨綜合教學大樓 B12
END:VEVENT
END:VCALENDAR
```

時間以 UTC 輸出；全天活動改用 `VALUE=DATE`，結束日為不含當天的隔天。

#### 5.3.10 目前使用者 `GET /api/auth/me`（#90、#88、#98、#99）

```json
{
  "user": {
    "id": 6,
    "studentId": "01357123",
    "email": "01357123@mail.ntou.edu.tw",
    "pendingEmail": "ming.chen@example.com",
    "displayName": "小明",
    "role": "user",
    "createdAt": "2026-11-24 16:32:46",
    "department": "csie",
    "admissionYear": 113,
    "personalize": true,
    "interestDescription": "資工系大三，對 AI、資安和實習有興趣",
    "interestTopics": ["ai", "security", "career"]
  },
  "suspension": null,
  "warnings": [
    { "id": 3, "reason": "留言內容與活動無關，請勿重複張貼", "createdAt": "2026-12-10T10:21:05+08:00" }
  ]
}
```

`studentId` 與 `interestDescription` 只回傳給本人；`email` 是已驗證的通知信箱，`pendingEmail` 是等待驗證的新信箱。`suspension` 是目前有效的停權（含原因與到期時間，沒有則為 `null`），`warnings` 是尚未確認的警告（#104）。

#### 5.3.11 留言列表 `GET /api/events/27/comments?sort=top`（v0.7，#79）

```json
{
  "comments": [
    {
      "id": 41,
      "parentId": null,
      "content": "去年有參加，很推！",
      "createdAt": "2026-11-20T21:03:11+08:00",
      "editedAt": null,
      "author": { "id": 5, "displayName": "阿華", "role": "user" },
      "rating": 5,
      "likeCount": 3,
      "likedByMe": true,
      "removed": false,
      "replies": [
        {
          "id": 44,
          "parentId": 41,
          "content": "需要先報名嗎？",
          "createdAt": "2026-11-21T09:15:02+08:00",
          "editedAt": "2026-11-21T09:16:40+08:00",
          "author": { "id": 8, "displayName": "EVENTOU 管理員", "role": "admin" },
          "rating": null,
          "likeCount": 0,
          "likedByMe": false,
          "removed": false,
          "replies": []
        }
      ]
    }
  ],
  "total": 2
}
```

`rating` 是留言者給這個活動的星等；`author.role` 為 `admin` 時前端顯示管理員徽章（#100）；`removed` 為 `true` 時 `content` 與 `author` 為 `null`，畫面顯示「此留言已刪除」。

#### 5.3.12 使用者處分歷史 `GET /api/admin/users/6`（v0.9，#104）

```json
{
  "user": {
    "id": 6,
    "studentId": "01357*",
    "displayName": "小明",
    "role": "user",
    "createdAt": "2026-11-24 16:32:46",
    "suspension": {
      "id": 5,
      "reason": "多次張貼廣告留言",
      "createdAt": "2026-12-12T09:00:00+08:00",
      "expiresAt": "2026-12-19T09:00:00+08:00"
    },
    "warningCount": 1,
    "suspensionCount": 1
  },
  "sanctions": [
    {
      "id": 5,
      "kind": "suspension",
      "reason": "多次張貼廣告留言",
      "createdAt": "2026-12-12T09:00:00+08:00",
      "createdBy": { "id": 1, "displayName": "EVENTOU 管理員" },
      "expiresAt": "2026-12-19T09:00:00+08:00",
      "acknowledgedAt": null,
      "liftedAt": null,
      "active": true
    },
    {
      "id": 3,
      "kind": "warning",
      "reason": "留言內容與活動無關，請勿重複張貼",
      "createdAt": "2026-12-10T10:21:05+08:00",
      "createdBy": { "id": 1, "displayName": "EVENTOU 管理員" },
      "expiresAt": null,
      "acknowledgedAt": "2026-12-10T12:40:11+08:00",
      "liftedAt": null,
      "active": false
    }
  ]
}
```

`studentId` 一律遮蔽，管理員也看不到完整學號；`sanctions` 由新到舊排列，`active` 只有目前有效的停權為 `true`。

---

## <span id="section6">6. 類別圖設計 (Class Diagram)</span>

EVENTOU 前後端都以 TypeScript 撰寫。後端的商業邏輯大多是模組匯出的函式，只有擷取相關的少數地方使用 class；前端以 React 函式元件組成。因此類別圖用 stereotype 標示每個方塊的種類：

| Stereotype | 意義 |
|---|---|
| `<<router>>` | Express Router，定義 API 路由 |
| `<<module>>` | TypeScript 模組，由匯出的函式組成 |
| `<<class>>` | TypeScript class |
| `<<middleware>>` | Express middleware |
| `<<interface>>` | TypeScript 型別定義 |
| `<<page>>` | React 頁面元件 |
| `<<component>>` | React 共用元件 |
| `<<context>>` | React Context 與 Provider |
| `<<api>>` | 前端呼叫後端的函式集合（各功能資料夾的 `api.ts`） |
| `<<external>>` | 外部服務 |

為了讓圖容易閱讀，類別圖依程式結構分成七節：6.1 擷取與活動整理、6.2 帳號、6.3 追蹤、通知與行事曆、6.4 資料型別、6.5 前端、6.6 跟我相關與推播、6.7 使用者處分。每張圖只畫該節的核心類別與它們之間的關係（每張 5～7 個方塊），不畫所有檔案；每個方塊只列出主要的公開函式。留言、評價、地圖等以 CRUD 為主的模組結構簡單，不另外畫類別圖，對應的資料表見 5.1、API 見 2.2。

箭頭的畫法：虛線開放箭頭表示依賴（呼叫或使用），實線開放箭頭表示關聯（持有或組合），空心三角形表示實作或繼承；6.4 中指向 `ExtractionConfig` 的空心三角形表示該型別是聯集型別的成員。

### 6.1 擷取與活動整理

**擷取服務**

![類別圖：擷取服務](https://hackmd.io/_uploads/HklDZHjCzl.png)

**擷取器**

![類別圖：擷取器](https://hackmd.io/_uploads/B11PvBoRfg.png)

**活動整理**

![類別圖：活動整理](https://hackmd.io/_uploads/HkQDbBiCzg.png)

- **IngestionService**（`ingestion.service.ts`）負責一個來源的完整擷取：建立擷取紀錄、呼叫擷取器、比對公告是否變更、交給 `processAnnouncement` 整理。`active` 記錄正在擷取的來源，避免排程與管理員手動擷取同時處理同一個來源。
- **ScraperClient**（`ingestion.scraper.ts`）封裝所有對外 HTTP 請求：依網域記錄上次請求時間以維持間隔、快取 robots.txt、處理逾時與重試。所有擷取器共用同一個 client，請求依序排隊送出。
- **Extraction** 依設定的 `kind` 選擇擷取器，三種擷取器的輸出格式相同。
- **ConfigGenerator**（`ingestion.detect.ts`、`ingestion.generate.ts`）是 US-18 的第一部分，可以偵測來源類型並產生設定；**【未實作】** 尚未接上 API 與排程。
- **Dedup**（`events.dedup.ts`）的評分與門檻判斷是純函式，方便用標記好的配對測試 precision 與 recall。

**LLM 整理（#69）**

![類別圖：LLM 整理](sdd-images/cls-llm.png)

- **EventsService** 的 `processAnnouncementWithLlm` 先取得 LLM 結果，再交給原本的 `processAnnouncement`；擷取排程與 `events:reprocess` 都走這個入口。
- **Llm**（`events.llm.ts`）負責呼叫 API、解析回應與快取；`suggestInterestTopics` 給 #98 的偏好建議使用。
- **Converter** 以 `LlmExtraction` 覆寫規則擷取的欄位，最後一律經過 `validateEvent`，後面的流程不需要知道欄位是誰擷取的。

### 6.2 帳號

v0.6 的類別圖包含已移除的密碼登入，v0.8 改畫下圖，只畫帳號部分；來源部分（`SourcesRouter`、`SourcesService`、`SourcesRisk`）沒有變動。

![類別圖：帳號](sdd-images/cls-auth.png)

- **authenticate** 掛在所有路由前面，有有效 session 時把使用者放進 `req.user`，沒有則維持訪客，不會拒絕請求。真正擋下請求的是各路由上的 `requireAuth` 與 `requireRole`。改用 CAS 後這三個 middleware 的行為不變，其他模組不需修改。
- **Cas** 只負責與 CAS 伺服器溝通（組網址、驗證票證），**AuthService** 只負責會員資料；測試時以假的 CAS 伺服器取代海大 CAS。
- **EmailVerification**（#99）把「要驗證的信箱」放在 `email_verifications`，驗證完成才寫回 `users.email`，通知排程不需要知道驗證流程。
- **DisplayName**（#100）集中保留字清單與預設名稱的短代碼算式；migration 19 以 SQL 寫了同一個算式，測試確認兩邊一致。
- **SourcesRisk** 的評分規則與分數集中定義在 `RISK_POINTS`，修改規則只需要改這一個地方（NFR-20）。

### 6.3 追蹤、通知與行事曆

**追蹤與通知**

![類別圖：追蹤與通知](sdd-images/cls-notify.png)

**行事曆**

![類別圖：行事曆](https://hackmd.io/_uploads/ryKvZrjAGx.png)

- **Mailer** 是寄信的介面，有兩種實作：設定了 `SMTP_HOST` 時用 nodemailer 寄信，沒有設定時把信件內容印在主控台。開發與測試時不需要真的寄信。
- **Notifier** 的 `dispatchNewEvents` 與 `sendPendingNotifications` 分開，派送只寫資料庫，寄送才呼叫外部服務（見設計議題 2）。v0.9 另有 `sendDigests` 寄每日摘要；`runNotificationCycle` 每輪依序執行派送、即時信、摘要，最後刪除過期的行為紀錄（#108）。
- **IcsBuilder** 產生 RFC 5545 格式的行事曆文字，類別公開行事曆、個人同步網址、單一活動下載三處共用。

### 6.4 資料型別

![類別圖：資料型別](https://hackmd.io/_uploads/ByBvDBoCze.png)

`PublishedEvent` 與 `ReviewEvent` 分成兩個型別：已發布的活動在型別上一定有類別與開始時間，搜尋、行事曆與通知的程式不需要再檢查這兩個欄位是否為空。這條規則同時由資料庫的 CHECK 約束保證（見 5.1）。

### 6.5 前端

![類別圖：前端](https://hackmd.io/_uploads/SyPDwrj0Mg.png)

- 前端依功能分資料夾（`features/*`），每個資料夾有自己的 `api.ts`，呼叫後端時共用 `auth/api.ts` 定義的 **ApiError**，把後端的錯誤格式轉成例外，頁面可以直接顯示 `message` 與欄位錯誤。
- **AuthProvider** 在應用程式啟動時呼叫 `GET /api/auth/me` 取得登入狀態。session token 存在 httpOnly cookie，前端 JavaScript 讀不到 token，只能透過這支 API 知道目前使用者是誰。
- **RequireAuth** 包住需登入的頁面；管理員頁面使用 `<RequireAuth role="admin">`。
- **CampusMapPage** 使用 lazy load，只有進入地圖頁時才下載 Leaflet、MapLibre 與 3D 模型的程式碼。
- v0.7 之後新增的頁面與元件（`AccountPage`、`VerifyEmailPage`、`AdminBadge`、留言相關元件 `EventComments`、`CommentThread`、`CommentMenu`）沿用同一個模式：頁面呼叫自己資料夾的 `api.ts`，不另畫圖。

### 6.6 跟我相關與推播（#88、#98、#108）

![類別圖：跟我相關與推播](sdd-images/cls-relevance.png)

- **Relevance**（`events.relevance.ts`）是純函式，權重集中在同一個檔案；學號推系所（`profileFromStudentId`）也放在這裡，第一次登入時由 AuthService 呼叫。`RelevanceProfile` 多了 `behavior`，有值時 `relevanceScore` 加上行為偏好分數。
- **Behavior**（`events.behavior.ts`）是純函式：`buildBehaviorProfile` 把行為紀錄算成領域、類別、來源的偏好，`behaviorScore` 替活動計分，`behaviorReason` 產生「你常看「資安」相關活動」這類原因。
- **Interactions**（`events.interactions.ts`）負責寫入、讀取、清除與刪除過期的行為紀錄；`relevanceProfileForUser` 組出含行為偏好的 `RelevanceProfile`，首頁「跟我相關」與通知派送共用。
- **EventsRouter** 依 `req.user` 取得 `RelevanceProfile`，交給 **EventsRepository** 的 `searchPublishedEvents` 計分與排序。
- **Push**（`subscriptions.push.ts`）：`pushScore`、`planDelivery` 決定即時或摘要，`inQuietHours`、`digestDueAt` 處理勿擾時段與摘要時間，`getPushSettings`、`parsePushSettings`、`setPushSettings` 讀寫與驗證推播設定。
- **Notifier** 只在派送時多算一次推播分數，寄送與重試沿用原本的流程。

---

### 6.7 使用者處分（#104）

![類別圖：使用者處分](sdd-images/cls-moderation.png)

- **AdminUsersRouter**（`moderation.router.ts`）整個 router 掛 `requireRole('admin')`，驗證原因與天數後呼叫 ModerationService，把錯誤轉成 HTTP 狀態碼。
- **ModerationService**（`moderation.service.ts`）：`warnUser`、`suspendUser`、`liftSuspension`、`listUsers`、`getUserDetail`、`getActiveSuspension`、`listPendingWarnings`、`acknowledgeWarning`。處分失敗以 `SanctionError`（`user_not_found`、`self`、`is_admin`、`already_suspended`）回傳，不丟例外。
- **requireNotSuspended**（`moderation.middleware.ts`）掛在 `requireAuth` 之後，只掛在會產生公開內容或與他人互動的路由，不是全域 middleware（見設計議題 14）。
- **AuthRouter** 的 `GET /auth/me` 呼叫 ModerationService，附上停權與未確認的警告。

---

## <span id="section7">7. 實作方案 (Implementation Languages and Platforms)</span>

| 項目 | 採用技術 |
|---|---|
| 平台 | 響應式網站（桌機與手機瀏覽器） |
| 程式語言 | TypeScript（前後端共用，ESM） |
| 前端 | React 19、React Router 7、Vite 8 |
| 地圖 | Leaflet 1.9（含 markercluster 標記聚合）、MapLibre GL 6（向量底圖）、Three.js（3D 校園模型） |
| 後端 | Node.js 22、Express 5 |
| 資料庫 | SQLite，使用 Node 內建 `node:sqlite`，不需安裝資料庫伺服器 |
| 擷取 | cheerio（HTML 解析）、robots-parser（robots.txt）；RSS／Atom 與 iCalendar 使用自行撰寫的解析器 |
| 通知 | nodemailer（SMTP） |
| 身分驗證 | 海大 CAS（CAS 協定的 `serviceValidate`，回應以自行撰寫的 XML 解析）；登入後以站內 session cookie 維持狀態（#90） |
| 公告整理 | 有設定 `LLM_BASE_URL`、`LLM_MODEL` 時呼叫 OpenAI 相容的 chat completions API 整理公告（#69），否則使用規則式；PR #103 實測使用 `claude-sonnet-5-5` |
| 測試 | Node 內建 test runner（`node:test`）搭配 tsx；後端 30 個、前端 11 個測試檔；commit `bed3fbd` 時後端 347 個、前端 59 個測試案例，後端有 1 個失敗（重複偵測測試把 2026/12/07 寫死為未來日期，日期過了就失敗，與功能無關，待修）；auth 測試起假的 CAS 伺服器，LLM 以假的回應測試，不依賴外部服務 |
| 程式碼品質 | ESLint（前後端共用設定）、Prettier、TypeScript 型別檢查 |
| 專案管理 | npm workspaces 單一 repo；GitHub Issues 管理使用者故事，Pull Request 合併前經 Code Review |
| 部署 | 正式站改為 `https://eventou.ind.ntou.edu.tw`（CAS 只發票給 `*.ntou.edu.tw` 的 service，#90）；後端以 Express 提供服務，部署腳本不在 repo 中 |

**環境變數**（`backend/.env.example`）：

| 變數 | 預設值 | 用途 |
|---|---|---|
| `PORT` | 3000 | API 伺服器埠號 |
| `DATABASE_PATH` | `data/eventou.db` | SQLite 檔案位置；`:memory:` 用於測試 |
| `INGESTION_INTERVAL_MS` | 3600000（1 小時） | 擷取排程間隔 |
| `INGESTION_REQUEST_INTERVAL_MS` | 1000 | 同網域請求間隔，最小 1000 |
| `INGESTION_TIMEOUT_MS` | 30000 | 單一請求逾時 |
| `INGESTION_RETRIES` | 2 | 429 或 5xx 時的重試次數 |
| `NOTIFICATION_INTERVAL_MS` | 300000（5 分鐘） | 通知排程間隔；每日摘要也在這個排程中寄出，所以摘要最晚在設定時間後一個間隔內寄出 |
| `PUBLIC_BASE_URL` | `http://localhost:5173` | 網站對外位址：CAS 回呼網址、通知信中的活動與取消訂閱連結；正式環境為 `https://eventou.ind.ntou.edu.tw` |
| `CAS_BASE_URL` | `https://tccas.ntou.edu.tw/cas` | 海大 CAS 位址（#90） |
| `SCHOOL_EMAIL_DOMAIN` | `mail.ntou.edu.tw` | 預設通知信箱的網域（學號@網域） |
| `AUTH_DEV_LOGIN` | 空 | 設為 `1` 時開放模擬登入；只由 `.env.development` 設定，`NODE_ENV=production` 時無效 |
| `LLM_BASE_URL`、`LLM_MODEL` | 範本為 `https://ai.rlong.me/v1`、`claude-sonnet-5-5` | OpenAI 相容 API 的位址與模型（#69）；任一個留空時不呼叫 LLM，只用規則式整理 |
| `LLM_API_KEY` | 空 | LLM 金鑰，不可提交 |
| `LLM_TIMEOUT_MS` | 60000 | 單次呼叫逾時 |
| `SMTP_HOST` 等 `SMTP_*`、`MAIL_FROM` | 空 | SMTP 設定；`SMTP_HOST` 留空時不寄信 |
| `DEDUP_HIGH_THRESHOLD`／`DEDUP_LOW_THRESHOLD` | 0.75／0.5 | 自動合併與可能重複的門檻 |

**維運指令**（在 `backend` 執行）：

| 指令 | 用途 |
|---|---|
| `npm run user:set-role -- <學號> admin` | 把帳號設為管理員；該學號需先以 CAS 登入過一次（#90 起改用學號）。改成 `user` 可降為一般使用者，管理員要先降級才能被處分（#104） |
| `npm run sources:seed-ntou -- <學號>` | 一次建立所有海大官方公告列表來源（已核准、啟用中） |
| `npm run notifications:retry` | 把寄送失敗的通知重新排入 |
| `npm run events:reprocess` | 以目前的整理規則（有設定 LLM 時加上 LLM）重新整理所有已擷取的公告，並印出整理前後的統計 |
| `npm run db:migrate` | 手動執行 migration |

---

## <span id="section8">8. 設計議題 (Design Issue)</span>

### 議題 1：如何判定兩則公告是同一個活動

| 項目 | 內容 |
|---|---|
| 議題內容（Issue） | 同一場活動常被系網、處室、學生會各公告一次。系統要判斷哪些公告是同一個活動並合併，但判斷錯誤有兩種代價：誤合併（不同活動被併成一筆）會讓活動從搜尋與行事曆消失；漏合併只會讓使用者多看到一張卡片。 |
| 背景（Context） | 各來源的標題寫法不同（例如「系際盃籃球賽」與「系際盃籃球賽 準決賽 來加油！」），時間與地點的寫法也不一致，沒有共用的活動編號可以比對。 |
| 考量方案（Alternatives） | 1. 只比對標題完全相同。<br>2. 用機器學習或語意相似度模型判斷。<br>3. 規則式評分：只比對開始日期前後 1 天、來自不同來源的活動，依多個訊號加權計分，再以兩個門檻分成自動合併、可能重複、不同活動三種結果。 |
| 決策與理由（Decision and Rationale） | 採用方案 3。評分方式：報名連結相同直接給 1 分；否則標題相似度（字元 bigram Jaccard，先統一全半形、大小寫並去除標點）× 0.6，開始時間完全相同 +0.3，地點相同 +0.1。分數 ≥ 0.75 自動合併，0.5～0.75 標記為可能重複，交給管理員確認。開始時間不同時最高只有 0.7 分，低於自動合併門檻，所以自動合併一定要「開始時間相同」或「報名連結相同」，刻意讓系統寧可漏判也不要誤判。方案 1 太嚴格，標題稍有不同就會漏判；方案 2 需要訓練資料，結果也難以向管理員解釋。 |
| 後果（Consequences） | 優點：以 36 組人工標記的合成配對驗證，自動合併的 precision 為 12／12 = 100%（NFR-09 要求 ≥ 90%），recall 為 12／18 = 66.7%；漏掉的 6 組全部被標為「可能重複」，合併或標記的 recall 為 18／18 = 100%。每個判定都能拆解成各訊號的分數，管理員看得懂原因。<br>缺點：開始時間寫法不同的同一活動（例如一則寫 14:00、一則只寫日期）不會自動合併，需要管理員處理。驗證資料目前是合成配對，取得真實的跨來源公告後需要重新驗證。門檻以環境變數 `DEDUP_HIGH_THRESHOLD`、`DEDUP_LOW_THRESHOLD` 設定，可以依驗證結果調整。 |

### 議題 2：如何確保通知不重複寄送也不遺失

| 項目 | 內容 |
|---|---|
| 議題內容（Issue） | 擷取排程每小時會重新處理變更過的公告，活動內容也會更新。系統要保證同一活動對同一使用者只寄一次通知（FR-21），而且 SMTP 暫時失敗時通知不能遺失。 |
| 背景（Context） | 活動寫入發生在擷取流程中，寄信需要連線外部 SMTP 伺服器，速度與可用性都不受系統控制。如果在擷取流程中直接寄信，SMTP 一慢就會拖慢擷取，寄信失敗也難以重試。 |
| 考量方案（Alternatives） | 1. 活動寫入時直接寄信。<br>2. 架設獨立的訊息佇列（例如 Redis、RabbitMQ）。<br>3. 把「要寄的信」先寫進資料庫，由獨立的通知排程取出寄送（Outbox 模式：先在資料庫記下要做的事，再由背景工作執行）。 |
| 決策與理由（Decision and Rationale） | 採用方案 3，分成兩步：<br>**派送**：通知排程找出還沒有派送紀錄的已發布活動，在同一個交易中寫入每位訂閱者的寄送紀錄（`pending`）與這個活動的派送紀錄。派送紀錄是判斷「新活動」的唯一依據，所以重跑擷取、更新活動都不會再派送一次。<br>**寄送**：取出 `pending` 的紀錄寄信，寄出前再確認使用者仍追蹤、仍開啟通知、活動仍發布。失敗時累加嘗試次數，下一輪重試，滿 5 次標為 `failed`。<br>`event_notifications` 的 `(event_id, user_id)` 唯一約束是最後一道防線，就算程式出錯也無法對同一人建立兩筆紀錄。方案 2 對課程專案規模而言，多一個需要部署與維運的服務。 |
| 後果（Consequences） | 優點：派送與寄送分開，擷取流程不受 SMTP 影響；所有寄送結果都記錄在資料庫，可以查詢與重試；`needs_review` 的活動修正後才第一次通知，不會寄出資料不完整的活動。<br>缺點：通知最多延遲一個排程週期（預設 5 分鐘）才寄出，仍符合 NFR-05 的 15 分鐘要求。派送後才追蹤的使用者不會收到這個活動的通知。<br>v0.9（#108）：個人化推播沿用同一套紀錄，只在派送時多記 `delivery` 與 `reasons`。即時信被每日上限或勿擾時段擋下時，同一筆紀錄改成 `digest`，不另建紀錄，所以不會重複寄送；每日摘要的延遲由使用者設定的摘要時間決定，NFR-05 的 15 分鐘只適用即時信。 |

### 議題 3：排程與資料庫的技術選型

| 項目 | 內容 |
|---|---|
| 議題內容（Issue） | 系統需要定期擷取公告、定期寄送通知，並儲存所有資料。SRD v0.1 原本規劃 FastAPI + PostgreSQL + Celery／Redis，實作時需要決定是否沿用。 |
| 背景（Context） | 開發團隊 5 人，部署在單一主機；預期資料量為數萬筆活動、數百位使用者（NFR-01、NFR-06）。前端已選用 React + TypeScript。 |
| 考量方案（Alternatives） | 1. 沿用原規劃：Python 後端、PostgreSQL、Celery 工作佇列加 Redis。<br>2. Node.js 全端 TypeScript，排程用獨立的 cron 程序。<br>3. Node.js 全端 TypeScript，排程以計時器在 API 同一個程序內執行；資料庫用 SQLite。 |
| 決策與理由（Decision and Rationale） | 採用方案 3。前後端使用同一種語言，組員可以同時修改兩邊，型別定義也能對照。SQLite 透過 Node 內建的 `node:sqlite` 存取，不需要安裝資料庫伺服器，每位組員複製 repo 後執行 `npm run dev` 即可開發；測試時改用記憶體資料庫，每個測試都從乾淨的狀態開始。排程放在同一個程序中，只要部署一個服務；每個排程都會檢查上一輪是否還在執行，避免重疊。 |
| 後果（Consequences） | 優點：部署與開發環境簡單，`index.ts` 依序啟動 migration、API 與兩個排程。<br>缺點：API 與排程共用一個程序，擷取量大時可能影響 API 回應時間；後端無法水平擴充成多個程序，因為多個程序會重複執行排程，SQLite 也只適合單一寫入者。使用者數量明顯成長時，需要把排程拆成獨立程序並改用 PostgreSQL。 |

### 議題 4：日期無法確定時的處理方式

| 項目 | 內容 |
|---|---|
| 議題內容（Issue） | 公告的日期寫法很多：民國年、「下午 2 點」、「10/12–10/14」、只寫月日不寫年。日期解析一定會有失敗的情況，系統要決定失敗時怎麼處理。 |
| 背景（Context） | 錯誤的日期會讓活動出現在行事曆的錯誤日期，使用者可能因此錯過活動；暫時不顯示，則只是晚一點看到。日期解析正確率的目標為 95%（NFR-08）。 |
| 考量方案（Alternatives） | 1. 解析失敗時以擷取日期或公告發布日期代替活動日期。<br>2. 解析失敗時仍發布，但不顯示時間。<br>3. 解析失敗或缺少其他必填欄位時，把活動標為 `needs_review`，不對外顯示。 |
| 決策與理由（Decision and Rationale） | 採用方案 3。`validateEvent` 檢查標題、類別、開始時間、來源、原始連結，任一缺少就標為 `needs_review` 並記錄原因。這條規則同時寫在資料庫的 CHECK 約束中：`published` 的活動一定要有標題、類別、開始時間，而且沒有待審原因，所以就算程式有錯，也無法寫入不完整的已發布活動。公告未寫年份時，以公告發布日（沒有則用擷取日）為基準，取落在基準日前 90 天到後 275 天之間的年份，讓年底公告中的一月活動不會被算成過去的日期；解析出的年份和基準年相差超過 1 年時，改為待審。 |
| 後果（Consequences） | 優點：對外顯示的活動日期都有依據；`published_events` 的使用者（搜尋、行事曆、通知、地圖）都不必處理缺少日期的情況。公告更新後欄位補齊，下一輪擷取就會自動轉為已發布並開始通知。<br>缺點：解析不了的活動不會出現在系統中；目前還沒有讓管理員手動修正待審活動的介面。 |

### 議題 5：擷取設定存放在程式碼中

| 項目 | 內容 |
|---|---|
| 議題內容（Issue） | 每個來源都需要一份擷取設定（公告列表網址、CSS 選擇器）。設定要放在哪裡、由誰撰寫？ |
| 背景（Context） | 海大各單位網站使用同一套網站系統，公告列表共用同一組選擇器。Release 1 先求穩定擷取學校官方公告；US-18 計畫讓系統依來源類型自動產生設定。 |
| 考量方案（Alternatives） | 1. 設定存進資料庫，管理員在後台編輯。<br>2. 設定寫在程式碼 `ingestion.config.ts`，依公告列表網址對應來源，由組員維護。<br>3. 核准來源時由系統自動偵測類型、產生設定並試跑（US-18）。 |
| 決策與理由（Decision and Rationale） | Release 1 採用方案 2：目前列出 12 個海大官方公告列表，共用一組選擇器，每個設定都經過驗證（紀錄見 `docs/ingestion.md`）。設定格式先統一成 `ExtractionConfig`，人工撰寫與自動產生的設定使用同一種格式（NFR-21），之後改成方案 3 時擷取器不需修改。 |
| 後果（Consequences） | 優點：海大官方公告可以穩定擷取，選擇器的變更有版本紀錄與 Code Review。<br>缺點：使用者提交的來源核准後，如果網址不在設定中，擷取紀錄會記為「來源尚未設定人工擷取規則」，需要組員補上設定並重新部署。**【未實作】** 方案 3 已完成類型偵測與設定產生，尚未完成選擇器推測、核准後自動試跑、設定存檔與管理介面。 |

### 議題 6：活動地點如何對應到地圖座標

| 項目 | 內容 |
|---|---|
| 議題內容（Issue） | 活動頁地圖（US-03）與校園活動地圖（US-04）需要把公告中的地點文字，例如「電資暨綜合教學大樓 B12」，轉換成經緯度。 |
| 背景（Context） | 地點文字由各單位自由填寫，常帶有教室號碼、樓層或簡稱。活動幾乎都在海大校內。 |
| 考量方案（Alternatives） | 1. 呼叫 Nominatim（OpenStreetMap 的地理編碼服務）查詢地點文字。<br>2. 自建海大建物對照表：每棟建物有名稱、別名與座標，地點文字包含任一別名就算對到。 |
| 決策與理由（Decision and Rationale） | 最初採用方案 1，實測發現 Nominatim 幾乎查不到中文的校內地點，地圖無法定位任何活動（#52）。改用方案 2：對照表記錄 33 處校內建物與場地，座標取自 OpenStreetMap；地點文字同時符合多個別名時，取最長、最具體的別名。 |
| 後果（Consequences） | 優點：不依賴外部服務，沒有呼叫次數限制，回應速度快；校內地點的命中率明顯提高。<br>缺點：只能定位校內建物；新場地或新簡稱需要組員補進對照表。對不到的活動仍會列在地圖下方，不會遺失。 |

### 議題 7：個人行事曆的設計方式

| 項目 | 內容 |
|---|---|
| 議題內容（Issue） | 使用者希望只看自己關心的活動，並同步到手機行事曆。系統要決定使用者如何指定「關心的活動」，以及行事曆軟體如何取得個人資料。 |
| 背景（Context） | 最初的設計（US-09）讓使用者建立多個個人行事曆，每個行事曆設定類別與標籤條件；Email 通知則另外依「訂閱類別」決定。結果使用者要在三個地方設定（行事曆、訂閱、個人行事曆），標籤條件也因為公告很少帶標籤而沒有作用。行事曆軟體無法登入，不能用 session cookie 識別使用者。 |
| 考量方案（Alternatives） | 1. 維持多個個人行事曆與標籤條件。<br>2. 整併成每人一個「我的行事曆」：內容由追蹤的類別、追蹤的來源決定，另可手動加入或隱藏單一活動；Email 通知與行事曆使用同一份追蹤設定。 |
| 決策與理由（Decision and Rationale） | 採用方案 2（#76）。使用者只在一個地方設定追蹤，行事曆、Email 通知、站內月曆的內容一致。我的行事曆不另外儲存活動清單，每次查詢時依追蹤與標記即時計算，新活動自動出現。行事曆軟體使用的同步網址帶有一個隨機 token 來識別使用者，使用者可以隨時重設，舊網址立即失效。 |
| 後果（Consequences） | 優點：設定集中，行為容易理解；追蹤來源讓使用者可以關注特定社團或單位。<br>缺點：拿到同步網址的人都能讀取該使用者的行事曆，所以網址需要妥善保管，外洩時要重設。migration 14 移除了舊的個人行事曆資料表，舊的同步網址全部失效。SRD v0.4 已依此修訂 FR-27。 |

### 議題 8：3D 模型頁如何處理活動連結

| 項目 | 內容 |
|---|---|
| 議題內容（Issue） | 3D 校園模型是獨立頁面（`campus-3d.html`），以 iframe 嵌入地圖頁。地圖頁用 `postMessage` 把活動清單傳進去，清單中每個活動都帶有活動頁連結；3D 模型頁點擊後以 `target="_top"` 在外層頁面開啟。如果連結被竄改成站外網址或 `javascript:`，使用者點擊後會被帶到惡意網站，或在 EVENTOU 的網域下執行程式碼。 |
| 背景（Context） | 活動標題、地點都來自擷取的公告，不能信任。目前連結由地圖頁以 `/events/{id}` 產生，正常情況下一定是站內路徑；但 3D 模型頁是接收端，不應假設送來的資料一定正確，所以要自己再檢查一次。最初的檢查只看字串是否以 `/` 開頭、且不是 `//` 開頭。瀏覽器解析網址時會把反斜線當成斜線、忽略 tab 與換行，因此 `/\evil.com` 或 `/<tab>/evil.com` 這類字串能通過字串檢查，實際卻被解析成 `//evil.com`，連到站外網站。 |
| 考量方案（Alternatives） | 1. 維持字串前綴檢查，再補上反斜線等特例。<br>2. 用正規表示式排除 `/` 後面接 `/` 或 `\` 的情況。<br>3. 讓瀏覽器用同一套規則解析網址（`new URL(href, location.origin)`），再比對解析後的 origin 是否與目前頁面相同。 |
| 決策與理由（Decision and Rationale） | 採用方案 3（commit `15b2d7b`、`d940feb`，2026/11/17）。前兩個方案都在猜瀏覽器會怎麼解析網址，只要漏掉一種變形就會被繞過。方案 3 直接採用瀏覽器實際的解析結果，所有會被解析到站外的寫法都會被擋下。另外三項處理一起使用：<br>1. 接收訊息時檢查 `event.origin` 與 `event.source`，只處理同源父頁送來的訊息。<br>2. 標題、地點、類別一律用 `textContent` 放入畫面。<br>3. 連結檢查失敗時，標題改成純文字，不建立連結。 |
| 後果（Consequences） | 優點：開放式重新導向與 `javascript:` 連結都無法透過活動資料進入 3D 模型頁；就算地圖頁之後改動、或有其他頁面嵌入 3D 模型頁，連結檢查仍然有效。<br>缺點：3D 模型頁無法連到站外網址；之後如果要在 3D 模型中放原始公告等站外連結，需要另外設計白名單。 |

### 議題 9：登入改用海大 CAS（#90）

| 項目 | 內容 |
|---|---|
| 議題內容（Issue） | v0.6 自建帳號密碼，系統要保存密碼雜湊、處理註冊與暴力破解，使用者也要多記一組密碼；而且只憑 Email 無法知道使用者是不是海大學生、讀哪個系。 |
| 背景（Context） | 海大有 CAS 單一登入，學生都有帳號。實測海大 CAS 只發票給 `*.ntou.edu.tw` 的 service，驗證成功只回傳帳號（學生為學號），沒有姓名與系所。線上資料庫還沒有任何使用者，換掉登入系統不需要搬移帳號。 |
| 考量方案（Alternatives） | 1. 維持帳號密碼，另外讓使用者填學號。<br>2. 帳號密碼與 CAS 並存。<br>3. 只用 CAS 登入，移除帳號密碼。 |
| 決策與理由（Decision and Rationale） | 採用方案 3。系統不再保存任何密碼，SDD 1.5 中「密碼外洩」「暴力破解」「以回應時間猜帳號」「註冊時查出 Email」這幾項風險直接消失；學號由學校驗證，不能自填造假，也是 #88 推薦功能的基礎。方案 1 的學號沒有經過驗證；方案 2 要同時維護兩套登入與帳號合併，複雜度最高。設計重點：<br>1. 後端以 `serviceValidate` 驗證票證，不接受前端送來的學號。<br>2. `state` 同時放在 service 網址與 httpOnly cookie，防止登入 CSRF。<br>3. 登入後沿用原本的 session cookie，`requireAuth`、`requireRole` 不變，其他模組不需修改。<br>4. 顯示名稱預設遮蔽學號，通知信箱預設學校信箱，使用者可修改。<br>5. 本機開發連不到 CAS，提供只在開發模式開放的模擬登入。 |
| 後果（Consequences） | 優點：不保存密碼、不處理註冊；使用者身分可信，可以推得系所與年級（目前只支援資工系學士班）。<br>缺點：只有海大成員能登入，校外人士只能以訪客身分使用；CAS 停機時無法登入；正式站必須使用 `*.ntou.edu.tw` 網域，所以網址改為 `eventou.ind.ntou.edu.tw`。users 被 15 個資料表以外鍵參照，migration 16 重建 users 時需要暫時關閉外鍵檢查，並在提交前執行 `foreign_key_check` 確認關聯仍然正確。 |

### 議題 10：以 LLM 整理公告（#69）

| 項目 | 內容 |
|---|---|
| 議題內容（Issue） | 加入學校首頁與各處室公告後（#55），本機實測 135 則公告只有 31 筆能整理成可公開的活動，其餘 104 筆被標為待審；其中很多是採購、報帳、系統維護等行政公告，規則式整理無法分辨。另有 5 個公告列表沒有日期，發布日期為空。 |
| 背景（Context） | 公告寫法自由，規則式擷取只能靠關鍵字與日期格式；每多一種寫法就要多一條規則。議題 4 的原則（寧可待審，不可顯示錯誤日期）仍然要成立。開發與測試時不能依賴外部服務。 |
| 考量方案（Alternatives） | 1. 繼續增加規則與關鍵字。<br>2. 完全改用 LLM 整理。<br>3. LLM 優先、規則式備援：LLM 判斷是否為活動並擷取欄位，結果仍經過相同的驗證；沒有金鑰或呼叫失敗時退回規則式。 |
| 決策與理由（Decision and Rationale） | 採用方案 3。LLM 能理解「這是不是活動」與自由寫法的日期，規則式做不到；但 LLM 的輸出也可能出錯，所以它只負責產生欄位，發布與否仍由 `validateEvent` 與資料庫的 CHECK 約束決定。設計重點：<br>1. 要求 LLM 回傳固定格式的 JSON，格式不符視同失敗。<br>2. 只有內容變更的公告會呼叫 LLM；結果以「公告內容＋提示版本」的雜湊快取，重跑擷取不會重複付費。<br>3. 只送公告內容，不送任何使用者資料；公告中若夾帶「指示」，最多影響這則公告的欄位，不會觸發其他動作。<br>4. 信心低於 0.6 的結果仍採用，但保留待審讓管理員確認。<br>5. 沒有設定 LLM 時行為與 v0.6 相同，組員不需要金鑰也能開發與跑測試。 |
| 後果（Consequences） | 優點：PR #103 以本機 172 則公告、`claude-sonnet-5-5` 實測：已發布由 38 筆增為 61 筆，待審由 134 筆降為 9 筆，102 筆判定為行政公告，缺發布日期的公告由 66 筆降為 43 筆。LLM 同時產生摘要、內容領域、資訊受眾與適用系所年級，提供 #88 跟我相關使用。<br>缺點：增加外部服務費用與呼叫延遲；LLM 結果不完全可預測，人工標註的評估公告集還沒有建立（#69 剩餘項目），目前無法量化 LLM 擷取的正確率。 |

### 議題 11：個人化推薦與推播的計分方式（#88、#98、#108）

| 項目 | 內容 |
|---|---|
| 議題內容（Issue） | 使用者希望打開首頁就看到跟自己有關的活動，而且只收到真正有用的通知。目前首頁只依時間排序，Email 只要符合追蹤的類別或來源就每個活動寄一封，活動多時信件也多。 |
| 背景（Context） | CAS 登入後有可信的學號，但海大沒有公開學號編碼規則，目前只確定資工系學士班的格式（#88）；LLM 整理公告時會產生內容領域、資訊受眾與適用系所年級（#69）；使用者也可以寫一段自我描述，由 LLM 建議偏好領域（#98）。使用者人數與行為資料目前都很少，無法訓練推薦模型。推薦結果需要能向使用者解釋，否則使用者不知道為什麼看到這些活動。 |
| 考量方案（Alternatives） | 1. 協同過濾或機器學習模型。<br>2. 規則式加權計分：系所、年級、偏好領域、資訊受眾，各訊號加權相加，達門檻才算相關。<br>3. 只讓使用者手動設定篩選條件。 |
| 決策與理由（Decision and Rationale） | 採用方案 2，分兩階段：<br>**第一階段（#88、#98，已實作）**：`relevanceScore` 依系所符合（+3）、系所相關領域（+1～+2）、偏好領域（每個 +2，最多 +4）、受眾與年級（加減分）計分，分數 ≥ 2 才列入「跟我相關」，細節見 3.11。<br>**第二階段（US-25，#108 已實作）**：相關度再加上行為偏好（−3～+4，半衰期 21 天）；推播分數 = 相關度 + 追蹤命中 3 分 + 熱門度（取對數），≥ 1.5 即時寄送，其餘併入每日摘要；即時信受每日上限與勿擾時段限制，細節見 3.11。實作時把原設計的「低分不推播」改成「追蹤的一定收到、沒有追蹤的不推播」：使用者明確追蹤的內容如果因為分數低就收不到，會被當成系統漏信；沒有追蹤的活動主動寄信，又容易被當成垃圾信。<br>選擇方案 2 的理由：資料量不足以訓練模型，而且校園活動一兩週就過期，新活動上線時沒有互動資料，以「看過這個的人也看過」為主的協同過濾效果有限；規則式每個訊號都看得懂，可以直接顯示「為什麼推薦給你」；權重集中在 `events.relevance.ts`，之後資料夠多時只要把計分函式換成模型，介面不變。方案 3 把工作丟回給使用者，正是 EVENTOU 想解決的問題；但偏好領域仍讓使用者自己確認，AI 只提供建議。 |
| 後果（Consequences） | 優點：推薦可解釋、可測試（固定輸入得到固定分數）；推播會沿用同一個計分，兩者結果一致；推播沿用議題 2 的派送紀錄，不會重複寄送。<br>缺點：權重是人工設定，未必是最佳值，需要累積資料後再調整；目前只有資工系學士班能從學號推得系所，其他系所的代碼表與各系所、年級的彙總統計尚未完成（#88 剩餘項目）；學號推得的年級在轉系、雙主修、延畢時不準，所以帳號頁讓使用者修正。推播門檻（1.5）、行為權重與每日上限（3 封）是依測試情境人工校準的：最初類別與來源各分 0.5 倍、門檻 3 分，結果隱藏一場藝術講座，就讓同一來源的資訊講座掉進摘要，所以改成 0.25 倍與 1.5 分；累積真實資料後需要再調整。原設計的「減少這類推播」按鈕尚未實作，目前以隱藏行事曆與低評分作為反向訊號。 |

### 議題 12：避免冒用信箱與冒充管理員（#99、#100）

| 項目 | 內容 |
|---|---|
| 議題內容（Issue） | 改用 CAS 後（#90），通知信箱與顯示名稱都能自由修改：有人可以把信箱填成別人的地址，讓對方一直收到通知信；也可以把顯示名稱改成「管理員」冒充官方回覆。另外，預設顯示名稱是學號前 5 碼加 `*`，同系同屆的人預設名稱都一樣。 |
| 背景（Context） | 寄到不屬於本人的地址會累積退信，影響寄件網域的信譽；留言區是公開的，使用者需要能分辨哪些回覆來自管理員。學號屬於個人資料，預設名稱不能露出完整學號。 |
| 考量方案（Alternatives） | 信箱：1. 只允許學校信箱。2. 修改時寄驗證信，點連結才生效。<br>名稱：1. 名稱旁顯示角色文字。2. 以系統產生的徽章表示管理員，並禁止一般使用者使用保留字。 |
| 決策與理由（Decision and Rationale） | 信箱採用方案 2（#99）：保留使用其他信箱的彈性；新信箱先存在 `email_verifications`，驗證完成才寫回 `users.email`，所以通知排程不需修改；本人的學校信箱已經過 CAS 驗證，直接生效。驗證頁以 POST 送出 token，避免信箱的連結掃描程式誤觸。<br>名稱採用方案 2（#100）：徽章依 `users.role` 顯示，與名稱文字無關，改名稱也做不出徽章；保留字比對前先統一全半形、大小寫並忽略空白與符號，擋下「管 理 員」「ＡＤＭＩＮ」等變形；英文保留字要求前後不是英文字母，避免誤擋 badminton。預設名稱加上 `(id × 40503) mod 16⁵` 的 5 碼短代碼，一對一不重複，也不能反推學號。 |
| 後果（Consequences） | 優點：通知只寄到使用者證明自己能收信的地址；留言區可以一眼分辨管理員；同系同屆不再同名。<br>缺點：使用其他信箱的人要多一步驗證；保留字清單需要人工維護；目前全站沒有深色模式，徽章只有淺色配色。 |

### 議題 13：行為紀錄的範圍與隱私（#108）

| 項目 | 內容 |
|---|---|
| 議題內容（Issue） | 行為偏好需要記錄使用者點了哪些活動、加入或隱藏了什麼。這些紀錄能看出一個人的興趣與作息，屬於個人資料；記得太少推薦不準，記得太多有隱私疑慮，資料表也會無限成長。 |
| 背景（Context） | NFR-24 已規定學號屬於個人資料。行為偏好的半衰期是 21 天，90 天前的行為權重只剩約 5%。課程專案沒有法務審查，需要自己定出合理的範圍，並讓使用者知道、可以拒絕。 |
| 考量方案（Alternatives） | 1. 只存彙總後的偏好分數，不存明細。<br>2. 永久保留所有明細。<br>3. 保留 90 天明細，使用者可以關閉記錄、也可以一鍵清除。 |
| 決策與理由（Decision and Rationale） | 採用方案 3。保留明細才能在調整權重或半衰期後重新計算偏好，也能解釋「為什麼推薦給你」；方案 1 每次調整權重都要把偏好清掉重來。90 天後的行為權重已經很低，刪除對推薦幾乎沒有影響，所以不需要方案 2。設計重點：<br>1. 關閉個人化時不記錄，也不使用既有的紀錄。<br>2. 帳號頁說明記錄哪些行為與用途，並提供「清除我的行為紀錄」。<br>3. 行為紀錄只在後端計分，不出現在 API 回應與公開畫面，也不送給 LLM。<br>4. 同一活動的點閱每天只記一次，重新整理頁面不會灌資料。<br>5. 使用者或活動刪除時，以外鍵 cascade 一併刪除。 |
| 後果（Consequences） | 優點：只留推薦需要的資料，使用者有控制權；資料量有上限，每人每天對每個活動最多一筆點閱。<br>缺點：90 天前的偏好會消失，寒暑假後推薦會暫時回到以系所與偏好領域為主；目前沒有讓使用者匯出或檢視自己行為紀錄的功能。 |

### 議題 14：停權要在哪一層檢查（#104）

| 項目 | 內容 |
|---|---|
| 議題內容（Issue） | 管理員停權使用者後，系統要擋下他的留言、評分等行為。要決定擋在哪一層，以及停權期間使用者還能做什麼。 |
| 背景（Context） | 已有 `requireAuth`、`requireRole` 兩個 middleware；session 中沒有停權狀態；停權有到期時間，也可能被管理員提前解除。被停權的人仍需要知道原因與到期時間。 |
| 考量方案（Alternatives） | 1. 停權時刪除 session，讓使用者無法登入。<br>2. 全域 middleware：被停權者所有寫入請求一律拒絕。<br>3. 只在會產生公開內容或與他人互動的路由掛 `requireNotSuspended`。 |
| 決策與理由（Decision and Rationale） | 採用方案 3。停權處分的是公開行為，不是封鎖帳號：被停權者仍應看得到停權原因、確認警告，也應該能刪除自己的留言、管理自己的行事曆與通知設定。middleware 每次請求即時查詢 `user_sanctions`，到期就自動恢復，不需要排程解除；管理員解除後立即生效。方案 1 讓使用者看不到原因，到期後也要重新登入；方案 2 會連帶擋掉刪除自己留言這類合理的操作。 |
| 後果（Consequences） | 優點：看路由就知道哪些功能受限；停權狀態不快取，不會用到過期的狀態。<br>缺點：之後新增互動型 API 時，要記得掛上 `requireNotSuspended`，否則被停權者仍能使用；每個受限的請求多一次查詢（有索引，成本很低）。 |
