import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import XchangeLoading from './XchangeLoading';

describe('XchangeLoading', () => {
  it('renders a progressbar role', () => {
    render(<XchangeLoading />);
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });
});
