import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import InstallAppButton from '@/components/debt/InstallAppButton';

afterEach(cleanup);

describe('App installation', () => {
  it('requests native installation only after clicking and consumes the event once', async () => {
    render(<InstallAppButton />);
    const prompt = vi.fn().mockResolvedValue(undefined);
    const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt,
      userChoice: Promise.resolve({ outcome: 'dismissed' }),
    });
    act(() => { window.dispatchEvent(event); });
    expect(event.defaultPrevented).toBe(true);
    expect(prompt).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'تنزيل التطبيق' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'تنزيل التطبيق' })).toBeEnabled());
    expect(prompt).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'تنزيل التطبيق' }));
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status')).toBeVisible();
  });

  it('hides the install control when the browser confirms installation', () => {
    render(<InstallAppButton />);
    expect(screen.getByRole('button', { name: 'تنزيل التطبيق' })).toBeVisible();
    act(() => { window.dispatchEvent(new Event('appinstalled')); });
    expect(screen.queryByRole('button', { name: 'تنزيل التطبيق' })).toBeNull();
  });
});