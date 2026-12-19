import {describe, expect, it} from 'vitest';
import {buildWhatsAppReport, buildWhatsAppReportCompact, NO_CLASS_TITLE, sessionsByClassName} from './report';

const weeks = [
  {title: '26 Oktober-1 November 2026', start: '2026-10-26', end: '2026-11-01'},
  {title: '2-8 November 2026', start: '2026-11-02', end: '2026-11-08'},
];
const classes = [
  {id: 1, title: 'Ngaji Pagi'},
  {id: 2, title: 'Tahfidz Sore'},
];
const pagi = {tanggal: '2026-10-26', peserta: ['Budi'], statuses: {budi: 'hadir' as const, aisyah: 'sakit' as const}, scheduleId: 1};
const pagiMoved = {tanggal: '2026-10-27', peserta: ['Budi'], scheduleId: 1};
const sore = {tanggal: '2026-10-28', peserta: ['Dewi'], scheduleId: 2};
const lepas = {tanggal: '2026-10-29', peserta: ['Nabila']};

const build = (records: Parameters<typeof buildWhatsAppReport>[0]['records']) =>
  buildWhatsAppReport({periodLabel: 'September - Oktober 2026', weeks, records, classes});

describe('buildWhatsAppReport', () => {
  it('reads as it always has when every session is from one class', () => {
    expect(build([pagi, pagiMoved])).toBe(
      [
        'Laporan Kursus periode September - Oktober 2026',
        '',
        '26 Oktober-1 November 2026',
        '* Tgl Kursus : 26/10,',
        '* Peserta : Budi (H), Aisyah (S)',
        '* Tgl Kursus : 27/10',
        '* Peserta : Budi (H)',
        '',
        '2-8 November 2026',
        '* Tgl Kursus : -',
        '* Peserta : -',
        '',
      ].join('\n'),
    );
  });

  it('gives each class its own section once there is more than one', () => {
    const text = build([sore, pagi, lepas, pagiMoved]);
    const headings = text.split('\n').filter((l) => /^\*[^ ]/.test(l));

    // Classes in their listed order, classless sessions last.
    expect(headings).toEqual(['*Ngaji Pagi*', '*Tahfidz Sore*', '*Tanpa kelas*']);
    expect(text.match(/^Laporan Kursus/gm)).toHaveLength(1);
  });

  it('keeps a session moved to another day inside its class section', () => {
    const text = build([pagi, pagiMoved, sore]);
    const pagiSection = text.slice(text.indexOf('*Ngaji Pagi*'), text.indexOf('*Tahfidz Sore*'));

    expect(pagiSection).toContain('* Tgl Kursus : 27/10');
    expect(pagiSection).not.toContain('Dewi');
  });

  it('treats a session from a deleted class as classless', () => {
    const text = build([pagi, {...sore, scheduleId: 9}]);
    expect(text).toContain('*Tanpa kelas*');
    expect(text).not.toContain('*Tahfidz Sore*');
  });
});

describe('buildWhatsAppReport with the newer fields', () => {
  it('is unchanged by a teacher mark or a teacher name', () => {
    const plain = build([pagi, pagiMoved]);
    const withGuru = buildWhatsAppReport({
      periodLabel: 'September - Oktober 2026',
      weeks,
      records: [{...pagi, guruStatus: 'sakit', guruKeterangan: 'x', guruPengganti: 'Ust. Budi'}, pagiMoved],
      classes: [{id: 1, title: 'Ngaji Pagi', guru: 'Ust. Ahmad'}, classes[1]],
    });
    expect(withGuru).toBe(plain);
  });

  it('adds a Lainnya reason inside the bracket', () => {
    const text = build([
      {...pagi, statuses: {...pagi.statuses, fajar: 'etc' as const}, keterangan: {fajar: 'jemputan telat'}},
    ]);
    expect(text).toContain('* Peserta : Budi (H), Aisyah (S), Fajar (E: jemputan telat)');
  });

  it('adds an Izin reason inside the bracket', () => {
    const text = build([
      {...pagi, statuses: {...pagi.statuses, fajar: 'izin' as const}, keterangan: {fajar: 'acara keluarga'}},
    ]);
    expect(text).toContain('* Peserta : Budi (H), Aisyah (S), Fajar (I: acara keluarga)');
  });
});

describe('buildWhatsAppReportCompact', () => {
  const guruClasses = [
    {id: 1, title: 'Ngaji Pagi', guru: 'Ust. Ahmad'},
    {id: 2, title: 'Tahfidz Sore'},
  ];
  const compact = (records: Parameters<typeof buildWhatsAppReportCompact>[0]['records']) =>
    buildWhatsAppReportCompact({
      periodLabel: 'September - Oktober 2026',
      weeks,
      records,
      classes: guruClasses,
    });

  it('lays one class out by status, with the teacher and a weekly total', () => {
    const first = {
      tanggal: '2026-10-26',
      peserta: ['Ubin', 'Budi'],
      statuses: {ubin: 'hadir', budi: 'hadir', aan: 'sakit', fajar: 'etc'} as const,
      keterangan: {fajar: 'terlambat jemputan'},
      guruStatus: 'hadir' as const,
      scheduleId: 1,
    };
    const second = {
      tanggal: '2026-10-28',
      peserta: ['Ubin'],
      statuses: {ubin: 'hadir', dewi: 'alpa'} as const,
      guruStatus: 'etc' as const,
      guruKeterangan: 'rapat',
      scheduleId: 1,
    };

    expect(compact([second, first])).toBe(
      [
        '*LAPORAN KURSUS*',
        'Periode: September - Oktober 2026',
        'Kelas: Ngaji Pagi',
        'Guru: Ust. Ahmad',
        '',
        '*26 Oktober-1 November 2026*',
        'Tgl 26/10 - Guru: Hadir',
        'Hadir (2): Budi, Ubin',
        'Sakit (1): Aan',
        'Lainnya (1): Fajar - terlambat jemputan',
        '',
        'Tgl 28/10 - Guru: Lainnya (rapat)',
        'Hadir (1): Ubin',
        'Tanpa keterangan (1): Dewi',
        '',
        'Total pekan ini: 3H / 1S / 0I / 1A / 1E',
        '',
        '*2-8 November 2026*',
        '-',
        '',
      ].join('\n'),
    );
  });

  it('leaves the teacher out when nobody recorded them', () => {
    const text = compact([sore]);
    expect(text).toContain('Kelas: Tahfidz Sore');
    expect(text).not.toContain('Guru');
    expect(text).toContain('Tgl 28/10\nHadir (1): Dewi');
  });

  it('gives each class a section, classless last', () => {
    const text = compact([sore, pagi, lepas]);
    const headings = text.split('\n').filter((l) => l.startsWith('*Kelas:'));
    expect(headings).toEqual(['*Kelas: Ngaji Pagi*', '*Kelas: Tahfidz Sore*', '*Kelas: Tanpa kelas*']);
    expect(text.match(/^\*LAPORAN KURSUS\*/gm)).toHaveLength(1);
  });

  it('records a session the teacher missed, with nobody marked', () => {
    const missed = {tanggal: '2026-10-26', peserta: [], statuses: {}, guruStatus: 'sakit' as const, scheduleId: 1};
    expect(compact([missed])).toContain('Tgl 26/10 - Guru: Sakit\nTidak ada kursus\n');
    expect(build([missed])).toContain('* Tgl Kursus : 26/10\n* Peserta : -');
  });

  it('omits the class line for classless sessions alone', () => {
    const text = compact([lepas]);
    expect(text).not.toContain('Kelas:');
    expect(text).toContain('Hadir (1): Nabila');
  });
});

describe('sessionsByClassName', () => {
  const titles = (groups: {title: string}[]) => groups.map((g) => g.title);
  const named = [
    {id: 1, title: 'tahfidz Sore'},
    {id: 2, title: 'Iqra'},
    {id: 3, title: 'Ngaji Pagi'},
  ];

  it('puts the classes A–Z, whatever their case', () => {
    const records = [
      {tanggal: '2026-11-10', scheduleId: 1},
      {tanggal: '2026-11-09', scheduleId: 3},
      {tanggal: '2026-11-08', scheduleId: 2},
    ];
    expect(titles(sessionsByClassName(records, named))).toEqual(['Iqra', 'Ngaji Pagi', 'tahfidz Sore']);
  });

  it('puts sessions with no class, or a deleted one, last under Tanpa kelas', () => {
    const records = [
      {tanggal: '2026-11-10'},
      {tanggal: '2026-11-09', scheduleId: 99},
      {tanggal: '2026-11-08', scheduleId: 2},
    ];
    const groups = sessionsByClassName(records, named);
    expect(titles(groups)).toEqual(['Iqra', NO_CLASS_TITLE]);
    expect(groups[1].records.map((r) => r.tanggal)).toEqual(['2026-11-10', '2026-11-09']);
  });

  it('keeps the order it was given inside each class', () => {
    const records = [
      {tanggal: '2026-11-11', scheduleId: 3},
      {tanggal: '2026-11-10', scheduleId: 2},
      {tanggal: '2026-11-04', scheduleId: 3},
    ];
    const pagiGroup = sessionsByClassName(records, named).find((g) => g.title === 'Ngaji Pagi');
    expect(pagiGroup?.records.map((r) => r.tanggal)).toEqual(['2026-11-11', '2026-11-04']);
  });

  it('leaves out a class with no sessions', () => {
    expect(sessionsByClassName([{tanggal: '2026-11-10', scheduleId: 3}], named)).toHaveLength(1);
    expect(sessionsByClassName([], named)).toEqual([]);
  });
});

describe('Izin reasons in the compact report', () => {
  it('prints the reason after the santri and after the teacher mark', () => {
    const text = buildWhatsAppReportCompact({
      periodLabel: 'September - Oktober 2026',
      weeks,
      records: [
        {
          tanggal: '2026-10-26',
          peserta: ['Ubin'],
          statuses: {ubin: 'hadir', budi: 'izin'},
          keterangan: {budi: 'acara keluarga'},
          guruStatus: 'izin',
          guruKeterangan: 'rapat',
          guruPengganti: 'Ust. Budi',
          scheduleId: 1,
        },
      ],
      classes: [{id: 1, title: 'Ngaji Pagi'}],
    });
    expect(text).toContain('Tgl 26/10 - Guru: Ust. Budi (pengganti; guru izin - rapat)');
    expect(text).toContain('Izin (1): Budi - acara keluarga');
  });
});

describe('a substitute teacher in the compact report', () => {
  const compact = (records: Parameters<typeof buildWhatsAppReportCompact>[0]['records']) =>
    buildWhatsAppReportCompact({
      periodLabel: 'September - Oktober 2026',
      weeks,
      records,
      classes: [
        {id: 1, title: 'Ngaji Pagi', guru: 'Ust. Ahmad'},
        {id: 2, title: 'Tahfidz Sore'},
      ],
    });

  it('names the substitute in place of the class teacher', () => {
    const missed = {
      tanggal: '2026-10-26',
      peserta: ['Ubin'],
      statuses: {ubin: 'hadir'} as const,
      guruStatus: 'sakit' as const,
      guruPengganti: 'Ust. Budi',
      scheduleId: 1,
    };
    const text = compact([missed]);
    expect(text).toContain('Guru: Ust. Ahmad\n');
    expect(text).toContain('Tgl 26/10 - Guru: Ust. Budi (pengganti; Ust. Ahmad sakit)\nHadir (1): Ubin');
  });

  it('keeps the reason and falls back to "guru" when the class has no teacher named', () => {
    const text = compact([
      {
        tanggal: '2026-10-28',
        peserta: [],
        statuses: {},
        guruStatus: 'izin',
        guruKeterangan: 'rapat',
        guruPengganti: 'Ust. Budi',
        scheduleId: 2,
      },
    ]);
    expect(text).toContain('Tgl 28/10 - Guru: Ust. Budi (pengganti; guru izin - rapat)');
  });

  it('ignores a substitute recorded against a teacher who was there', () => {
    const text = compact([
      {tanggal: '2026-10-26', peserta: [], statuses: {}, guruStatus: 'hadir', guruPengganti: 'Ust. Budi', scheduleId: 1},
    ]);
    expect(text).toContain('Tgl 26/10 - Guru: Hadir');
    expect(text).not.toContain('Ust. Budi');
  });

  it('empties a day with no substitute, whatever santri were marked', () => {
    const empty = {
      tanggal: '2026-10-26',
      peserta: ['Ubin'],
      statuses: {ubin: 'hadir', aan: 'sakit'} as const,
      guruStatus: 'sakit' as const,
      scheduleId: 1,
    };
    const text = compact([empty]);
    expect(text).toContain('Tgl 26/10 - Guru: Sakit\nTidak ada kursus\n');
    expect(text).not.toContain('Ubin');
    expect(text).toContain('Total pekan ini: 0H / 0S / 0I / 0A / 0E');
    expect(build([empty])).toContain('* Tgl Kursus : 26/10\n* Peserta : -');
  });

  it('keeps the santri when a substitute taught', () => {
    const taught = {
      tanggal: '2026-10-26',
      peserta: ['Ubin'],
      statuses: {ubin: 'hadir'} as const,
      guruStatus: 'sakit' as const,
      guruPengganti: 'Ust. Budi',
      scheduleId: 1,
    };
    expect(build([taught])).toContain('* Peserta : Ubin (H)');
  });

  it('leaves the coordinator format untouched by a substitute', () => {
    const plain = {tanggal: '2026-10-26', peserta: [], statuses: {}, guruStatus: 'sakit' as const, scheduleId: 1};
    expect(build([{...plain, guruPengganti: 'Ust. Budi'}])).toBe(build([plain]));
  });
});
