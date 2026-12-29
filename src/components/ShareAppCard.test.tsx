/**
 * @fileoverview The app's own code is labeled as the website (Ed 2026-12-29).
 */
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ShareAppCard } from './ShareAppCard';

describe('ShareAppCard', () => {
  it("the QR code is titled \"Website: Rack'em Leagues\"", () => {
    render(<ShareAppCard url="https://rackem.test" />);
    expect(screen.getByText("Website: Rack'em Leagues")).toBeTruthy();
  });
});
