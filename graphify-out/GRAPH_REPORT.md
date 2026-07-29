# Graph Report - suaraku  (2026-07-29)

## Corpus Check
- 392 files · ~154,562 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 2529 nodes · 6722 edges · 186 communities (163 shown, 23 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 55 edges (avg confidence: 0.57)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `dc56fb40`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- FakeTicketRepo
- PrismaTicketRepository
- FakeMonthlyRepo
- tickets.ts
- use-tickets.ts
- User
- notifications.ts
- Kategori
- Ticket
- FeedbackKategori
- IAspirasiRepository.ts
- Notification
- WaNotification
- shell.jsx
- compilerOptions
- bidang-management.tsx
- kategori-management.tsx
- feedback-kategori-management.tsx
- users.ts
- dependencies
- notify-new-ticket.test.ts
- AddForumComment.ts
- tickets/[kode]/route.ts
- Notification
- inbox-table.tsx
- aspirasi.ts
- notify-ticket-reporter.test.ts
- enums.ts
- KbArticle
- bahan.tsx
- aspirasi-wizard.tsx
- CLAUDE.md
- devDependencies
- Suaraku — Tiket, Aspirasi, dan Kritik & Saran
- AGENTS.md
- Actor
- GetFeedbackReport.ts
- Webhook
- analytics-view.tsx
- Rencana Penyeragaman Arsitektur — Suaraku
- webhooks.ts
- IKategoriRepository
- scripts
- Daftar ekspor (root barrel — `dist/index.d.ts`)
- Role
- README.md
- IFileStorage.ts
- tickets/[kode]/attachments/[id]/route.ts
- package.json
- Speech Bubble Brand Mark
- DomainError
- walkthrough.tsx
- user-form-drawer.tsx
- onlyBuiltDependencies
- composition/bidang.ts
- forum.ts
- kritik-saran/kategori/[id]/route.ts
- auth.ts
- aspirasi-detail.tsx
- Ticketing & Feedback Hub — UI Kit
- Akun Development
- Skill Routing
- app-shell.tsx
- data.jsx
- create-ticket.test.ts
- IUserRepository
- IWaNotificationRepository
- Skill Routing
- users-manager.tsx
- tickets/route.ts
- http/index.ts
- proxy.ts
- webhook-management.tsx
- Q: What connects ValidationError, NotFoundError, ConflictError to the rest of the system?
- screens_forum.jsx
- seed.ts
- next.config.ts
- class-variance-authority
- clsx
- docker-entrypoint.sh
- icon.tsx
- eslint.config.mjs
- eslint-config-next
- geist
- aspirasi/[kode]/attachments/[id]/route.ts
- @hookform/resolvers
- pg
- react-dom
- react
- react-hook-form
- notify-internal.test.ts
- IBidangRepository
- kategori-api.test.ts
- user-api.test.ts
- UpdateAspirasi.ts
- kategori-use-cases.test.ts
- @tailwindcss/postcss
- @types/bcryptjs
- @vitest/coverage-v8
- ITicketRepository
- ticket-use-cases.test.ts
- postcss.config.mjs
- build-standalone.sh
- { GET, POST }
- bcryptjs
- DESIGN.md
- Critique: App Shell Suaraku
- Suaraku
- ok
- tsx
- feedback-kategori.ts
- kb/[id]/route.ts
- logError
- screens_notif.jsx
- screens_superadmin.jsx
- UploadTicketAttachment.ts
- ITicketRepository.ts
- seed-prod.ts
- app/layout.tsx
- Home
- session.ts
- new-reminder/route.ts
- login-form.tsx

## God Nodes (most connected - your core abstractions)
1. `DomainError` - 165 edges
2. `ok` - 161 edges
3. `Result` - 156 edges
4. `err` - 105 edges
5. `ITicketRepository` - 79 edges
6. `User` - 55 edges
7. `NotFoundError` - 50 edges
8. `withErrorMapping()` - 46 edges
9. `Actor` - 45 edges
10. `IUserRepository` - 45 edges

## Surprising Connections (you probably didn't know these)
- `NotifScreen()` --references--> `react`  [EXTRACTED]
  ui_kits/ticketing/screens_notif.jsx → package.json
- `ManageUsersScreen()` --references--> `react`  [EXTRACTED]
  ui_kits/ticketing/screens_superadmin.jsx → package.json
- `AppShell()` --references--> `react`  [EXTRACTED]
  ui_kits/ticketing/shell.jsx → package.json
- `PersonaSwitcher()` --references--> `react`  [EXTRACTED]
  ui_kits/ticketing/shell.jsx → package.json
- `Stars()` --references--> `react`  [EXTRACTED]
  ui_kits/ticketing/shell.jsx → package.json

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Suaraku Icon Visual Composition** — src_app_icon_gold_offset_layer, src_app_icon_blue_primary_bubble, src_app_icon_ku_lettermark [EXTRACTED 1.00]
- **Suaraku Brand Mark System** — src_app_icon_suaraku_app_icon, src_app_icon_speech_bubble_mark, src_app_icon_brand_palette, src_app_icon_voice_feedback_metaphor [INFERRED 0.80]

## Communities (186 total, 23 thin omitted)

### Community 0 - "FakeTicketRepo"
Cohesion: 0.11
Nodes (22): BidangManagement(), closeModal(), COLOR_PRESETS, deriveSlug(), emptyForm(), FormAction, formReducer(), FormState (+14 more)

### Community 1 - "PrismaTicketRepository"
Cohesion: 0.09
Nodes (5): TicketContext, TicketEventInput, bidangScope(), PrismaTicketRepository, FakeTicketRepo

### Community 2 - "FakeMonthlyRepo"
Cohesion: 0.07
Nodes (7): AnalyticsOverview, AttachmentRecord, InboxStats, MonthlyReport, APR_START, FakeMonthlyRepo, MEI_START

### Community 3 - "tickets.ts"
Cohesion: 0.09
Nodes (35): GET, Ctx, DELETE, GET, PATCH, PUT, GET, EMPTY_STATS (+27 more)

### Community 4 - "use-tickets.ts"
Cohesion: 0.08
Nodes (33): ACCEPT_ATTACHMENTS, assign(), AssignButton(), getErrorMessage(), RatingCloseTrigger(), ReplyBox(), run(), StatusControls() (+25 more)

### Community 5 - "User"
Cohesion: 0.06
Nodes (15): User, PrismaUserRepository, ChangePasswordInput, changePasswordSchema, CreateUserInput, createUserSchema, nipBpsSchema, nipSchema (+7 more)

### Community 6 - "notifications.ts"
Cohesion: 0.17
Nodes (19): POST, GET, Ctx, POST, appPublicUrl(), bidangRepo(), notifRepo(), repo() (+11 more)

### Community 8 - "Ticket"
Cohesion: 0.08
Nodes (8): TicketStatus, NEXT_STATUS, STATUS_LABEL, Ticket, TicketProps, UpdateTicketDTO, ChangeTicketStatus, UpdateTicket

### Community 11 - "Notification"
Cohesion: 0.12
Nodes (6): Notification, NotificationFilter, NotificationListItem, MarkNotificationRead, PrismaNotificationRepository, makeNotifRepoSpy()

### Community 12 - "WaNotification"
Cohesion: 0.17
Nodes (5): WaNotification, PrismaWaNotificationRepository, makeWaRepo(), makeWaRepo(), makeWaRepo()

### Community 13 - "shell.jsx"
Cohesion: 0.17
Nodes (5): AppShell(), PERSONAS, PersonaSwitcher(), Stars(), useToasts()

### Community 14 - "compilerOptions"
Cohesion: 0.07
Nodes (28): dom, dom.iterable, esnext, **/*.mts, .next/dev/types/**/*.ts, next-env.d.ts, .next/types/**/*.ts, node_modules (+20 more)

### Community 15 - "bidang-management.tsx"
Cohesion: 0.10
Nodes (25): ALL_ROLES, emptyFormState(), fieldsFromUser(), FormAction, FormState, isValid(), Props, reducer() (+17 more)

### Community 16 - "kategori-management.tsx"
Cohesion: 0.07
Nodes (35): addPendingFiles(), fileKey(), getErrorMessage(), handleAttachmentDrop(), handleAttachmentInputChange(), PRIORITIES, ReviewAttachmentList(), STEPS (+27 more)

### Community 17 - "feedback-kategori-management.tsx"
Cohesion: 0.12
Nodes (3): IAspirasiRepository, DeleteAspirasi, UploadAspirasiAttachment

### Community 18 - "users.ts"
Cohesion: 0.08
Nodes (17): aspirasiRepo(), repo(), resolveAddForumCommentUseCase(), resolveListForumCommentsUseCase(), resolveMarkCommentSolutionUseCase(), resolveToggleForumVoteUseCase(), ForumComment, ForumCommentProps (+9 more)

### Community 19 - "dependencies"
Cohesion: 0.07
Nodes (27): @bpsprovkaltara/design-system, clsx, lucide-react, motion, next, next-auth, dependencies, @bpsprovkaltara/design-system (+19 more)

### Community 20 - "notify-new-ticket.test.ts"
Cohesion: 0.24
Nodes (7): CONTEXT, makeAdmin(), makeBidang(), makeBidangRepo(), makeHandler(), makePegawai(), WaRepoSpy

### Community 21 - "AddForumComment.ts"
Cohesion: 0.12
Nodes (15): AspirasiPatch, AspirasiProps, AspirasiAttachmentDTO, AspirasiAttachmentRecord, AspirasiContext, AspirasiDetailDTO, AspirasiListFilter, AspirasiRowDTO (+7 more)

### Community 22 - "tickets/[kode]/route.ts"
Cohesion: 0.19
Nodes (6): INotifier, SendNotificationInput, SendNotificationResult, ReminderNotifier, UserRepoSpy, WaRepoSpy

### Community 23 - "Notification"
Cohesion: 0.08
Nodes (17): NotificationProps, CreateNotificationDTO, INotificationRepository, ListNotifications, NotificationListResult, MarkAllNotificationsRead, NotifyNewTicketInternal, NotifyNewTicketInternalInput (+9 more)

### Community 24 - "inbox-table.tsx"
Cohesion: 0.22
Nodes (11): downloadQuerySchema, GET, GET, reportQuerySchema, GET, POST, repo(), resolveGetFeedbackReportUseCase() (+3 more)

### Community 25 - "aspirasi.ts"
Cohesion: 0.12
Nodes (19): Ctx, POST, Ctx, DELETE, GET, PUT, GET, POST (+11 more)

### Community 26 - "notify-ticket-reporter.test.ts"
Cohesion: 0.29
Nodes (7): build(), CONTEXT, makeBidang(), makeBidangRepo(), makeTicketRepo(), makeUserRepo(), WaRepoSpy

### Community 27 - "enums.ts"
Cohesion: 0.26
Nodes (11): bidangRepo(), hasher(), repo(), resolveBulkResetPasswordsUseCase(), resolveChangePasswordUseCase(), resolveCreateUserUseCase(), resolveDeactivateUserUseCase(), resolveGetUserUseCase() (+3 more)

### Community 28 - "KbArticle"
Cohesion: 0.10
Nodes (13): kategoriRepo(), repo(), resolveCreateKbArticleUseCase(), resolveDeleteKbArticleUseCase(), resolveGetKbArticleUseCase(), resolveListKbArticlesUseCase(), resolveUpdateKbArticleUseCase(), KbArticle (+5 more)

### Community 29 - "bahan.tsx"
Cohesion: 0.16
Nodes (14): Bahan(), canManage(), emptyForm(), FormAction, formReducer(), FormState, KbArticleDTO, KbListFilter (+6 more)

### Community 30 - "aspirasi-wizard.tsx"
Cohesion: 0.20
Nodes (13): addPendingFiles(), AspirasiWizard(), fileKey(), getErrorMessage(), handleAttachmentDrop(), handleAttachmentInputChange(), ReviewAttachmentList(), STEPS (+5 more)

### Community 31 - "CLAUDE.md"
Cohesion: 0.12
Nodes (16): Arahan khusus Claude, Arsitektur, Auth dan RBAC, Batas operasi, Command, Definition of Done, Deployment, Environment (+8 more)

### Community 32 - "devDependencies"
Cohesion: 0.12
Nodes (17): eslint, devDependencies, eslint, tailwindcss, @tailwindcss/postcss, @types/node, @types/react, @types/react-dom (+9 more)

### Community 33 - "Suaraku — Tiket, Aspirasi, dan Kritik & Saran"
Cohesion: 0.12
Nodes (17): Arsitektur, Deployment, Dokumentasi, Fitur, Keamanan, Kontribusi, Lisensi, Mulai cepat (+9 more)

### Community 34 - "AGENTS.md"
Cohesion: 0.12
Nodes (15): Arsitektur, Aturan Codex, Batas keamanan, Command, Definition of Done, Deployment, Environment, Graphify (+7 more)

### Community 35 - "Actor"
Cohesion: 0.17
Nodes (15): assertCanHandleTicket(), Actor, AuthorizationError, AssignTicket, DeleteTicket, TicketAttachmentFile, ListBidangHandlers, canAccessInbox() (+7 more)

### Community 36 - "GetFeedbackReport.ts"
Cohesion: 0.06
Nodes (31): RFC-4180, AnonFeedback, AnonFeedbackRecap, CreateAnonFeedbackDTO, IAnonFeedbackRepository, FeedbackReportOptions, FeedbackReportView, GetFeedbackReport (+23 more)

### Community 38 - "analytics-view.tsx"
Cohesion: 0.09
Nodes (28): AdminPerformance(), AnalyticsView(), area(), CategoryChart(), fmt(), fmtDec(), line(), niceCeil() (+20 more)

### Community 39 - "Rencana Penyeragaman Arsitektur — Suaraku"
Cohesion: 0.14
Nodes (13): 4a. Tutup gap API/hook, 4b + 4c-detail. Konversi mutasi + detail page (SATU commit), 4c-list. Konversi page list (shell server auth + client fetch + skeleton), 4d. Hapus server actions + queries, Aset yang sudah ada, Context, Gap yang harus ditutup, Phase 4 — Tickets: full client conversion (~1–1.5 hari) (+5 more)

### Community 40 - "webhooks.ts"
Cohesion: 0.16
Nodes (3): IWebhookRepository, CreateWebhook, UpdateWebhook

### Community 41 - "IKategoriRepository"
Cohesion: 0.10
Nodes (17): KategoriMutableProps, KategoriProps, CreateKategoriDTO, IKategoriRepository, KategoriFilter, KategoriFilterOptionDTO, KategoriOptionDTO, UpdateKategoriDTO (+9 more)

### Community 42 - "scripts"
Cohesion: 0.14
Nodes (14): scripts, build, db:generate, db:migrate, db:push, db:seed, db:seed:prod, db:studio (+6 more)

### Community 43 - "Daftar ekspor (root barrel — `dist/index.d.ts`)"
Cohesion: 0.15
Nodes (13): Batas domain aplikasi, Cara import, CSS / token, Daftar ekspor (root barrel — `dist/index.d.ts`), Dashboard / domain widgets, Data display, Design System Notes — `@bpsprovkaltara/design-system@4.5.1`, Feedback / status (+5 more)

### Community 44 - "Role"
Cohesion: 0.16
Nodes (11): Ctx, POST, Ctx, POST, changeStatusSchema, closeTicketSchema, CreateTicketInput, createTicketSchema (+3 more)

### Community 45 - "README.md"
Cohesion: 0.22
Nodes (4): Backlog & known gaps, Keamanan (sudah ditangani sebelumnya), Masih terbuka, Selesai baru-baru ini

### Community 46 - "IFileStorage.ts"
Cohesion: 0.13
Nodes (7): IFileStorage, SaveFileInput, StoredFileRef, GetTicketAttachment, LocalFileStorage, sanitizeFileName(), FakeStorage

### Community 47 - "tickets/[kode]/attachments/[id]/route.ts"
Cohesion: 0.31
Nodes (7): Ctx, dispositionFor(), encodeRfc5987(), GET, isPreviewable(), mocks, user

### Community 48 - "package.json"
Cohesion: 0.29
Nodes (6): engines, node, name, packageManager, private, version

### Community 49 - "Speech Bubble Brand Mark"
Cohesion: 0.39
Nodes (8): Blue Primary Chat Bubble, Brand Palette Gold Blue Cream, Gold Offset Bubble Layer, Ku. Lettermark, Next.js App Favicon Slot, Speech Bubble Brand Mark, Suaraku App Icon, Voice and Feedback Metaphor

### Community 51 - "DomainError"
Cohesion: 0.06
Nodes (38): AnonFeedbackProps, KbArticleMutableProps, KbArticleProps, AuthenticationError, ConflictError, DomainError, NotFoundError, ValidationError (+30 more)

### Community 52 - "walkthrough.tsx"
Cohesion: 0.13
Nodes (12): KbView(), Tab, KbPage(), completeTopic(), topicsForRole(), WALKTHROUGH_TOPICS, WalkthroughStep, WalkthroughTopic (+4 more)

### Community 53 - "user-form-drawer.tsx"
Cohesion: 0.10
Nodes (18): NotifikasiPage(), FILTERS, formatDateTime(), STATUS_META, StatusMeta, WaMonitor(), KEY, NotificationDTO (+10 more)

### Community 54 - "onlyBuiltDependencies"
Cohesion: 0.29
Nodes (7): pnpm, onlyBuiltDependencies, esbuild, prisma, @prisma/engines, sharp, unrs-resolver

### Community 55 - "composition/bidang.ts"
Cohesion: 0.21
Nodes (12): Ctx, DELETE, GET, PATCH, GET, POST, repo(), resolveCreateBidangUseCase() (+4 more)

### Community 56 - "forum.ts"
Cohesion: 0.14
Nodes (14): Ctx, GET, POST, Ctx, POST, isAppError(), ErrorContext, mapErrorToHttp() (+6 more)

### Community 57 - "kritik-saran/kategori/[id]/route.ts"
Cohesion: 0.18
Nodes (12): Ctx, DELETE, GET, PATCH, GET, POST, repo(), resolveCreateFeedbackKategoriUseCase() (+4 more)

### Community 58 - "auth.ts"
Cohesion: 0.24
Nodes (9): Entry, isLocked(), keyOf(), memory, memoryIsLocked(), memoryRecordFailure(), recordFailure(), recordSuccess() (+1 more)

### Community 59 - "aspirasi-detail.tsx"
Cohesion: 0.08
Nodes (36): AspirasiAttachments(), canPreview(), AspirasiDetail(), getErrorMessage(), handleDelete(), handleSave(), AspirasiDiscussion(), CommentComposer() (+28 more)

### Community 60 - "Ticketing & Feedback Hub — UI Kit"
Cohesion: 0.29
Nodes (6): Files, Notes, Personas, PRD coverage, Run, Ticketing & Feedback Hub — UI Kit

### Community 61 - "Akun Development"
Cohesion: 0.33
Nodes (5): ADMIN (scoped per bidang), Akun Development, PEGAWAI, PIMPINAN, SUPERADMIN

### Community 62 - "Skill Routing"
Cohesion: 0.40
Nodes (5): BROKEN, LATER, NEVER, NOW, Skill Routing

### Community 63 - "app-shell.tsx"
Cohesion: 0.08
Nodes (37): AppLayout(), RolePill(), NavIconName, isNavLink(), NAV_BY_ROLE, navFor(), NavItem, NavLink (+29 more)

### Community 64 - "data.jsx"
Cohesion: 0.11
Nodes (17): ANALYTICS, BIDANG, _BULAN, catById(), CATEGORIES, DISCUSSIONS, FAQ, formatDate() (+9 more)

### Community 65 - "create-ticket.test.ts"
Cohesion: 0.31
Nodes (5): CreateTicketDTO, CreateTicket, FakeKategoriRepo, FakeTicketRepo, makeKategori()

### Community 66 - "IUserRepository"
Cohesion: 0.07
Nodes (35): UserProps, UserPublic, CreateUserDTO, IUserRepository, UpdateUserDTO, UserFilter, IPasswordHasher, BulkResetSummary (+27 more)

### Community 67 - "IWaNotificationRepository"
Cohesion: 0.13
Nodes (6): IWaNotificationRepository, coerceStatus(), NotifyNewTicketAdmins, NotifyTicketReporter, RetryWaNotification, BulkResetPasswords

### Community 68 - "Skill Routing"
Cohesion: 0.40
Nodes (5): BROKEN, LATER, NEVER, NOW, Skill Routing

### Community 69 - "users-manager.tsx"
Cohesion: 0.07
Nodes (33): buildInboxFilter(), InboxTable(), KPI_CARDS, StatusCardFilter, TabId, FilterId, isActive(), isDone() (+25 more)

### Community 70 - "tickets/route.ts"
Cohesion: 0.18
Nodes (11): GET, parsePage(), parsePageSize(), parseStatus(), parseStatusIn(), POST, VALID_STATUSES, GET (+3 more)

### Community 71 - "http/index.ts"
Cohesion: 0.13
Nodes (16): Ctx, POST, Ctx, POST, Ctx, POST, Ctx, GET (+8 more)

### Community 72 - "proxy.ts"
Cohesion: 0.16
Nodes (11): Ctx, DELETE, GET, PATCH, GET, POST, CreateWebhookInput, createWebhookSchema (+3 more)

### Community 73 - "webhook-management.tsx"
Cohesion: 0.10
Nodes (25): ALL_EVENTS, emptyForm(), FormAction, formReducer(), FormState, WebhookManagement(), ShellUser, Drawer() (+17 more)

### Community 74 - "Q: What connects ValidationError, NotFoundError, ConflictError to the rest of the system?"
Cohesion: 0.50
Nodes (3): Answer, Q: What connects ValidationError, NotFoundError, ConflictError to the rest of the system?, Source Nodes

### Community 76 - "seed.ts"
Cohesion: 0.11
Nodes (21): adapter, BIDANG, dayOnly(), DiscSeed, DISCUSSIONS, EVENT_MAP, FAQ, FEEDBACK_KATEGORI (+13 more)

### Community 77 - "next.config.ts"
Cohesion: 0.40
Nodes (3): nextConfig, securityHeaders, contentSecurityPolicy()

### Community 79 - "clsx"
Cohesion: 0.25
Nodes (8): WaNotificationProps, CreateWaNotificationDTO, WaDeliveryUpdate, WaNotificationFilter, WaNotificationListItem, WaStatusCounts, ListWaNotifications, WaDashboard

### Community 81 - "icon.tsx"
Cohesion: 0.30
Nodes (7): NotifEvent, WebhookMutableProps, WebhookProps, CreateWebhookDTO, UpdateWebhookDTO, assertSafeWebhookUrl(), isPrivateIp()

### Community 85 - "aspirasi/[kode]/attachments/[id]/route.ts"
Cohesion: 0.46
Nodes (5): Ctx, dispositionFor(), encodeRfc5987(), GET, isPreviewable()

### Community 89 - "react"
Cohesion: 0.13
Nodes (11): react, react, AdminInboxScreen(), AnonScreen(), KBScreen(), LacakScreen(), LoginScreen(), KBResolveModal() (+3 more)

### Community 91 - "notify-internal.test.ts"
Cohesion: 0.18
Nodes (10): Ctx, DELETE, GET, PATCH, GET, POST, CreateKbArticleInput, createKbArticleSchema (+2 more)

### Community 92 - "IBidangRepository"
Cohesion: 0.07
Nodes (17): Bidang, BidangMutableProps, BidangProps, BidangFilter, CreateBidangDTO, IBidangRepository, UpdateBidangDTO, CreateBidang (+9 more)

### Community 93 - "kategori-api.test.ts"
Cohesion: 0.13
Nodes (16): Ctx, DELETE, GET, PATCH, GET, POST, bidangRepo(), repo() (+8 more)

### Community 94 - "user-api.test.ts"
Cohesion: 0.18
Nodes (9): Ctx, DELETE, GET, PATCH, GET, POST, mocks, pegawaiSession (+1 more)

### Community 95 - "UpdateAspirasi.ts"
Cohesion: 0.41
Nodes (5): UpdateAspirasiDTO, canDeleteAspirasi(), canEditAspirasi(), UpdateAspirasi, isWithinEditWindow()

### Community 96 - "kategori-use-cases.test.ts"
Cohesion: 0.40
Nodes (9): fileStorage(), repo(), resolveCreateAspirasiUseCase(), resolveDeleteAspirasiUseCase(), resolveGetAspirasiAttachmentUseCase(), resolveGetAspirasiDetailUseCase(), resolveListAspirasiUseCase(), resolveUpdateAspirasiUseCase() (+1 more)

### Community 97 - "@tailwindcss/postcss"
Cohesion: 0.22
Nodes (5): WaStatus, coerceStatus(), RecordWaDeliveryInput, RecordWaDeliveryStatus, coerceStatus()

### Community 100 - "ITicketRepository"
Cohesion: 0.08
Nodes (4): ITicketRepository, CloseTicketWithRating, GetTicketDetail, UploadTicketAttachment

### Community 101 - "ticket-use-cases.test.ts"
Cohesion: 0.18
Nodes (6): CreateAttachmentDTO, TicketAttachmentDTO, AddTicketReply, admin, owner, sampleFile

### Community 111 - "DESIGN.md"
Cohesion: 0.29
Nodes (6): Colors, Components, Do's and Don'ts, Elevation, Overview, Typography

### Community 112 - "Critique: App Shell Suaraku"
Cohesion: 0.40
Nodes (4): Critique: App Shell Suaraku, Ringkasan, Skor Baseline, Temuan

### Community 113 - "Suaraku"
Cohesion: 0.40
Nodes (4): Anti-Referensi, Karakter Produk, Prinsip Pengalaman, Suaraku

### Community 114 - "ok"
Cohesion: 0.33
Nodes (8): repo(), resolveCreateWebhookUseCase(), resolveDeleteWebhookUseCase(), resolveGetWebhookUseCase(), resolveListWebhooksUseCase(), resolveTestWebhookUseCase(), resolveUpdateWebhookUseCase(), ListWebhooks

### Community 162 - "feedback-kategori.ts"
Cohesion: 0.13
Nodes (12): FeedbackKategoriMutableProps, FeedbackKategoriProps, CreateFeedbackKategoriDTO, FeedbackKategoriFilter, IFeedbackKategoriRepository, UpdateFeedbackKategoriDTO, CreateFeedbackKategori, DeleteFeedbackKategori (+4 more)

### Community 172 - "kb/[id]/route.ts"
Cohesion: 0.05
Nodes (42): closeModal(), deriveSlug(), emptyForm(), FeedbackKategoriManagement(), FormAction, formReducer(), FormState, handleDelete() (+34 more)

### Community 174 - "logError"
Cohesion: 0.29
Nodes (11): notifyAfterAnonFeedbackSubmitted(), resolveNotifyNewTicketAdminsUseCase(), notifyAfterTicketCreated(), notifyAfterTicketStatusChanged(), emit(), Level, LogContext, logError() (+3 more)

### Community 180 - "screens_superadmin.jsx"
Cohesion: 0.40
Nodes (3): iconBtn, ManageUsersScreen(), ROLE_META

### Community 182 - "UploadTicketAttachment.ts"
Cohesion: 0.36
Nodes (6): UploadAspirasiAttachmentInput, ALLOWED_ATTACHMENT_MIMES, validateAttachmentInput(), detectMimeFromBuffer(), OOXML_BY_EXT, resolveTrustedMime()

### Community 185 - "ITicketRepository.ts"
Cohesion: 0.09
Nodes (18): highestRole(), PaginatedResult, TicketDetailDTO, TicketInboxFilter, TicketMineFilter, TicketRowDTO, ListInbox, ListMyTickets (+10 more)

### Community 199 - "seed-prod.ts"
Cohesion: 0.22
Nodes (7): BIDANG, BidangSeed, PEGAWAI, PegawaiSeed, adapter, INITIAL_PASSWORD, prisma

### Community 207 - "app/layout.tsx"
Cohesion: 0.28
Nodes (5): fraunces, metadata, RootLayout(), Providers(), QueryProvider()

### Community 216 - "session.ts"
Cohesion: 0.08
Nodes (20): ChangePasswordForm(), AkunPage(), BidangPage(), BuatPage(), AspirasiDetailPage(), KotakMasukPage(), PenggunaPage(), TicketDetailPage() (+12 more)

### Community 232 - "new-reminder/route.ts"
Cohesion: 0.27
Nodes (5): POST(), resolveRecordWaDeliveryStatusUseCase(), verifyWebhookSignature(), WaWebhookPayload, waWebhookSchema

### Community 234 - "login-form.tsx"
Cohesion: 0.33
Nodes (5): loginAction(), LoginState, INITIAL, LoginForm(), STATS

## Ambiguous Edges - Review These
- `Suaraku App Icon` → `Ku. Lettermark`  [AMBIGUOUS]
  src/app/icon.svg · relation: conceptually_related_to

## Knowledge Gaps
- **509 isolated node(s):** `docker-entrypoint.sh script`, `eslintConfig`, `securityHeaders`, `nextConfig`, `name` (+504 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **23 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **What is the exact relationship between `Suaraku App Icon` and `Ku. Lettermark`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **Why does `DomainError` connect `DomainError` to `Ticket`, `Notification`, `feedback-kategori-management.tsx`, `users.ts`, `Notification`, `feedback-kategori.ts`, `Actor`, `GetFeedbackReport.ts`, `webhooks.ts`, `IKategoriRepository`, `IFileStorage.ts`, `UploadTicketAttachment.ts`, `ITicketRepository.ts`, `IUserRepository`, `IWaNotificationRepository`, `clsx`, `icon.tsx`, `IBidangRepository`, `UpdateAspirasi.ts`, `@tailwindcss/postcss`, `ITicketRepository`?**
  _High betweenness centrality (0.050) - this node is a cross-community bridge._
- **Why does `ok` connect `DomainError` to `tickets.ts`, `Ticket`, `Notification`, `feedback-kategori-management.tsx`, `users.ts`, `Notification`, `feedback-kategori.ts`, `Actor`, `GetFeedbackReport.ts`, `webhooks.ts`, `IKategoriRepository`, `IFileStorage.ts`, `tickets/[kode]/attachments/[id]/route.ts`, `UploadTicketAttachment.ts`, `ITicketRepository.ts`, `IUserRepository`, `IWaNotificationRepository`, `clsx`, `icon.tsx`, `IBidangRepository`, `kategori-api.test.ts`, `user-api.test.ts`, `UpdateAspirasi.ts`, `@tailwindcss/postcss`, `ITicketRepository`?**
  _High betweenness centrality (0.043) - this node is a cross-community bridge._
- **Why does `Result` connect `DomainError` to `Ticket`, `Notification`, `feedback-kategori-management.tsx`, `users.ts`, `Notification`, `feedback-kategori.ts`, `Actor`, `GetFeedbackReport.ts`, `webhooks.ts`, `IKategoriRepository`, `IFileStorage.ts`, `UploadTicketAttachment.ts`, `ITicketRepository.ts`, `IUserRepository`, `IWaNotificationRepository`, `clsx`, `icon.tsx`, `IBidangRepository`, `UpdateAspirasi.ts`, `@tailwindcss/postcss`, `ITicketRepository`?**
  _High betweenness centrality (0.037) - this node is a cross-community bridge._
- **What connects `docker-entrypoint.sh script`, `eslintConfig`, `securityHeaders` to the rest of the system?**
  _509 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `FakeTicketRepo` be split into smaller, more focused modules?**
  _Cohesion score 0.10591133004926108 - nodes in this community are weakly interconnected._
- **Should `PrismaTicketRepository` be split into smaller, more focused modules?**
  _Cohesion score 0.09365079365079365 - nodes in this community are weakly interconnected._