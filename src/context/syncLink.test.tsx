import React from 'react';
import {act, renderHook, screen, render, waitFor} from '@testing-library/react';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import App from '../App';
import {AppProvider, useApp} from './AppContext';
import {db} from '../db';
import {buildSyncLink} from '../utils/syncLink';

/**
 * A sync link carries every santri's name and attendance. What matters is
 * where in the address that sits (after "#", which is never sent to the web
 * host), that it does not stay there, and that nothing is merged unasked.
 */

const wrapper = ({children}: {children: React.ReactNode}) => <AppProvider>{children}</AppProvider>;

const incoming = {
  app: 'ClassSync',
  version: '2.2',
  exportedAt: 0,
  absensi: [{tanggal: '2026-12-01', peserta: ['Siti Nūr'], createdAt: 0}],
  schedules: [],
  students: [],
};
const encode = (data: unknown) => btoa(unescape(encodeURIComponent(JSON.stringify(data))));
const code = encode(incoming);

const visit = (address: string) => window.history.pushState({}, '', address);
const address = () => window.location.pathname + window.location.search + window.location.hash;

beforeEach(async () => {
  localStorage.clear();
  visit('/');
  await db.open();
  await Promise.all([db.absensi.clear(), db.schedules.clear(), db.students.clear()]);
});

describe('copying a sync link', () => {
  it('puts the data after "#" and nothing after "?"', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {value: {writeText}, configurable: true});
    await db.absensi.add({tanggal: '2026-12-19', peserta: ['Aan'], createdAt: 0});

    const {result} = renderHook(() => useApp(), {wrapper});
    await act(() => result.current.handleCopyDirectSyncLink());

    const link = new URL(writeText.mock.calls[0][0]);
    expect(link.search).toBe('');
    expect(link.pathname).toBe('/');
    const sent = new URLSearchParams(link.hash.slice(1)).get('sync') as string;
    expect(JSON.parse(atob(sent)).absensi[0].peserta).toEqual(['Aan']);
  });

  it('says next to the button who can read it', async () => {
    render(<App />);
    await act(async () => screen.getByRole('button', {name: 'Sinkron'}).click());

    const button = await screen.findByRole('button', {name: 'Salin tautan'});
    expect(button.closest('section')).toHaveTextContent(
      /Siapa pun yang memegang tautan ini bisa membaca nama santri dan presensinya/,
    );
  });
});

describe('opening a sync link', () => {
  it.each([
    ['a new link', () => buildSyncLink(code)],
    ['a link from an earlier version', () => `/?sync=${encodeURIComponent(code)}`],
  ])('%s is cleaned from the address at once and waits for an answer', async (_, link) => {
    visit(link());
    const entries = window.history.length;

    const {result} = renderHook(() => useApp(), {wrapper});
    // Before anything asynchronous has run, and without a new history entry
    // that would leave the full address behind the Back button.
    expect(address()).toBe('/');
    expect(window.history.length).toBe(entries);

    await waitFor(() => expect(result.current.pendingImport).not.toBeNull(), {timeout: 3000});
    expect(result.current.pendingImport?.sessions).toBe(1);
    expect(await db.absensi.count()).toBe(0);

    await act(() => result.current.confirmPendingImport());
    expect((await db.absensi.toArray())[0].peserta).toEqual(['Siti Nūr']);
  });

  it('is read in a tab that already shows the app', async () => {
    const {result} = renderHook(() => useApp(), {wrapper});
    await act(async () => {
      window.location.hash = `sync=${encodeURIComponent(code)}`;
    });

    await waitFor(() => expect(result.current.pendingImport).not.toBeNull(), {timeout: 3000});
    expect(address()).toBe('/');
  });

  it('cleans the address even when the code is damaged', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    visit('/#sync=bukan-kode');
    const {result} = renderHook(() => useApp(), {wrapper});
    expect(address()).toBe('/');

    await waitFor(
      () => expect(result.current.toast?.message).toBe('Tautan sinkronisasi rusak atau tidak terbaca.'),
      {timeout: 3000},
    );
    expect(result.current.pendingImport).toBeNull();
  });

  it('leaves any other address alone', () => {
    visit('/?dari=wa#atas');
    renderHook(() => useApp(), {wrapper});
    expect(address()).toBe('/?dari=wa#atas');
  });
});
