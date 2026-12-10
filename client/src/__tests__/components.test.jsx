import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ApiError, request } from '../api/client.js';
import { Badge, Field } from '../components/ui.jsx';
import { validateTestCase } from '../pages/TestCaseFormPage.jsx';

describe('UI primitives', () => {
  it('renders status badges with a semantic tone', () => {
    render(<><Badge value="Pass" /><Badge value="Fail" /><Badge value="Unknown" /></>);
    expect(screen.getByText('Pass')).toHaveClass('badge-green');
    expect(screen.getByText('Fail')).toHaveClass('badge-red');
    expect(screen.getByText('Unknown')).toHaveClass('badge-gray');
  });

  it('associates field errors with the input for screen readers', () => {
    render(<Field label="Title" name="title" error="Title is required" value="" onChange={() => {}} />);
    const input = screen.getByLabelText('Title');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Title is required');
  });
});

describe('validateTestCase', () => {
  it('flags every missing required field and ignores whitespace-only values', () => {
    expect(validateTestCase({ title: '  ', area: 'Chat', steps: '', expectedResult: 'x' })).toEqual({
      title: 'Title is required',
      steps: 'Test steps is required',
    });
    expect(validateTestCase({ title: 'a', area: 'b', steps: 'c', expectedResult: 'd' })).toEqual({});
  });
});

describe('api client', () => {
  it('maps server validation details to field errors', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ error: { message: 'Validation failed', details: [{ field: 'key', message: 'Bad key' }] } }), { status: 400 }),
    );
    const err = await request('/projects', { method: 'POST', body: {} }).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(400);
    expect(err.fieldErrors).toEqual({ key: 'Bad key' });
  });

  it('turns network failures into a friendly message', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    const err = await request('/projects').catch((e) => e);
    expect(err.status).toBe(0);
    expect(err.message).toMatch(/Cannot reach the server/);
  });

  it('sends the bearer token when present', async () => {
    localStorage.setItem('testdeck.token', 'abc');
    const spy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}', { status: 200 }));
    await request('/projects');
    expect(spy.mock.calls[0][1].headers.Authorization).toBe('Bearer abc');
  });
});
