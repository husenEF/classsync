# Changelog

What changed in ClassSync, newest first.

The version shown in the app's footer matches a heading below. It is also the
service worker's cache name, so a teacher reading "Versi 2.3.0" off their phone
is telling you exactly which shell is cached on it.

Versions follow [semantic versioning](https://semver.org): the **major** number
moves when saved data or an export changes shape in a way an older build cannot
read, the **minor** number when something new appears, the **patch** number when
something that was already there is fixed.

Releases are cut with `npm run release -- patch|minor|major`, which promotes the
`## Unreleased` heading below. Write what you changed under it as you go — the
release will refuse to run on an empty one.

## Unreleased

### Changed

- **A sync link keeps its data on the phone.** The data in a *Salin tautan*
  link now sits after "#" in the address, which a browser never sends to the
  web host; it used to sit after "?". Links sent earlier still open. Either
  way the address is cleaned as soon as the link is read, and the offline
  cache no longer keeps it. A phone still on an older version has to open
  ClassSync once to update before a new link works there.
- **Sinkron says who can read a link.** Anyone holding it can read the
  santri's names and attendance, so it now says so next to *Salin tautan*.

## 2.11.1 — 2026-12-20

### Fixed

- **Exports and backups are named with today's date before 07:00 WIB.** The
  file name took the UTC date, so one downloaded early in the morning carried
  yesterday's. The data inside was always right.

## 2.11.0 — 2026-12-20

### Added

- **A missing teacher can have a substitute.** Once the teacher is marked
  *Sakit*, *Izin* or *Alpa*, a *Guru pengganti* choice appears: *Diganti*
  with the substitute's name, or *Kosong* (the default).
  - *Diganti*: the *Format rapi* report names the substitute as that
    session's teacher in place of the class's own, e.g. "Tgl 26/10 - Guru:
    Ust. Budi (pengganti; Ust. Ahmad sakit)", and Riwayat shows "· diganti
    Ust. Budi".
  - *Kosong*: there was no lesson that day, so the session is empty in both
    reports whatever santri were marked — "Tidak ada kursus" in *Format
    rapi*, "Peserta : -" in *Format klasik* — and adds nothing to the weekly
    total. Riwayat shows "· tidak ada kursus".

### Changed

- **A week that ends on the 19th closes its report period.** It used to open
  the next one, so *13-19 Desember* was missing from *November - Desember
  2026*. A period now starts on the Sunday that falls on the 14th–20th:
  *November - Desember 2026* is 15 Nov – 19 Des (5 weeks) and *Desember 2026
  - Januari 2027* is 20 Des – 16 Jan (4 weeks). Only periods next to a month
  whose 19th is a Saturday change, which includes *Agustus - September* and
  *September - Oktober 2026*. Period names are unchanged, so saved Excel
  drafts still open, with the dates they were saved with.
- **A day the teacher missed with no substitute reports empty.** This also
  applies to sessions saved before this version: a teacher marked *Sakit*,
  *Izin* or *Alpa* there now reports as no lesson.

## 2.10.0 — 2026-11-23

### Added

- **Izin takes a reason.** Marking a santri or the teacher *Izin* now opens
  the same optional reason box as *Lainnya*. The reason is shown in Riwayat
  and in both WhatsApp reports, e.g. "Budi (I: acara keluarga)" and
  "Izin (1): Budi - acara keluarga".

## 2.9.0 — 2026-11-18

### Added

- **Riwayat can show one class.** A *Kelas* picker above the saved sessions
  shows every class, one class, or *Tanpa jadwal* — sessions with no class,
  including those whose class was deleted. The count reads "x dari y sesi",
  the choice is remembered on the phone, and *Pilih semua* for export takes
  only the sessions on screen.

## 2.8.0 — 2026-11-18

### Added

- **The Laporan session list can be grouped by class.** With *Semua kelas*
  picked, *Urutkan sesi* switches between *Tanggal* (newest first, each row
  naming its class) and *Kelas* (grouped under each class A–Z, *Tanpa kelas*
  last). The choice is remembered on the phone; the report text keeps its
  order.

### Changed

- **Editing a session uses the Presensi register.** *Ubah* in Riwayat used to
  offer only a date, a class and a comma-separated list of names, so marks,
  reasons and the teacher's mark could not be changed. It now opens the session
  on the register it was made on, with all of those, and *Simpan perubahan*
  saves it back. Changing its date or class moves it; moving onto a session
  already saved there asks before replacing it.

## 2.7.1 — 2026-11-18

### Changed

- **A report period is whole Ahad–Sabtu weeks again.** The week that contains
  the 19th now opens the next period instead of being cut in two, so a period
  starts on the Sunday that falls on the 13th–19th and has four or five weeks.
  *Oktober - November 2026* is 18 Okt – 14 Nov (18-24 Okt … 8-14 Nov); in
  2.7.0 it was 20 Okt – 19 Nov with part-weeks at each end.
- Period names are unchanged, so saved Excel drafts still open under the
  period of the same name.

## 2.7.0 — 2026-11-16

### Changed

- **A report period now runs from the 20th of one month to the 19th of the
  next.** In 2.6.0 it started on the Sunday that fell on the 15th–21st, so its
  dates moved from month to month; *September - Oktober 2026* is now 20 Sep –
  19 Okt. Weeks still run Ahad–Sabtu, and the first and last are cut at the
  period's edges (*20-24 Oktober*, *15-19 November*), so a period has four to
  six weeks.
- Period names are unchanged, so Excel drafts saved in 2.6.0 still open under
  the period of the same name.

### Added

- **A class can be renamed.** *Ubah nama* on its card in Jadwal edits the name
  in place. Its attendance, santri and Excel drafts stay with it, and reports
  use the new name. An empty name is refused.

## 2.6.0 — 2026-11-14

### Changed

- **A report period is now a month, mid-month to mid-month.** It was two whole
  calendar months, with weeks counted from the first session. A period now
  starts on the Sunday that falls on the 15th–21st and runs in Ahad–Sabtu
  weeks until the next one: *September - Oktober 2026* is 20 Sep – 17 Okt.
  That is four weeks, or five when the calendar needs it (*November -
  Desember 2026*, 15 Nov – 19 Des). The dates and the number of weeks show
  under *Periode laporan*. Week dates no longer depend on which sessions
  exist.
- The third-week reminder now says *laporan bulanan*, not *dua bulanan*.
- Excel drafts saved under the old two-month periods do not match a new
  period and no longer open; the sheet is filled from attendance again.
  Attendance itself is untouched.

### Added

- **A class the teacher missed can be recorded.** With a class picked and the
  teacher marked Sakit, Izin, Alpa or Lainnya, *Simpan presensi* works with
  no santri marked — even for a class nobody has been added to yet. The bar
  says *Disimpan tanpa santri — guru sakit.*, the saved card shows the
  teacher's mark, and the reports print the date with `Peserta : -` (klasik)
  or the teacher's mark and `-` (rapi). A teacher marked Hadir still needs at
  least one santri marked.
- **Hapus semua data, on Sinkron.** Empties the phone — sessions, classes,
  santri and Excel drafts — after typing *HAPUS SEMUA* in the confirmation.
  Settings such as the theme stay, and so do the markers that stop an old
  database being imported again. *Hapus semua presensi* on Riwayat still
  removes sessions only.

## 2.5.0 — 2026-10-30

### Added

- **A fifth mark, Lainnya (E), with a reason.** For anything Sakit, Izin and
  Alpa do not cover. Marking a santri Lainnya opens a text field under their
  row for the reason; only santri still on Lainnya when the session is saved
  keep theirs. Riwayat lists them as *Nama — alasan*.
- **Classes have a teacher.** *Nama guru* on the Jadwal form, and *Ubah guru*
  on every saved class so classes made before this can get one.
- **The teacher is marked too.** Picking a class on Presensi shows
  *Kehadiran guru* with the same five marks, and a reason for Lainnya. It is
  saved with the session but never counted among the santri. Riwayat shows it
  above the tally.
- **A second WhatsApp layout, *Format rapi*.** Under *Bentuk laporan* on
  Laporan: a heading, the class and its teacher, each session as one line per
  mark with its count, the teacher's mark next to the date, and a weekly
  total. The choice is remembered. *Format klasik* stays the default and is
  unchanged, except that a Lainnya mark carries its reason: `Aan (E: alasan)`.
- **The theme follows the phone.** The masthead button now goes *ikuti
  perangkat* → the opposite theme → the phone's own theme held fixed → back,
  and while following the phone it switches live when the phone does. A theme
  chosen in an earlier version is kept.

### Changed

- A report longer than WhatsApp's 4096 characters is flagged as soon as it is
  put together, not only when sending.
- The Excel sheet's *Nama Guru* starts from the class's teacher when the class
  has no draft yet.
- Sync between phones brings a class's teacher across when this phone has
  none, and a session's teacher mark and Lainnya reasons with it.

## 2.4.0 — 2026-10-26

### Added

- **Santri can be placed in a class.** One class per santri; placing them
  elsewhere moves them, and every picker says "pindah dari …" first.
  - **When the class is created:** the Jadwal form lists the santri to tick.
  - **Afterwards, on Jadwal:** each class card lists its santri, with a picker
    to add more and a button to take one out.
  - **On Presensi:** *Kelola kelas & daftar santri* gives each santri a class
    picker, and a santri added while a class is picked joins it (a ticked
    *Masukkan ke …* box).
- **Picking a class on Presensi lists its members first** and folds everyone
  else under *Santri lain* — folded, never hidden, so a santri who turns up to
  the wrong class can still be marked. The fold opens by itself when it holds a
  mark, a name just added, the only search match, or when the class has no
  members yet. *Tandai sisanya hadir* fills the class only.
- **Picking a class moves the date to that class's day** — today when it is
  that weekday, otherwise last week's — as long as the date is still today's
  default. The hint already said it did; it never had. A date the teacher
  picked on purpose is left alone.
- **A session has a time.** Presensi has a *Jam* field next to the date,
  filled with the class's own time and editable, so a class moved to another
  day or hour is still recorded as that class. Riwayat shows the time when it
  differs from the class's usual one.
- **Exporting every class groups the WhatsApp report by class.** One header,
  then a `*Kelas*` section per class with the usual weekly blocks inside, and
  *Tanpa kelas* last for sessions filed under none. A session moved to another
  day stays in its class's section. Exporting one class, or a period with only
  one, reads exactly as before.
  Inside each section empty weeks still read "Tgl Kursus : -", so every
  class's section has exactly the coordinator's format.
- **The Excel sheet follows the class too.** *Kelompok kelas* now applies in
  Excel mode: the sheet fills from that class's sessions, gives every member a
  row even before their first session, and keeps a draft per class. The
  all-classes draft stays under the period's existing key, so drafts saved
  before this release still open.
- Existing santri whose every session was filed under one class are placed in
  it on upgrade; anyone seen in two classes is left for the teacher. The class
  travels with Sinkron and is matched to the class of the same name, day and
  time on the other phone, without overwriting a class already set there.

### Changed

- **The app is served from `husenef.github.io/classsync/`.** The repository is
  named after the thing it contains rather than a nickname, and the Pages base
  path is now derived from `GITHUB_REPOSITORY` at build time instead of being
  written down in `vite.config.ts` — a hardcoded path survives exactly until
  the next rename, and then serves a blank page with a 200 and nothing in the
  build log to explain it.

### Fixed

- **A renamed repository would have frozen every installed phone on the old
  build.** The worker at the old address answers navigations from its own cache
  first, so once `/Absensi-Bocil/` began returning 404 the background
  revalidate would fail, the failure would be swallowed, and the app would
  simply never update again — no error to report. The old address now serves a
  worker whose only job is to take over, move any open tab to the new address
  and unregister itself, alongside a page that does the same for an old
  bookmark. See `legacy-redirect/`.

## 2.3.0 — 2026-10-26

### Added

- **Santri can be taken off the roster.** A folded list on the Presensi page
  with a delete button per row, applied immediately with an undo, matching how
  deleting a session already works. A santri named in a saved session is
  *retired* rather than deleted: the roster is rebuilt from the records on
  every load, so a hard delete would resurrect them on the next refresh and the
  session would lose the name it was written with. One nobody ever recorded is
  deleted outright. Typing the name again brings either of them back.
- **The version is shown in the footer**, and is now the single source of truth
  for the service worker's cache name — so shipping a release and retiring the
  previous cached shell are the same action.

### Changed

- **Riwayat tiles on a wide screen.** The saved sessions filled a 34rem column
  down the middle of a laptop; a month of them was several screens of scrolling
  with the rest of the window empty. They now fill the shell as a grid, one
  column on a phone and as many as fit above 1024px.
- **Dark mode is built off one ramp** — the ClassSync soft-dark scale, with the
  four attendance marks as its muted accents. A `#555` rule beside a `#202020`
  tray beside a `#3e3e3e` card never belonged to the same family.

### Fixed

- **Panels in a column had no gap below 1024px.** `.cs-col` was only made a
  flex container inside the wide-screen media query, so on a phone it was a
  plain block and the cards inside it sat flush against each other, separated
  by nothing but the 4px offset shadow of the card above.
- **`.cs-page` never honoured its own `max-width`.** It is a flex item of
  `.cs-main`, and `margin-inline: auto` on a flex item beats the default
  stretch, so every page shrink-wrapped to its content — which is why the wide
  and split layouts were still being drawn at two thirds of the shell.
- **Izin was unreadable at night.** `#4a82c4` carries its letter at 4.17:1 in
  dark ink and 3.62:1 in light, so no ink made it legible; it is lifted to the
  nearest blue of the same hue that clears the 4.5:1 minimum.
- **A santri added back after being removed stayed missing.** `upsertStudent`
  found the retired row and silently did nothing.

## 2.2.0 — earlier

Everything up to the PWA identity work: the ClassSync rebrand and palette, the
visual register with per-santri Hadir/Sakit/Izin/Alpa marks, the check-in home
page, the weekly WhatsApp report, the Excel report schema, QR and link sync
between phones, the installable PWA with its icons and offline shell, and the
migration that adopts databases left by earlier builds.

These predate this changelog and were not individually versioned; `2.2` is the
number the sync payload has been carrying, and the history is in the git log.
