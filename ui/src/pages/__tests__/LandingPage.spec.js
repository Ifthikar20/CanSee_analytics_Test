import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent, h } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'

// The template's public image compiles to an import; node has no /images.
vi.mock('/images/cansee-logo.png', () => ({ default: '/images/cansee-logo.png' }))

const { default: LandingPage } = await import('../LandingPage.vue')

const Blank = defineComponent({ render: () => h('div') })

async function render() {
    const pinia = createPinia()
    setActivePinia(pinia)
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:any(.*)*', component: Blank }] })
    await router.push('/')
    return mount(LandingPage, { global: { plugins: [pinia, router] } })
}

describe('LandingPage: Pricing', () => {
    it('links Pricing and Book a demo beside Sign in, in the menu sheet and in the footer', async () => {
        const wrapper = await render()
        const actions = wrapper.findAll('.lp-actions a').map((a) => [a.text(), a.attributes('href')])
        expect(actions).toEqual([
            ['Pricing', '/pricing'],
            ['Book a demo', '/demo'],
            ['Sign in', '/login'],
        ])
        const sheet = wrapper.findAll('.lp-sheet a').map((a) => a.text())
        expect(sheet.slice(-3)).toEqual(['Pricing', 'Book a demo', 'Sign in'])
        const footer = wrapper.findAll('.lp-foot-links a').map((a) => [a.text(), a.attributes('href')])
        expect(footer[0]).toEqual(['Pricing', '/pricing'])
        expect(footer[1]).toEqual(['Book a demo', '/demo'])
    })
})

describe('LandingPage: Book a demo', () => {
    it('leads the hero with Book a demo, then Sign in and the docs', async () => {
        const wrapper = await render()
        const ctas = wrapper.findAll('.lp-ctas a')
        expect(ctas.map((a) => a.text())).toEqual(['Book a demo', 'Sign in', 'Read the docs'])
        expect(ctas[0].classes()).toContain('lp-btn--solid')
        expect(ctas[1].attributes('href')).toBe('/login')
        expect(ctas[2].attributes('href')).toBe('/docs')
    })

    it('sends Book a demo to the demo page, like every other demo link', async () => {
        const wrapper = await render()
        expect(wrapper.find('.lp-ctas a').attributes('href')).toBe('/demo')
    })
})

describe('LandingPage: Blog', () => {
    it('links the blog from the Resources menu, the menu sheet and the footer', async () => {
        const wrapper = await render()
        const resources = wrapper.findAll('#lp-menu-resources a').map((a) => [a.find('.lp-dd-label').text(), a.attributes('href')])
        expect(resources[0]).toEqual(['Blog', '/blog'])
        const sheet = wrapper.findAll('.lp-sheet a').map((a) => [a.text(), a.attributes('href')])
        expect(sheet).toContainEqual(['Blog', '/blog'])
        const footer = wrapper.findAll('.lp-foot-links a').map((a) => [a.text(), a.attributes('href')])
        expect(footer[2]).toEqual(['Blog', '/blog'])
    })
})
