import { describe, expect, it, vi } from 'vitest';
import { downloadGoogleSheet, googleSheetExportUrl } from '../../src/server/googleSheet.js';

describe('Google Sheet URL import', () => {
  it.each([
    'https://docs.google.com/spreadsheets/d/test_ID-123/edit?usp=sharing#gid=27',
    ' https://docs.google.com/spreadsheets/d/test_ID-123/ ',
    'https://docs.google.com/spreadsheets/u/0/d/test_ID-123/edit',
    'https://docs.google.com/spreadsheets/d/test_ID-123/export?format=csv&gid=2'
  ])('exports the complete workbook from %s', input => {
    expect(googleSheetExportUrl(input)).toBe('https://docs.google.com/spreadsheets/d/test_ID-123/export?format=xlsx');
  });

  it.each([
    '', 'test_ID-123', 'http://docs.google.com/spreadsheets/d/test_ID-123/edit',
    'https://docs.google.com.evil.test/spreadsheets/d/test_ID-123/edit',
    'https://docs.google.com@evil.test/spreadsheets/d/test_ID-123/edit',
    'https://user@docs.google.com/spreadsheets/d/test_ID-123/edit',
    'https://docs.google.com:9999/spreadsheets/d/test_ID-123/edit',
    'https://docs.google.com/document/d/test_ID-123/edit',
    'https://docs.google.com/spreadsheets/d/e/published/pubhtml',
    'https://docs.google.com/spreadsheets/d/test%2Fid/edit'
  ])('rejects invalid or unsupported URL %s', input => {
    expect(() => googleSheetExportUrl(input)).toThrow(/Google Sheet/);
  });

  it('downloads xlsx from the normalized URL', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(new Uint8Array([80, 75, 3, 4])));
    const bytes = await downloadGoogleSheet('https://docs.google.com/spreadsheets/d/test_ID-123/edit#gid=2', fetcher);
    expect([...bytes]).toEqual([80, 75, 3, 4]);
    expect(fetcher).toHaveBeenCalledWith('https://docs.google.com/spreadsheets/d/test_ID-123/export?format=xlsx', expect.objectContaining({ redirect: 'follow', signal: expect.any(AbortSignal) }));
  });

  it('does not fetch invalid input', async () => {
    const fetcher = vi.fn<typeof fetch>();
    await expect(downloadGoogleSheet('https://evil.test/file.xlsx', fetcher)).rejects.toThrow(/Google Sheet/);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('explains access errors and non-xlsx login pages', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(new Response('', { status: 403 })).mockResolvedValueOnce(new Response('<html>Login</html>'));
    const url = 'https://docs.google.com/spreadsheets/d/test_ID-123/edit';
    await expect(downloadGoogleSheet(url, fetcher)).rejects.toThrow(/403.*權限/);
    await expect(downloadGoogleSheet(url, fetcher)).rejects.toThrow(/xlsx.*登入/);
  });
});
