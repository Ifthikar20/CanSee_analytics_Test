import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent, h } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'

import BookDemoPage from '../BookDemoPage.vue'
import { demoMailtoHref } from '@/constants/demo'

const Blank = defineComponent({ render: () => h('div') })

async function render() {
    const pinia = createPinia()
    setActivePinia(pinia)
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:any(.*)*', component: Blank }] })
    await router.push('/demo')
    return mount(BookDemoPage, { global: { plugins: [pinia, router] } })
}

describe('BookDemoPage', () => {
    it('falls back to an email request when no scheduler is configured', async () => {
        const wrapper = await render()
        const button = wrapper.find('.demo-btn')
        expect(button.text()).toBe('Request a demo by email')
        expect(button.attributes('href')).toBe(demoMailtoHref())
        // A mailto stays in the current window: no new tab, no rel.
        expect(button.attributes('target')).toBeUndefined()
        expect(button.attributes('rel')).toBeUndefined()
    })

    it('says what the call covers', async () => {
        const wrapper = await render()
        expect(wrapper.text()).toContain('Book a demo')
        expect(wrapper.text()).toContain('What we cover')
    })
})
