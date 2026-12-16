import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'

vi.mock('@/api/client', () => ({
    default: { get: vi.fn(async () => ({ data: {} })) },
}))
vi.mock('@/composables/useForcedTheme', () => ({ useForcedTheme: vi.fn() }))
vi.mock('/images/cansee-logo.png', () => ({ default: '/images/cansee-logo.png' }))

const { default: AuthLayout } = await import('../AuthLayout.vue')

function render() {
    return mount(AuthLayout, {
        props: { title: 'Sign in' },
        slots: { default: '<form />' },
        global: { stubs: { RouterLink: RouterLinkStub } },
    })
}

afterEach(() => vi.clearAllMocks())

describe('AuthLayout', () => {
    it('offers Book a demo, not a way back to a public home page', async () => {
        const wrapper = render()
        await flushPromises()
        const demo = wrapper.findAllComponents(RouterLinkStub).filter((l) => l.classes('auth-demo'))
        expect(demo).toHaveLength(1)
        expect(demo[0].text()).toBe('Book a demo')
        expect(demo[0].props('to')).toBe('/demo')
        expect(wrapper.text()).not.toContain('Back to home')
    })

    it('keeps the footer to the pages a signed-out visitor can open', async () => {
        const wrapper = render()
        await flushPromises()
        const footer = wrapper
            .findAllComponents(RouterLinkStub)
            .filter((l) => l.classes('auth-footer-link'))
            .map((l) => [l.text(), l.props('to')])
        expect(footer).toEqual([
            ['Support', '/support'],
            ['Privacy', '/privacy'],
            ['Terms', '/terms'],
        ])
    })
})
