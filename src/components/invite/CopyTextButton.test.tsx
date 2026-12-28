/**
 * @fileoverview CopyTextButton: tapping it puts exactly its text on the
 * clipboard and the button says "Copied!" (words, not just a colour/icon).
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const mockCopy = vi.fn().mockResolvedValue(undefined);
vi.mock('@/utils/clipboard', () => ({ copyText: (t: string) => mockCopy(t) }));

import { CopyTextButton } from './CopyTextButton';

describe('CopyTextButton', () => {
  it('copies its text and says Copied!', async () => {
    render(<CopyTextButton text="https://example.com/join/abc" label="Copy link" />);
    await userEvent.click(screen.getByRole('button', { name: 'Copy link' }));
    expect(mockCopy).toHaveBeenCalledWith('https://example.com/join/abc');
    expect(await screen.findByRole('button', { name: 'Copied!' })).toBeInTheDocument();
  });
});
