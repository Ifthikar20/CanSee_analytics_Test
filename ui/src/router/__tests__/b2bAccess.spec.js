import { readFileSync, existsSync } from 'node:fs'
import { dirname, resolve as resolvePath } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

// Cansee is for business customers only. Signed out, a visitor reaches the
// sign-in pages, Book a demo, Support and the legal and data pages; every
// other page sends them to /login and back after signing in.

vi.mock('@/api/client', () => ({
    default: { get: vi.fn(async () => ({ data: null })), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
    authHeaders: () => ({}),
    refreshAccessToken: async () => '',
}))
vi.mock('@/api/websites', () => ({ default: { list: vi.fn(async () => ({ data: [] })) } }))

// Every page is a stand-in: these tests check where each address lands.
const stub = (name) => ({ default: { name, props: ['slug'], render: () => null } })
vi.mock('@/layouts/AppShell.vue', () => stub('AppShell'))
vi.mock('@/pages/board/AnalyticsEntryPage.vue', () => stub('AnalyticsEntryPage'))
vi.mock('@/pages/auth/LoginPage.vue', () => stub('LoginPage'))
vi.mock('@/pages/auth/ForgotPasswordPage.vue', () => stub('ForgotPasswordPage'))
vi.mock('@/pages/auth/ResetPasswordPage.vue', () => stub('ResetPasswordPage'))
vi.mock('@/pages/auth/EnterpriseSsoPage.vue', () => stub('EnterpriseSsoPage'))
vi.mock('@/pages/info/BookDemoPage.vue', () => stub('BookDemoPage'))
vi.mock('@/pages/legal/TermsPage.vue', () => stub('TermsPage'))
vi.mock('@/pages/legal/PrivacyPage.vue', () => stub('PrivacyPage'))
vi.mock('@/pages/SupportPage.vue', () => stub('SupportPage'))
vi.mock('@/pages/info/DpaPage.vue', () => stub('DpaPage'))
vi.mock('@/pages/info/WhatWeTrackPage.vue', () => stub('WhatWeTrackPage'))
vi.mock('@/pages/info/CookiesPage.vue', () => stub('CookiesPage'))
vi.mock('@/pages/info/AiPolicyPage.vue', () => stub('AiPolicyPage'))
vi.mock('@/pages/info/AboutPage.vue', () => stub('AboutPage'))
vi.mock('@/pages/info/ContactPage.vue', () => stub('ContactPage'))
vi.mock('@/pages/DocsPage.vue', () => stub('DocsPage'))
vi.mock('@/pages/PricingPage.vue', () => stub('PricingPage'))
vi.mock('@/pages/blog/BlogIndexPage.vue', () => stub('BlogIndexPage'))
vi.mock('@/pages/blog/BlogPostPage.vue', () => stub('BlogPostPage'))
vi.mock('@/pages/PaywallPage.vue', () => stub('PaywallPage'))

const { default: router } = await import('@/router')
const { useAuthStore } = await import('@/stores/auth')

function signIn(session = { next_route: 'app', onboarding: { needs_onboarding: false } }) {
    const auth = useAuthStore()
    auth.accessToken = 'token'
    auth.user = { id: 7 }
    auth.session = session
}

beforeEach(async () => {
    setActivePinia(createPinia())
    localStorage.clear()
    useAuthStore().accessToken = null
    // A neutral page to start every test from.
    await router.push('/terms')
})

const OPEN_SIGNED_OUT = [
    ['/login', 'login'],
    ['/forgot-password', 'forgot-password'],
    ['/reset-password', 'reset-password'],
    ['/sso', 'enterprise-sso'],
    ['/demo', 'demo'],
    ['/support', 'support'],
    ['/privacy', 'privacy'],
    ['/dpa', 'dpa'],
    ['/what-we-track', 'what-we-track'],
    ['/cookies', 'cookies'],
    ['/ai-policy', 'ai-policy'],
]

const CUSTOMERS_ONLY = [
    ['/about', 'about'],
    ['/contact', 'contact'],
    ['/docs', 'docs'],
    ['/pricing', 'pricing'],
    ['/blog', 'blog'],
    ['/blog/ai-search-visibility-explained', 'blog-post'],
]

describe('the root', () => {
    it('has no landing page: it opens the app', () => {
        const record = router.getRoutes().find((r) => r.path === '/')
        expect(record.name).toBe('landing')
        expect(record.redirect).toEqual({ name: 'dashboard' })
        expect(record.components?.default).toBeUndefined()
    })

    it('sends a signed-out visitor to login, and on to the dashboard after', async () => {
        await router.push('/')
        expect(router.currentRoute.value.name).toBe('login')
        expect(router.currentRoute.value.query).toEqual({ redirect: '/dashboard' })
    })

    it('opens the dashboard for a signed-in account', async () => {
        signIn()
        await router.push('/')
        expect(router.currentRoute.value.name).toBe('dashboard')
    })

    it('keeps the old /welcome address on the same path', async () => {
        await router.push('/welcome')
        expect(router.currentRoute.value.name).toBe('login')
    })

    it('sends the hidden integrations showcase the same way', async () => {
        await router.push('/integrations')
        expect(router.currentRoute.value.name).toBe('login')
    })
})

describe('signed out', () => {
    it.each(OPEN_SIGNED_OUT)('%s stays open', async (path, name) => {
        await router.push(path)
        expect(router.currentRoute.value.name).toBe(name)
    })

    it('the terms stay open (the starting page navigates away and back)', async () => {
        await router.push('/privacy')
        await router.push('/terms')
        expect(router.currentRoute.value.name).toBe('terms')
    })

    it.each(CUSTOMERS_ONLY)('%s needs a sign-in and comes back after it', async (path) => {
        await router.push(path)
        expect(router.currentRoute.value.name).toBe('login')
        expect(router.currentRoute.value.query).toEqual({ redirect: path })
    })
})

describe('signed in', () => {
    it.each(CUSTOMERS_ONLY)('%s opens', async (path, name) => {
        signIn()
        await router.push(path)
        expect(router.currentRoute.value.name).toBe(name)
    })

    it.each(CUSTOMERS_ONLY)('%s stays outside the onboarding funnel', async (path, name) => {
        signIn({ next_route: 'onboarding', onboarding: { needs_onboarding: true } })
        await router.push(path)
        expect(router.currentRoute.value.name).toBe(name)
    })

    it.each(CUSTOMERS_ONLY)('%s stays outside the paywall', async (path, name) => {
        signIn({ next_route: 'paywall' })
        await router.push(path)
        expect(router.currentRoute.value.name).toBe(name)
    })

    it.each(CUSTOMERS_ONLY)('%s is marked customers-only', (path) => {
        expect(router.resolve(path).meta).toMatchObject({ requiresAuth: true, public: true })
    })
})

describe('the build', () => {
    // This file sits in src/router/__tests__ of the UI checkout.
    const ROOT = resolvePath(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')

    it('does not prerender the blog, so no static copy skips the sign-in', () => {
        const pkg = JSON.parse(readFileSync(resolvePath(ROOT, 'package.json'), 'utf8'))
        expect(pkg.scripts.build).toBe('vite build')
        expect(pkg.scripts.build).not.toContain('prerender')
        // Still available to run by hand.
        expect(pkg.scripts.prerender).toBe('node scripts/prerender-blog.mjs')
    })

    it('ships a robots.txt of its own', () => {
        const path = resolvePath(ROOT, 'public', 'robots.txt')
        expect(existsSync(path)).toBe(true)
        expect(readFileSync(path, 'utf8')).toBe('User-agent: *\nAllow: /\n')
    })
})
