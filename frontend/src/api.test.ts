import { afterEach, expect, it, vi } from 'vitest';
import { api, formatDate, GMU_EMAIL } from './api';

afterEach(() => vi.unstubAllGlobals());

it('accepts only exact gmu.edu addresses', () => {
  const email = new RegExp(`^(?:${GMU_EMAIL})$`, 'v');
  expect(email.test('student@gmu.edu')).toBe(true);
  expect(email.test('Student@GMU.EDU')).toBe(true);
  for (const bad of ['a@gmu.edu.example.com', 'a@mail.gmu.edu', '@gmu.edu'])
    expect(email.test(bad)).toBe(false);
});

it('keeps date-only values on the same day', () => {
  expect(formatDate('2026-12-29')).toBe('Dec 29');
});

it('turns failures into readable errors', async () => {
  const respond = (body: string, status: number) =>
    vi.stubGlobal('fetch', async () => new Response(body, { status }));
  respond('{"message":"Photo too large."}', 413);
  await expect(api('/posts')).rejects.toThrow('Photo too large.');
  respond('{"message":"internal wording"}', 501);
  await expect(api('/posts')).rejects.toThrow('isn’t ready yet');
  respond('', 500);
  await expect(api('/posts')).rejects.toThrow('Something went wrong');
});
