import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/api/client', () => ({
    default: { get: vi.fn(async () => ({ data: null })), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
    authHeaders: () => ({}),
    refreshAccessToken: async () => '',
}))
vi.mock('@/api/websites', () => ({ default: { list: vi.fn(async () => ({ data: [] })) } }))

// Every page is a stand-in: these tests check where each address lands.
const stub = (name) => ({ default: { name, props: ['slug'], render: () => null } })
vi.mock('@/pages/blog/BlogIndexPage.vue', () => stub('BlogIndexPage'))
vi.mock('@/pages/blog/BlogPostPage.vue', () => stub('BlogPostPage'))
vi.mock('@/pages/legal/TermsPage.vue', () => stub('TermsPage'))
vi.mock('@/pages/auth/LoginPage.vue', () => stub('LoginPage'))

const { default: router } = await import('@/router')
const { useAuthStore } = await import('@/stores/auth')

async function loaded(record) {
    const component = record.components.default
    const mod = typeof component === 'function' ? await component() : component
    return (mod.default || mod).name
}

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
    await router.push('/terms')
})

describe('/blog', () => {
    it('is the blog index, for customers only', async () => {
        const target = router.resolve('/blog')
        expect(target.name).toBe('blog')
        expect(target.meta).toMatchObject({ requiresAuth: true, public: true })
        expect(await loaded(target.matched.at(-1))).toBe('BlogIndexPage')
        signIn()
        await router.push('/blog')
        expect(router.currentRoute.value.name).toBe('blog')
    })

    it('goes through login and back when signed out', async () => {
        await router.push('/blog')
        expect(router.currentRoute.value.name).toBe('login')
        expect(router.currentRoute.value.query).toEqual({ redirect: '/blog' })
    })

    it('matches with a trailing slash, as a prerendered folder would be served', () => {
        expect(router.resolve('/blog/').name).toBe('blog')
    })
})

describe('/blog/:slug', () => {
    it('is a customers-only post page that gets the slug as a prop', async () => {
        const target = router.resolve('/blog/ai-search-visibility-explained')
        expect(target.name).toBe('blog-post')
        expect(target.params).toEqual({ slug: 'ai-search-visibility-explained' })
        expect(target.meta).toMatchObject({ requiresAuth: true, public: true })
        expect(target.matched.at(-1).props.default).toBe(true)
        expect(await loaded(target.matched.at(-1))).toBe('BlogPostPage')
    })

    it('goes through login and back when signed out', async () => {
        await router.push('/blog/ai-search-visibility-explained')
        expect(router.currentRoute.value.name).toBe('login')
        expect(router.currentRoute.value.query).toEqual({ redirect: '/blog/ai-search-visibility-explained' })
    })

    it('stays on the post for a signed-in user still in onboarding', async () => {
        signIn({ next_route: 'onboarding' })
        await router.push('/blog/ai-search-visibility-explained')
        expect(router.currentRoute.value.name).toBe('blog-post')
    })
})
