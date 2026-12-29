/**
 * @fileoverview The app's code folded at the bottom of My Teams (Ed
 * 2026-12-29): closed until tapped, then the labeled website code.
 */
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ShareAppFold } from './ShareAppFold';

describe('ShareAppFold', () => {
  it('is folded until tapped, then shows the website code', () => {
    render(<ShareAppFold />);
    expect(screen.queryByText("Website: Rack'em Leagues")).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Share the app' }));
    expect(screen.getByText("Website: Rack'em Leagues")).toBeTruthy();
  });
});
