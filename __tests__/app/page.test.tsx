import { expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import Page from '../../src/app/page'
import { Header } from '../../src/components/layout/Header'
import { Footer } from '../../src/components/layout/Footer'

// The theme button reads localStorage and matchMedia, which the test page does not have
vi.mock('../../src/components/features/buttons/ThemeTogglerButton', () => ({
    ThemeToggleButton: () => null,
}))

test('Page', () => {
    render(<Page />)
    expect(screen.getByRole('heading', { level: 1, name: /Master German/i })).toBeDefined()
})

test('every link in the header, page and footer leads to a page that exists', () => {
    render(<><Header /><Page /><Footer /></>)
    const internal = screen.getAllByRole('link')
        .map((link) => link.getAttribute('href') ?? '')
        .filter((href) => href.startsWith('/'))
    expect(internal.length).toBeGreaterThan(0)
    internal.forEach((href) => expect(['/', '/practice']).toContain(href))
})
