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
    it('links Pricing beside Sign in, in the menu sheet and in the footer', async () => {
        const wrapper = await render()
        const actions = wrapper.findAll('.lp-actions a').map((a) => [a.text(), a.attributes('href')])
        expect(actions).toEqual([
            ['Pricing', '/pricing'],
            ['Sign in', '/login'],
        ])
        const sheet = wrapper.findAll('.lp-sheet a').map((a) => a.text())
        expect(sheet.slice(-2)).toEqual(['Pricing', 'Sign in'])
        const footer = wrapper.findAll('.lp-foot-links a').map((a) => [a.text(), a.attributes('href')])
        expect(footer[0]).toEqual(['Pricing', '/pricing'])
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

    it('opens an email to sales with the demo subject and prompts filled in', async () => {
        const wrapper = await render()
        const href = wrapper.find('.lp-ctas a').attributes('href')
        const url = new URL(href)
        expect(url.protocol).toBe('mailto:')
        expect(url.pathname).toBe('sales@cansee.ai')
        expect(url.searchParams.get('subject')).toBe('Cansee demo request')
        expect(url.searchParams.get('body')).toBe('Company:\nWebsite:\nWhat would you like to see?\n')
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
        expect(footer[1]).toEqual(['Blog', '/blog'])
    })
})
