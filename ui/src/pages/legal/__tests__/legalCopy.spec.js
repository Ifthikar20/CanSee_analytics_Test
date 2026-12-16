import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'

// The template's public image compiles to an import; node has no /images.
vi.mock('/images/cansee-logo.png', () => ({ default: '/images/cansee-logo.png' }))

const { default: TermsPage } = await import('../TermsPage.vue')
const { default: PrivacyPage } = await import('../PrivacyPage.vue')

const Blank = defineComponent({ render: () => h('div') })

async function render(page) {
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:any(.*)*', component: Blank }] })
    await router.push('/')
    return mount(page, { global: { plugins: [router] } })
}

const squash = (text) => text.replace(/\s+/g, ' ').trim()

describe('TermsPage: plans and text messages', () => {
    it('points to the Pricing page for plans and prices, billed by Polar', async () => {
        const wrapper = await render(TermsPage)
        const plans = wrapper.find('#plans')
        expect(plans.findAll('h3')[0].text()).toBe('4.1 Plans and Prices')
        // Prices live on the Pricing page, so a price change needs no Terms edit.
        expect(plans.findAll('p')[0].find('a').attributes('href')).toBe('/pricing')
        expect(plans.text()).not.toMatch(/\$\d/)
        expect(wrapper.text()).not.toContain('Stripe')
        expect(plans.text()).not.toMatch(/Individual Plan/)
        expect(squash(plans.text())).toContain('Payments are processed by our payment processor, Polar.')
        expect(squash(plans.text())).toContain('with at least 30 days\' advance notice')
    })

    it('describes the Free plan and leaves any trial length to checkout', async () => {
        const wrapper = await render(TermsPage)
        const free = wrapper.find('#trial')
        expect(free.find('h2').text()).toBe('5. Free plan & Trials')
        expect(squash(free.find('p').text())).toContain('The Free plan is provided at no charge with the limits shown on the Pricing page.')
        expect(squash(free.find('p').text())).toContain('its length is shown at checkout')
        expect(wrapper.text()).not.toMatch(/7-day free trial/i)
    })

    it('has the text message terms the consent box links to', async () => {
        const wrapper = await render(TermsPage)
        const sms = wrapper.find('section#sms')
        expect(sms.exists()).toBe(true)
        expect(sms.find('h2').text()).toBe('16. Text messages')
        const text = squash(sms.text())
        expect(text).toContain('Cansee Autopilot texts')
        expect(text).toContain('one text a day per project you turn on in Autopilot, plus the verification codes and replies you ask for')
        expect(text).toContain('Msg & data rates may apply. Reply STOP to cancel, HELP for help.')
        expect(text).toContain('Carriers are not liable for delayed or undelivered messages.')
        expect(text).toContain('not a condition of purchase')
        expect(wrapper.find('.legal-toc a[href="#sms"]').text()).toBe('Text messages')
        expect(wrapper.find('#contact h2').text()).toBe('17. Contact Information')
    })
})

describe('PrivacyPage: mobile numbers', () => {
    it('says what mobile numbers and consent are used for', async () => {
        const wrapper = await render(PrivacyPage)
        expect(squash(wrapper.find('#sms').text())).toBe(
            'Mobile numbers and text message consent are used only to send the texts you ask for. They are never shared with third parties or affiliates for marketing.',
        )
    })
})
