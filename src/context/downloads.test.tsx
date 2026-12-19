import React from 'react';
import {act, renderHook, waitFor} from '@testing-library/react';
import {afterEach, beforeEach, expect, it, vi} from 'vitest';
import {AppProvider, useApp} from './AppContext';
import {db} from '../db';

/**
 * A downloaded file is named with the teacher's own date. The name used to
 * come from toISOString(), which is UTC: until 07:00 in Jakarta that is still
 * yesterday. The clock and the time zone are fixed here, because CI runs in
 * UTC, where the two dates never differ.
 */

const wrapper = ({children}: {children: React.ReactNode}) => <AppProvider>{children}</AppProvider>;

let downloaded: string[] = [];

beforeEach(async () => {
  vi.stubEnv('TZ', 'Asia/Jakarta');
  vi.useFakeTimers({toFake: ['Date'], now: new Date('2026-12-19T22:12:00Z')});
  downloaded = [];
  URL.createObjectURL = () => 'blob:test';
  URL.revokeObjectURL = () => {};
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    downloaded.push(this.download);
  });
  localStorage.clear();
  await db.open();
  await db.absensi.clear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

it('names exports and backups with the local date early in the morning', async () => {
  // Guards the test itself: 05:12 on the 20th here, still the 19th in UTC.
  expect(new Date().getDate()).toBe(20);

  const id = await db.absensi.add({tanggal: '2026-12-19', peserta: ['Aan'], createdAt: 0});
  const {result} = renderHook(() => useApp(), {wrapper});
  await waitFor(() => expect(result.current.records).toHaveLength(1));

  act(() => result.current.handleToggleSelectRecord(id as number));
  act(() => result.current.handleExportCSV());
  act(() => result.current.handleExportJSON());
  await act(() => result.current.handleFullBackupExport());

  expect(downloaded).toEqual([
    'ekspor-presensi-2026-12-20.csv',
    'ekspor-presensi-2026-12-20.json',
    'ClassSync-cadangan-lengkap-2026-12-20.json',
  ]);
});
