import type { Migration } from '../migrate.js';

// 依序列出所有 migration，id 遞增且上線後不可修改，要變更 schema 請新增一筆。
export const migrations: Migration[] = [
  {
    id: 1,
    name: 'create_users_and_sessions',
    // role 的可用值與 modules/auth/roles.ts 的 ROLES 一致；訪客為未登入狀態，不存進資料庫
    // sessions.id 存的是 session token 的 SHA-256，不存原始 token
    up: `
      CREATE TABLE users (
        id INTEGER PRIMARY KEY,
        email TEXT NOT NULL UNIQUE COLLATE NOCASE,
        password_hash TEXT NOT NULL,
        display_name TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE sessions (
        id TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
        expires_at TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE INDEX sessions_user_id ON sessions (user_id);
    `,
  },
  {
    id: 2,
    name: 'create_events',
    // Source 尚未有資料表；來源模組定案後須以新 migration 補上外鍵。
    // category 值域由程式 EVENT_CATEGORIES 驗證，不設 CHECK，增減類別不必重建資料表。
    up: `
      CREATE TABLE events (
        id INTEGER PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        category TEXT,
        tags TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(tags) AND json_type(tags) = 'array'),
        start_time TEXT,
        end_time TEXT,
        all_day INTEGER NOT NULL CHECK (all_day IN (0, 1)),
        location TEXT,
        organizer TEXT,
        registration_url TEXT,
        source_id INTEGER NOT NULL CHECK (source_id > 0),
        original_url TEXT NOT NULL CHECK (length(trim(original_url)) > 0),
        status TEXT NOT NULL CHECK (status IN ('published', 'needs_review')),
        review_reasons TEXT NOT NULL DEFAULT '[]'
          CHECK (json_valid(review_reasons) AND json_type(review_reasons) = 'array'),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE (source_id, original_url),
        CHECK (status != 'published' OR (
          length(trim(title)) > 0 AND category IS NOT NULL AND start_time IS NOT NULL
          AND json_array_length(review_reasons) = 0
        ))
      );

      CREATE INDEX events_status_category_start ON events (status, category, start_time);
      CREATE VIEW published_events AS SELECT * FROM events WHERE status = 'published';
    `,
  },
  {
    id: 3,
    name: 'create_sources',
    // review_status：待審核 pending／已核准 approved／已退回 rejected（值與 modules/sources/sourceTypes.ts 一致）
    // enabled 與審核狀態獨立，只有「已核准且啟用中」的來源會被擷取；type 的可用值只在應用程式端檢查，方便日後新增類型
    up: `
      CREATE TABLE sources (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        url TEXT NOT NULL,
        type TEXT NOT NULL,
        review_status TEXT NOT NULL DEFAULT 'pending'
          CHECK (review_status IN ('pending', 'approved', 'rejected')),
        enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
        submitted_by INTEGER NOT NULL REFERENCES users (id),
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE INDEX sources_submitted_by ON sources (submitted_by);
      CREATE INDEX sources_review_status ON sources (review_status);
    `,
  },
  {
    id: 4,
    name: 'add_events_source_foreign_key',
    // SQLite 不能用 ALTER TABLE 加外鍵，所以重建 events：欄位、約束、index 與 published_events view 與 migration 2 相同，
    // 只有 source_id 多了 REFERENCES sources (id)。外鍵啟用時，若既有 events 的 source_id 在 sources 找不到，
    // INSERT 會失敗、整個 migration 回復，請先補上來源或清除這些 events 再重新啟動。
    up: `
      DROP VIEW published_events;

      CREATE TABLE events_new (
        id INTEGER PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        category TEXT,
        tags TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(tags) AND json_type(tags) = 'array'),
        start_time TEXT,
        end_time TEXT,
        all_day INTEGER NOT NULL CHECK (all_day IN (0, 1)),
        location TEXT,
        organizer TEXT,
        registration_url TEXT,
        source_id INTEGER NOT NULL CHECK (source_id > 0) REFERENCES sources (id),
        original_url TEXT NOT NULL CHECK (length(trim(original_url)) > 0),
        status TEXT NOT NULL CHECK (status IN ('published', 'needs_review')),
        review_reasons TEXT NOT NULL DEFAULT '[]'
          CHECK (json_valid(review_reasons) AND json_type(review_reasons) = 'array'),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE (source_id, original_url),
        CHECK (status != 'published' OR (
          length(trim(title)) > 0 AND category IS NOT NULL AND start_time IS NOT NULL
          AND json_array_length(review_reasons) = 0
        ))
      );

      INSERT INTO events_new (
        id, title, description, category, tags, start_time, end_time, all_day, location, organizer,
        registration_url, source_id, original_url, status, review_reasons, created_at, updated_at
      )
      SELECT
        id, title, description, category, tags, start_time, end_time, all_day, location, organizer,
        registration_url, source_id, original_url, status, review_reasons, created_at, updated_at
      FROM events;

      DROP TABLE events;
      ALTER TABLE events_new RENAME TO events;

      CREATE INDEX events_status_category_start ON events (status, category, start_time);
      CREATE VIEW published_events AS SELECT * FROM events WHERE status = 'published';
    `,
  },
  {
    id: 5,
    name: 'add_source_review_fields',
    // US-14：保存審核結果。reviewed_by／reviewed_at／review_note 在審核前為 NULL；
    // ntou_verified 記錄管理員是否確認來源為海大單位或社團（1 是、0 否、NULL 未審核）。
    up: `
      ALTER TABLE sources ADD COLUMN reviewed_by INTEGER REFERENCES users (id);
      ALTER TABLE sources ADD COLUMN reviewed_at TEXT;
      ALTER TABLE sources ADD COLUMN review_note TEXT;
      ALTER TABLE sources ADD COLUMN ntou_verified INTEGER CHECK (ntou_verified IN (0, 1));
    `,
  },
  {
    id: 6,
    name: 'create_ingestion',
    up: `
      CREATE TABLE raw_announcements (
        id INTEGER PRIMARY KEY,
        source_id INTEGER NOT NULL REFERENCES sources(id),
        url TEXT NOT NULL,
        title TEXT NOT NULL,
        raw_content TEXT NOT NULL,
        published_at TEXT,
        fetched_at TEXT NOT NULL,
        processed_at TEXT,
        UNIQUE(source_id, url)
      );
      CREATE TABLE ingestion_runs (
        id INTEGER PRIMARY KEY,
        source_id INTEGER NOT NULL REFERENCES sources(id),
        started_at TEXT NOT NULL,
        finished_at TEXT,
        status TEXT NOT NULL CHECK(status IN ('running', 'success', 'failure')),
        inserted_count INTEGER NOT NULL DEFAULT 0,
        updated_count INTEGER NOT NULL DEFAULT 0,
        error_message TEXT
      );
      CREATE INDEX ingestion_runs_source ON ingestion_runs(source_id, id);
    `,
  },
  {
    id: 7,
    name: 'create_category_subscriptions',
    // US-07：使用者訂閱的活動類別，(user_id, category) 為主鍵，同一類別不會重複訂閱。
    // category 值域與 events 相同，由程式 EVENT_CATEGORIES 驗證，不設 CHECK，增減類別不必重建資料表。
    up: `
      CREATE TABLE category_subscriptions (
        user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
        category TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        PRIMARY KEY (user_id, category)
      );

      CREATE INDEX category_subscriptions_category ON category_subscriptions (category);
    `,
  },
  {
    id: 8,
    name: 'create_event_notifications',
    // US-08：event_notification_dispatches 記錄活動是否已派送過通知（每個活動只派送一次）；
    // event_notifications 是每位訂閱者的寄送紀錄，(event_id, user_id) 唯一，同一活動對同一使用者只寄一次。
    // status 的可用值與 modules/subscriptions/subscriptions.notifier.ts 的 NOTIFICATION_STATUSES 一致。
    up: `
      CREATE TABLE event_notification_dispatches (
        event_id INTEGER PRIMARY KEY REFERENCES events (id) ON DELETE CASCADE,
        dispatched_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE event_notifications (
        id INTEGER PRIMARY KEY,
        event_id INTEGER NOT NULL REFERENCES events (id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
        status TEXT NOT NULL DEFAULT 'pending'
          CHECK (status IN ('pending', 'sent', 'failed', 'skipped')),
        attempts INTEGER NOT NULL DEFAULT 0,
        last_error TEXT,
        sent_at TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        UNIQUE (event_id, user_id)
      );

      CREATE INDEX event_notifications_status ON event_notifications (status);
    `,
  },
  {
    id: 9,
    name: 'create_event_comments',
    // US-10：活動留言。created_at 與 events 相同存成 +08:00 的 ISO 字串（由程式寫入），
    // 可直接以字串排序；活動或使用者刪除時留言一併刪除。
    up: `
      CREATE TABLE event_comments (
        id INTEGER PRIMARY KEY,
        event_id INTEGER NOT NULL REFERENCES events (id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
        content TEXT NOT NULL CHECK (length(trim(content)) > 0),
        created_at TEXT NOT NULL
      );

      CREATE INDEX event_comments_event ON event_comments (event_id, created_at, id);
    `,
  },
  {
    id: 10,
    name: 'create_event_ratings',
    // US-11：活動評價，(event_id, user_id) 為主鍵，每位使用者對同一活動只有一筆，再次評分即修改。
    up: `
      CREATE TABLE event_ratings (
        event_id INTEGER NOT NULL REFERENCES events (id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
        score INTEGER NOT NULL CHECK (score BETWEEN 1 AND 5),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (event_id, user_id)
      );
    `,
  },
  {
    id: 11,
    name: 'create_personal_calendars',
    // US-09：使用者的個人行事曆與篩選條件。token 是 iCal 訂閱網址用的隨機字串，行事曆軟體無法登入，
    // 所以以不可猜的 token 取代登入。類別與標籤條件各自一張表，行事曆刪除時一併刪除；
    // 類別值域由程式 EVENT_CATEGORIES 驗證，不設 CHECK。
    up: `
      CREATE TABLE personal_calendars (
        id INTEGER PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
        name TEXT NOT NULL CHECK (length(trim(name)) > 0),
        token TEXT NOT NULL UNIQUE,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX personal_calendars_user ON personal_calendars (user_id, id);

      CREATE TABLE personal_calendar_categories (
        calendar_id INTEGER NOT NULL REFERENCES personal_calendars (id) ON DELETE CASCADE,
        category TEXT NOT NULL,
        PRIMARY KEY (calendar_id, category)
      );

      CREATE TABLE personal_calendar_tags (
        calendar_id INTEGER NOT NULL REFERENCES personal_calendars (id) ON DELETE CASCADE,
        tag TEXT NOT NULL CHECK (length(trim(tag)) > 0),
        PRIMARY KEY (calendar_id, tag)
      );
    `,
  },
  {
    id: 12,
    name: 'add_event_duplicates',
    // US-20：跨來源重複活動。重複的那筆仍保留自己的資料列（來源與原始連結），
    // duplicate_of 指向保留的活動，dedup_status 為 none／merged（自動或管理員確認合併）／possible（可能重複，待確認）。
    // published_events 不再列出已合併的活動（保留的那筆仍發布時），保留的那筆缺地點、主辦或報名連結時
    // 以合併進來的活動補上；只在 view 補，不改寫原始資料，還原後自然回到各自的內容。
    // event_distinct_pairs 記錄管理員判定「不是重複」的配對，重跑擷取時不再合併。
    // id 11 是 US-09 的個人行事曆（#45），兩者分開開發所以各自編號。
    up: `
      DROP VIEW published_events;

      ALTER TABLE events ADD COLUMN duplicate_of INTEGER REFERENCES events (id) ON DELETE SET NULL;
      ALTER TABLE events ADD COLUMN dedup_status TEXT NOT NULL DEFAULT 'none'
        CHECK (dedup_status IN ('none', 'merged', 'possible'));
      ALTER TABLE events ADD COLUMN dedup_score REAL;

      CREATE INDEX events_duplicate_of ON events (duplicate_of);

      CREATE TABLE event_distinct_pairs (
        event_id INTEGER NOT NULL REFERENCES events (id) ON DELETE CASCADE,
        other_event_id INTEGER NOT NULL REFERENCES events (id) ON DELETE CASCADE,
        decided_by INTEGER REFERENCES users (id) ON DELETE SET NULL,
        decided_at TEXT NOT NULL,
        PRIMARY KEY (event_id, other_event_id),
        CHECK (event_id < other_event_id)
      );

      CREATE VIEW published_events AS
      SELECT
        e.id, e.title, e.description, e.category, e.tags, e.start_time, e.end_time, e.all_day,
        COALESCE(e.location, (
          SELECT d.location FROM events d
          WHERE d.duplicate_of = e.id AND d.dedup_status = 'merged' AND d.location IS NOT NULL
          ORDER BY d.id LIMIT 1
        )) AS location,
        COALESCE(e.organizer, (
          SELECT d.organizer FROM events d
          WHERE d.duplicate_of = e.id AND d.dedup_status = 'merged' AND d.organizer IS NOT NULL
          ORDER BY d.id LIMIT 1
        )) AS organizer,
        COALESCE(e.registration_url, (
          SELECT d.registration_url FROM events d
          WHERE d.duplicate_of = e.id AND d.dedup_status = 'merged' AND d.registration_url IS NOT NULL
          ORDER BY d.id LIMIT 1
        )) AS registration_url,
        e.source_id, e.original_url, e.status, e.review_reasons, e.created_at, e.updated_at,
        e.duplicate_of, e.dedup_status, e.dedup_score
      FROM events e
      WHERE e.status = 'published'
        AND NOT (
          e.dedup_status = 'merged'
          AND EXISTS (SELECT 1 FROM events k WHERE k.id = e.duplicate_of AND k.status = 'published')
        );
    `,
  },
  {
    id: 13,
    name: 'create_comment_reports',
    // #65 留言檢舉：使用者檢舉留言，管理員審核後隱藏留言或駁回。
    // 同一位使用者對同一則留言只能檢舉一次；被隱藏的留言保留在資料庫，hidden_at 有值時不對外顯示。
    up: `
      ALTER TABLE event_comments ADD COLUMN hidden_at TEXT;
      ALTER TABLE event_comments ADD COLUMN hidden_by INTEGER REFERENCES users (id) ON DELETE SET NULL;

      CREATE TABLE comment_reports (
        id INTEGER PRIMARY KEY,
        comment_id INTEGER NOT NULL REFERENCES event_comments (id) ON DELETE CASCADE,
        reporter_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
        reason TEXT NOT NULL CHECK (reason IN ('spam', 'abusive', 'off_topic', 'other')),
        note TEXT,
        status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'hidden', 'dismissed')),
        created_at TEXT NOT NULL,
        reviewed_by INTEGER REFERENCES users (id) ON DELETE SET NULL,
        reviewed_at TEXT,
        UNIQUE (comment_id, reporter_id)
      );
      CREATE INDEX comment_reports_status ON comment_reports (status, comment_id);
    `,
  },
  {
    id: 14,
    name: 'revamp_calendar_follows',
    // #76 整併行事曆與訂閱：每位使用者只有一個「我的行事曆」，內容由追蹤決定。
    // - source_follows：追蹤的來源（追蹤的類別沿用 category_subscriptions）。
    // - calendar_event_marks：對單一活動的標記，added 為手動加入、hidden 為從行事曆隱藏（即使有追蹤到）。
    // - user_calendar_settings：同步網址用的隨機 token（行事曆軟體無法登入，以不可猜的 token 取代登入）
    //   與 Email 通知總開關；沒有資料列時視為通知開啟，第一次需要 token 時才建立。
    // 多個個人行事曆與標籤條件（migration 11）不再使用，一併移除；舊的個人行事曆同步網址隨之失效。
    up: `
      CREATE TABLE source_follows (
        user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
        source_id INTEGER NOT NULL REFERENCES sources (id) ON DELETE CASCADE,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        PRIMARY KEY (user_id, source_id)
      );

      CREATE INDEX source_follows_source ON source_follows (source_id);

      CREATE TABLE calendar_event_marks (
        user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
        event_id INTEGER NOT NULL REFERENCES events (id) ON DELETE CASCADE,
        state TEXT NOT NULL CHECK (state IN ('added', 'hidden')),
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        PRIMARY KEY (user_id, event_id)
      );

      CREATE INDEX calendar_event_marks_event ON calendar_event_marks (event_id);

      CREATE TABLE user_calendar_settings (
        user_id INTEGER PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
        feed_token TEXT NOT NULL UNIQUE,
        email_notifications INTEGER NOT NULL DEFAULT 1 CHECK (email_notifications IN (0, 1)),
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      DROP TABLE personal_calendar_tags;
      DROP TABLE personal_calendar_categories;
      DROP TABLE personal_calendars;
    `,
  },
  {
    id: 15,
    name: 'add_comment_replies_likes_edits',
    // #79 留言功能完善：
    // - parent_id：回覆的上層留言；只有一層回覆，parent_id 一律指向沒有 parent_id 的留言。
    // - edited_at：留言者最後一次編輯的時間；deleted_at：留言者自行刪除的時間（保留資料列，
    //   仍有回覆時顯示「此留言已刪除」）。管理員刪除沿用 hidden_at／hidden_by（migration 13）。
    // - comment_likes：每人對每則留言最多一個讚。
    up: `
      ALTER TABLE event_comments ADD COLUMN parent_id INTEGER
        REFERENCES event_comments (id) ON DELETE CASCADE;
      ALTER TABLE event_comments ADD COLUMN edited_at TEXT;
      ALTER TABLE event_comments ADD COLUMN deleted_at TEXT;

      CREATE INDEX event_comments_parent ON event_comments (parent_id);

      CREATE TABLE comment_likes (
        comment_id INTEGER NOT NULL REFERENCES event_comments (id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
        created_at TEXT NOT NULL,
        PRIMARY KEY (comment_id, user_id)
      );

      CREATE INDEX comment_likes_user ON comment_likes (user_id);
    `,
  },
  {
    id: 16,
    name: 'switch_users_to_ntou_cas',
    // #90 登入改用海大 CAS，不再保存密碼：
    // - student_id：CAS 驗證後回傳的學號（cas:user），唯一；改版前的帳號沒有學號，保留資料但無法再登入。
    // - email：改為選填的通知信箱（US-08），不再唯一，也不再當登入帳號。
    // - 移除 password_hash；清空 sessions，所有人重新以 CAS 登入。
    // 15 個資料表以外鍵參照 users，SQLite 無法直接改欄位限制，所以重建整張表（見 migrate.ts）。
    rebuildsReferencedTable: true,
    up: `
      CREATE TABLE users_new (
        id INTEGER PRIMARY KEY,
        student_id TEXT UNIQUE,
        email TEXT COLLATE NOCASE,
        display_name TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      INSERT INTO users_new (id, email, display_name, role, created_at)
        SELECT id, email, display_name, role, created_at FROM users;

      DROP TABLE users;
      ALTER TABLE users_new RENAME TO users;

      DELETE FROM sessions;
    `,
  },
  {
    id: 17,
    name: 'shorten_default_display_names',
    // #90 預設顯示名稱改為學號前 5 碼加 *（01357107 → 01357*），看得出系所但不露出完整學號。
    // 只更新還在用舊預設值（0135****）的帳號，使用者自己改過的名稱不動。
    up: `
      UPDATE users
      SET display_name = CASE
        WHEN length(student_id) > 5 THEN substr(student_id, 1, 5) || '*'
        ELSE substr(student_id, 1, max(0, length(student_id) - 2)) || '*'
      END
      WHERE student_id IS NOT NULL
        AND display_name = substr(student_id, 1, min(4, max(0, length(student_id) - 4)))
          || substr('********************************', 1,
            max(4, length(student_id) - min(4, max(0, length(student_id) - 4))));
    `,
  },
  {
    id: 18,
    name: 'create_email_verifications',
    // #99 修改通知信箱須寄驗證信確認：驗證前 users.email 不變，通知仍寄到原本已驗證的信箱。
    // 每次寄驗證信新增一筆（重寄也是），以便計算寄送頻率；token 只存 SHA-256。
    up: `
      CREATE TABLE email_verifications (
        id INTEGER PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
        email TEXT NOT NULL COLLATE NOCASE,
        token_hash TEXT NOT NULL UNIQUE,
        status TEXT NOT NULL DEFAULT 'pending'
          CHECK (status IN ('pending', 'verified', 'cancelled')),
        created_at TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        verified_at TEXT
      );

      CREATE INDEX email_verifications_user ON email_verifications (user_id, created_at);
    `,
  },
  {
    id: 19,
    name: 'unique_default_display_names',
    // #100 預設顯示名稱加上由 id 產生的短代碼（01357* → 01357*-3F2A1），同系同屆的人不再同名。
    // 算式與 auth.displayName.ts 的 displayNameCode 相同；只更新仍在用預設名稱的帳號。
    up: `
      UPDATE users
      SET display_name = display_name || '-' || printf('%05X', (id * 40503) % 1048576)
      WHERE student_id IS NOT NULL
        AND display_name = CASE
          WHEN length(student_id) > 5 THEN substr(student_id, 1, 5) || '*'
          ELSE substr(student_id, 1, max(0, length(student_id) - 2)) || '*'
        END;
    `,
  },
  {
    id: 20,
    name: 'add_llm_extraction_topics_and_personalization',
    // #69 LLM 整理公告與細分類：
    // - events.topics：主題（可多選，值域見 EVENT_TOPICS），和 category（形式）組合篩選。
    // - events.summary：LLM 摘要；is_event：0 代表行政公告，維持 needs_review 但不算待審核活動。
    // - events.audience_departments／audience_grades：適用系所與年級（#88 推薦用）。
    // - llm_extractions：以公告內容雜湊快取 LLM 結果，內容沒變就不再呼叫。
    // #88 個人化推薦：users 新增入學學年（民國）、系所與是否開啟個人化。
    // published_events 的欄位清單與 migration 12 相同，只多加上新欄位。
    up: `
      DROP VIEW published_events;

      ALTER TABLE events ADD COLUMN topics TEXT NOT NULL DEFAULT '[]'
        CHECK (json_valid(topics) AND json_type(topics) = 'array');
      ALTER TABLE events ADD COLUMN summary TEXT;
      ALTER TABLE events ADD COLUMN is_event INTEGER NOT NULL DEFAULT 1 CHECK (is_event IN (0, 1));
      ALTER TABLE events ADD COLUMN audience_departments TEXT NOT NULL DEFAULT '[]'
        CHECK (json_valid(audience_departments) AND json_type(audience_departments) = 'array');
      ALTER TABLE events ADD COLUMN audience_grades TEXT NOT NULL DEFAULT '[]'
        CHECK (json_valid(audience_grades) AND json_type(audience_grades) = 'array');

      CREATE TABLE llm_extractions (
        content_hash TEXT NOT NULL,
        model TEXT NOT NULL,
        result TEXT NOT NULL CHECK (json_valid(result)),
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        PRIMARY KEY (content_hash, model)
      );

      ALTER TABLE users ADD COLUMN admission_year INTEGER;
      ALTER TABLE users ADD COLUMN department TEXT;
      ALTER TABLE users ADD COLUMN personalize INTEGER NOT NULL DEFAULT 1
        CHECK (personalize IN (0, 1));

      -- 已登入過的資工系學士班帳號補上系所與入學學年（規則同 profileFromStudentId）
      UPDATE users
      SET department = 'csie', admission_year = 100 + CAST(substr(student_id, 2, 2) AS INTEGER)
      WHERE student_id GLOB '0[0-9][0-9]57[0-9][0-9][0-9]';

      CREATE VIEW published_events AS
      SELECT
        e.id, e.title, e.description, e.category, e.tags, e.start_time, e.end_time, e.all_day,
        COALESCE(e.location, (
          SELECT d.location FROM events d
          WHERE d.duplicate_of = e.id AND d.dedup_status = 'merged' AND d.location IS NOT NULL
          ORDER BY d.id LIMIT 1
        )) AS location,
        COALESCE(e.organizer, (
          SELECT d.organizer FROM events d
          WHERE d.duplicate_of = e.id AND d.dedup_status = 'merged' AND d.organizer IS NOT NULL
          ORDER BY d.id LIMIT 1
        )) AS organizer,
        COALESCE(e.registration_url, (
          SELECT d.registration_url FROM events d
          WHERE d.duplicate_of = e.id AND d.dedup_status = 'merged' AND d.registration_url IS NOT NULL
          ORDER BY d.id LIMIT 1
        )) AS registration_url,
        e.source_id, e.original_url, e.status, e.review_reasons, e.created_at, e.updated_at,
        e.duplicate_of, e.dedup_status, e.dedup_score,
        e.topics, e.summary, e.is_event, e.audience_departments, e.audience_grades
      FROM events e
      WHERE e.status = 'published'
        AND NOT (
          e.dedup_status = 'merged'
          AND EXISTS (SELECT 1 FROM events k WHERE k.id = e.duplicate_of AND k.status = 'published')
        );
    `,
  },
  {
    id: 21,
    name: 'add_event_audiences_and_user_interests',
    // 分類改成三個維度：資訊類別（category）、內容領域（topics）、資訊受眾（audiences，值域見 EVENT_AUDIENCES）。
    // #98 使用者用一段話描述自己，AI 建議偏好領域，使用者確認後存在 interest_topics；描述只存在後端。
    // published_events 的欄位清單與 migration 20 相同，只多加上 audiences。
    up: `
      DROP VIEW published_events;

      ALTER TABLE events ADD COLUMN audiences TEXT NOT NULL DEFAULT '[]'
        CHECK (json_valid(audiences) AND json_type(audiences) = 'array');

      ALTER TABLE users ADD COLUMN interest_description TEXT;
      ALTER TABLE users ADD COLUMN interest_topics TEXT NOT NULL DEFAULT '[]'
        CHECK (json_valid(interest_topics) AND json_type(interest_topics) = 'array');

      CREATE VIEW published_events AS
      SELECT
        e.id, e.title, e.description, e.category, e.tags, e.start_time, e.end_time, e.all_day,
        COALESCE(e.location, (
          SELECT d.location FROM events d
          WHERE d.duplicate_of = e.id AND d.dedup_status = 'merged' AND d.location IS NOT NULL
          ORDER BY d.id LIMIT 1
        )) AS location,
        COALESCE(e.organizer, (
          SELECT d.organizer FROM events d
          WHERE d.duplicate_of = e.id AND d.dedup_status = 'merged' AND d.organizer IS NOT NULL
          ORDER BY d.id LIMIT 1
        )) AS organizer,
        COALESCE(e.registration_url, (
          SELECT d.registration_url FROM events d
          WHERE d.duplicate_of = e.id AND d.dedup_status = 'merged' AND d.registration_url IS NOT NULL
          ORDER BY d.id LIMIT 1
        )) AS registration_url,
        e.source_id, e.original_url, e.status, e.review_reasons, e.created_at, e.updated_at,
        e.duplicate_of, e.dedup_status, e.dedup_score,
        e.topics, e.summary, e.is_event, e.audience_departments, e.audience_grades, e.audiences
      FROM events e
      WHERE e.status = 'published'
        AND NOT (
          e.dedup_status = 'merged'
          AND EXISTS (SELECT 1 FROM events k WHERE k.id = e.duplicate_of AND k.status = 'published')
        );
    `,
  },
  {
    id: 22,
    name: 'create_user_sanctions',
    // 管理員對使用者的警告與停權紀錄；同一張表保留完整歷史，不刪除。
    // - warning：使用者登入後須按「我知道了」，確認時間寫入 acknowledged_at。
    // - suspension：expires_at 為 NULL 表示永久；解除時寫入 lifted_at；有效中的停權 =
    //   lifted_at IS NULL 且（expires_at IS NULL 或尚未到期）。時間皆為 +08:00 的 ISO 字串。
    up: `
      CREATE TABLE user_sanctions (
        id INTEGER PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
        kind TEXT NOT NULL CHECK (kind IN ('warning', 'suspension')),
        reason TEXT NOT NULL,
        created_by INTEGER REFERENCES users (id) ON DELETE SET NULL,
        created_at TEXT NOT NULL,
        expires_at TEXT,
        acknowledged_at TEXT,
        lifted_at TEXT,
        lifted_by INTEGER REFERENCES users (id) ON DELETE SET NULL
      );

      CREATE INDEX user_sanctions_user ON user_sanctions (user_id, kind, created_at);
    `,
  },
  {
    id: 23,
    name: 'add_event_interactions_and_push_settings',
    // #108 個人化推播：
    // - event_interactions：使用者的行為明細（點進活動頁、加入／隱藏行事曆、點外部連結、評分、按讚、留言），
    //   用來計算行為偏好；保留 90 天，由通知排程刪除過期資料。value 只有 rating 使用（1–5）。
    // - event_notifications.delivery：immediate 即時寄送、digest 併入每日摘要；reasons 為推薦原因（JSON 陣列）。
    // - user_calendar_settings：每日即時信上限、摘要時間與勿擾時段（台北時間的小時）。
    up: `
      CREATE TABLE event_interactions (
        id INTEGER PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
        event_id INTEGER NOT NULL REFERENCES events (id) ON DELETE CASCADE,
        kind TEXT NOT NULL CHECK (kind IN (
          'view', 'calendar_add', 'calendar_hide', 'outbound_click', 'rating', 'like', 'comment'
        )),
        value INTEGER,
        created_at TEXT NOT NULL
      );

      CREATE INDEX event_interactions_user ON event_interactions (user_id, created_at);
      CREATE INDEX event_interactions_created ON event_interactions (created_at);

      ALTER TABLE event_notifications ADD COLUMN delivery TEXT NOT NULL DEFAULT 'immediate'
        CHECK (delivery IN ('immediate', 'digest'));
      ALTER TABLE event_notifications ADD COLUMN reasons TEXT NOT NULL DEFAULT '[]'
        CHECK (json_valid(reasons) AND json_type(reasons) = 'array');

      ALTER TABLE user_calendar_settings ADD COLUMN push_daily_limit INTEGER NOT NULL DEFAULT 3
        CHECK (push_daily_limit BETWEEN 0 AND 20);
      ALTER TABLE user_calendar_settings ADD COLUMN digest_hour INTEGER NOT NULL DEFAULT 8
        CHECK (digest_hour BETWEEN 0 AND 23);
      ALTER TABLE user_calendar_settings ADD COLUMN quiet_start INTEGER NOT NULL DEFAULT 22
        CHECK (quiet_start BETWEEN 0 AND 23);
      ALTER TABLE user_calendar_settings ADD COLUMN quiet_end INTEGER NOT NULL DEFAULT 8
        CHECK (quiet_end BETWEEN 0 AND 23);
    `,
  },
];
