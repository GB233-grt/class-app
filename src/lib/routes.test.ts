import { describe, expect, it } from 'vitest';
import { getRoleHomeHref, isKnownAppRoute } from './routes';

describe('isKnownAppRoute', () => {
  it('accepts home routes and known role-specific tabs', () => {
    expect(isKnownAppRoute('/', '', 'student')).toBe(true);
    expect(isKnownAppRoute('/', '#growth', 'student')).toBe(false);
    expect(isKnownAppRoute('/', '#classroom', 'teacher')).toBe(true);
    expect(isKnownAppRoute('/', '#terminals', 'super_admin')).toBe(true);
  });

  it('rejects unknown paths, unknown hashes, and tabs for other roles', () => {
    expect(isKnownAppRoute('/unknown', '', 'student')).toBe(false);
    expect(isKnownAppRoute('/', '#not-a-tab', 'student')).toBe(false);
    expect(isKnownAppRoute('/', '#classroom', 'student')).toBe(false);
    expect(isKnownAppRoute('/', '#regions', 'admin')).toBe(false);
    expect(isKnownAppRoute('/growth', '', 'teacher')).toBe(false);
  });

  it('accepts direct growth and public document routes', () => {
    expect(isKnownAppRoute('/growth', '', 'student')).toBe(true);
    expect(isKnownAppRoute('/docs/user-terms.md', '', null)).toBe(true);
    expect(isKnownAppRoute('/docs/privacy-policy', '', null)).toBe(true);
    expect(isKnownAppRoute('/docs/usage-guide/', '', null)).toBe(true);
  });

  it('recognizes valid hashes before login and provides role home links', () => {
    expect(isKnownAppRoute('/', '#classroom', null)).toBe(true);
    expect(isKnownAppRoute('/', '#missing', null)).toBe(false);
    expect(getRoleHomeHref('student')).toBe('/#store');
    expect(getRoleHomeHref('teacher')).toBe('/#fulfillment');
    expect(getRoleHomeHref('super_admin')).toBe('/#items');
    expect(getRoleHomeHref('terminal')).toBe('/');
  });
});
