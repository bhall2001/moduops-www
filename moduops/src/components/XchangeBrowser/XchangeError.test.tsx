import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import XchangeError from './XchangeError';

describe('XchangeError', () => {
  it('renders the passed message', () => {
    render(<XchangeError message="Something broke" onRetry={() => {}} />);
    expect(screen.getByText('Something broke')).toBeInTheDocument();
  });

  it('renders a default message when none is passed', () => {
    render(<XchangeError onRetry={() => {}} />);
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('invokes onRetry when the Retry button is clicked', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(<XchangeError message="Failed" onRetry={onRetry} />);

    await user.click(screen.getByRole('button', { name: /retry/i }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
