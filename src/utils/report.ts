import {markedEntries, participantLine, reasonFor, tally, type StatusMap} from '../roster';
import {STATUS_CODE, STATUS_ORDER, STATUS_REPORT_LABEL, takesReason, takesSubstitute, type StatusKey} from '../styles/palette';
import {formatDateShort} from './date';

type ReportRecord = {
  tanggal: string;
  peserta: string[];
  statuses?: StatusMap;
  keterangan?: Record<string, string>;
  guruStatus?: StatusKey;
  guruKeterangan?: string;
  guruPengganti?: string;
  scheduleId?: number;
};

type ReportWeek = {title: string; start: string; end: string};

type ReportClass = {id?: number; title: string; guru?: string};

type ReportInput = {
  periodLabel: string;
  weeks: readonly ReportWeek[];
  records: readonly ReportRecord[];
  classes: readonly ReportClass[];
};

/** Heading for sessions filed under no class, or under one since deleted. */
export const NO_CLASS_TITLE = 'Tanpa kelas';

/** The two shapes the WhatsApp report can be written in. */
export type WaReportFormat = 'klasik' | 'rapi';

type Section = {title: string; guru?: string; isClass: boolean; records: ReportRecord[]};

/**
 * Sessions grouped by class, in the order the classes are listed, with the
 * classless sessions — and those whose class was deleted — last. Empty
 * sections are dropped.
 */
function sectionsOf(records: readonly ReportRecord[], classes: readonly ReportClass[]): Section[] {
  const known = new Set(classes.map((c) => c.id));
  const classOf = (r: ReportRecord) =>
    r.scheduleId !== undefined && known.has(r.scheduleId) ? r.scheduleId : undefined;

  return [
    ...classes.map((c) => ({
      title: c.title,
      guru: c.guru?.trim() || undefined,
      isClass: true,
      records: records.filter((r) => classOf(r) === c.id),
    })),
    {title: NO_CLASS_TITLE, isClass: false, records: records.filter((r) => classOf(r) === undefined)},
  ].filter((s) => s.records.length > 0);
}

/**
 * Sessions grouped under their class's name, classes A–Z, for the list a
 * teacher picks from. Sessions with no class — or whose class was deleted —
 * come last under "Tanpa kelas". Each group keeps the order it was given, so
 * a newest-first list stays newest-first inside every class. Empty groups are
 * dropped.
 */
export function sessionsByClassName<R extends {scheduleId?: number}>(
  records: readonly R[],
  classes: readonly ReportClass[],
): {title: string; records: R[]}[] {
  const titleOf = new Map(classes.map((c) => [c.id, c.title]));
  const byTitle = new Map<string, R[]>();
  const loose: R[] = [];

  for (const r of records) {
    const title = r.scheduleId !== undefined ? titleOf.get(r.scheduleId) : undefined;
    if (title === undefined) {
      loose.push(r);
    } else {
      byTitle.set(title, [...(byTitle.get(title) ?? []), r]);
    }
  }

  const groups = [...byTitle.entries()]
    .sort(([a], [b]) => a.localeCompare(b, 'id', {sensitivity: 'base'}))
    .map(([title, rs]) => ({title, records: rs}));
  return loose.length > 0 ? [...groups, {title: NO_CLASS_TITLE, records: loose}] : groups;
}

/**
 * A session whose teacher was not there and nobody stood in: no lesson was
 * given that day, so the report shows it empty whatever santri were marked.
 */
export function isNoLesson(rec: {guruStatus?: StatusKey; guruPengganti?: string}): boolean {
  return takesSubstitute(rec.guruStatus) && !(rec.guruPengganti ?? '').trim();
}

/** What the report says in place of the santri for a day with no lesson. */
export const NO_LESSON_TEXT = 'Tidak ada kursus';

const sessionsIn = (records: readonly ReportRecord[], week: ReportWeek) =>
  records
    .filter((r) => r.tanggal >= week.start && r.tanggal <= week.end)
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal));

/** The weekly blocks for one set of sessions, exactly as the report has always read. */
function weekLines(weeks: readonly ReportWeek[], records: readonly ReportRecord[]): string[] {
  const lines: string[] = [];
  for (const week of weeks) {
    const inWeek = sessionsIn(records, week);

    lines.push(week.title);
    if (inWeek.length === 0) {
      lines.push(`* Tgl Kursus : -`);
      lines.push(`* Peserta : -`);
    } else {
      inWeek.forEach((rec, idx) => {
        // A comma after the date when another session follows in the same week.
        const trailingComma = idx < inWeek.length - 1 ? ',' : '';
        lines.push(`* Tgl Kursus : ${formatDateShort(rec.tanggal)}${trailingComma}`);
        lines.push(`* Peserta : ${isNoLesson(rec) ? '-' : participantLine(rec)}`);
      });
    }
    lines.push('');
  }
  return lines;
}

/**
 * The WhatsApp report for a period.
 *
 * Sessions from one class — or from no class — read exactly as the report
 * always has. Once they span more than one, each class gets its own section
 * under its name, in the order the classes are listed, with the classless
 * sessions last; a session moved to another day stays in its class's section.
 * Each section keeps the coordinator's format unchanged inside it.
 */
export function buildWhatsAppReport({periodLabel, weeks, records, classes}: ReportInput): string {
  // Verbatim: this is the report the coordinator reads, and its wording is a
  // contract with them, not UI copy. Do not 'improve' it.
  const lines = [`Laporan Kursus periode ${periodLabel}`, ''];

  const sections = sectionsOf(records, classes);

  if (sections.length <= 1) {
    lines.push(...weekLines(weeks, records));
  } else {
    for (const section of sections) {
      lines.push(`*${section.title}*`, '');
      lines.push(...weekLines(weeks, section.records));
    }
  }

  return lines.join('\n').trim() + '\n';
}

/**
 * "Guru: Sakit", or "Guru: Izin (rapat)", or nothing when it was not recorded.
 *
 * When someone stood in, they are named as that session's teacher in place of
 * the class's own, which follows as the one they replaced:
 * "Guru: Ust. Budi (pengganti; Ust. Ahmad sakit)".
 */
function guruPart(rec: ReportRecord, classGuru?: string): string {
  if (!rec.guruStatus) return '';
  const reason = takesReason(rec.guruStatus) ? (rec.guruKeterangan ?? '').trim() : '';
  const label = STATUS_REPORT_LABEL[rec.guruStatus];
  const pengganti = takesSubstitute(rec.guruStatus) ? (rec.guruPengganti ?? '').trim() : '';
  if (pengganti) {
    const absent = `${classGuru || 'guru'} ${label.toLowerCase()}${reason ? ` - ${reason}` : ''}`;
    return ` - Guru: ${pengganti} (pengganti; ${absent})`;
  }
  return ` - Guru: ${label}${reason ? ` (${reason})` : ''}`;
}

/** One line per status the session used: "Sakit (1): Aan". */
function statusLines(rec: ReportRecord): string[] {
  const entries = markedEntries(rec);
  if (entries.length === 0) return ['-'];

  const lines: string[] = [];
  for (const status of STATUS_ORDER) {
    const names = entries
      .filter((e) => e.status === status)
      .map((e) => {
        const reason = takesReason(status) ? reasonFor(rec.keterangan, e.key) : '';
        return reason ? `${e.name} - ${reason}` : e.name;
      });
    if (names.length > 0) {
      lines.push(`${STATUS_REPORT_LABEL[status]} (${names.length}): ${names.join(', ')}`);
    }
  }
  return lines;
}

function compactWeekLines(
  weeks: readonly ReportWeek[],
  records: readonly ReportRecord[],
  classGuru?: string,
): string[] {
  const lines: string[] = [];
  for (const week of weeks) {
    const inWeek = sessionsIn(records, week);

    lines.push(`*${week.title}*`);
    if (inWeek.length === 0) {
      lines.push('-', '');
      continue;
    }

    const total = tally({});
    for (const rec of inWeek) {
      lines.push(`Tgl ${formatDateShort(rec.tanggal)}${guruPart(rec, classGuru)}`);
      if (isNoLesson(rec)) {
        lines.push(NO_LESSON_TEXT, '');
        continue;
      }
      lines.push(...statusLines(rec), '');
      for (const e of markedEntries(rec)) total[e.status] += 1;
    }
    const summary = STATUS_ORDER.map((k) => `${total[k]}${STATUS_CODE[k]}`).join(' / ');
    lines.push(`Total pekan ini: ${summary}`, '');
  }
  return lines;
}

/**
 * The same report laid out to be read rather than parsed: a heading, the
 * class and its teacher, then each session as one line per status with its
 * count, and a weekly total. Offered next to the coordinator's format, never
 * instead of it.
 */
export function buildWhatsAppReportCompact({periodLabel, weeks, records, classes}: ReportInput): string {
  const lines = ['*LAPORAN KURSUS*', `Periode: ${periodLabel}`];

  const sections = sectionsOf(records, classes);
  const several = sections.length > 1;

  if (sections.length === 0) {
    lines.push('');
    lines.push(...compactWeekLines(weeks, records));
  }

  for (const section of sections) {
    if (several) {
      lines.push('', `*Kelas: ${section.title}*`);
    } else if (section.isClass) {
      lines.push(`Kelas: ${section.title}`);
    }
    if (section.guru) lines.push(`Guru: ${section.guru}`);
    lines.push('');
    lines.push(...compactWeekLines(weeks, section.records, section.guru));
  }

  return lines.join('\n').trim() + '\n';
}
